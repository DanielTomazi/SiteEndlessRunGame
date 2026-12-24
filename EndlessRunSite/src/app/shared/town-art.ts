/** Casas tortas da cidade mágica, desenhadas em canvas e reaproveitadas pela cena 3D e pelo treino. */
export const HOUSE_WIDTH = 384;
export const HOUSE_HEIGHT = 640;
export const HOUSE_VARIANTS = 6;

type Ctx = CanvasRenderingContext2D;

const WALL_TOP = '#2c2147';
const WALL_BOTTOM = '#130d22';
const ROOF = '#160f28';
const TRIM = '#3b2e5c';

/** Gerador determinístico: a mesma semente sempre produz a mesma casa. */
export function seeded(seed: number): () => number {
  let state = seed * 2654435761;
  return () => {
    state = Math.imul(state ^ (state >>> 15), 2246822519);
    state = Math.imul(state ^ (state >>> 13), 3266489917);
    state ^= state >>> 16;
    return (state >>> 0) / 4294967296;
  };
}

function polygon(
  ctx: Ctx,
  points: readonly (readonly [number, number])[],
  fill: string | CanvasGradient,
) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

function litWindow(ctx: Ctx, x: number, y: number, w: number, h: number, lit: boolean) {
  if (lit) {
    const glow = ctx.createRadialGradient(x, y, 2, x, y, h * 1.5);
    glow.addColorStop(0, 'rgba(255, 190, 70, .42)');
    glow.addColorStop(1, 'rgba(255, 190, 70, 0)');
    ctx.save();
    // O brilho fica preso à parede, para não vazar no céu.
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = glow;
    ctx.fillRect(x - h * 1.5, y - h * 1.5, h * 3, h * 3);
    ctx.restore();
  }
  ctx.fillStyle = '#0b0716';
  ctx.fillRect(x - w / 2 - 4, y - h / 2 - 4, w + 8, h + 8);
  ctx.fillStyle = lit ? '#ffc65a' : '#241a3b';
  ctx.fillRect(x - w / 2, y - h / 2, w, h);
  ctx.fillStyle = '#0b0716';
  ctx.fillRect(x - 1.5, y - h / 2, 3, h);
  ctx.fillRect(x - w / 2, y - h / 6 - 1.5, w, 3);
  ctx.fillRect(x - w / 2, y + h / 6 - 1.5, w, 3);
}

/** Desenha uma casa com a base em `HOUSE_HEIGHT`, centralizada na largura. */
export function drawHouse(ctx: Ctx, variant: number): void {
  const random = seeded(variant + 7);
  const between = (min: number, max: number) => min + random() * (max - min);
  const center = HOUSE_WIDTH / 2;
  const base = HOUSE_HEIGHT;
  const half = between(88, 122);
  const roofBase = between(235, 320);
  const lean = between(-16, 16);
  const top = roofBase - between(120, 185);

  const wall = ctx.createLinearGradient(0, roofBase, 0, base);
  wall.addColorStop(0, WALL_TOP);
  wall.addColorStop(1, WALL_BOTTOM);

  // Anexo lateral
  const side = random() > 0.5 ? 1 : -1;
  const annexTop = between(400, 460);
  const annexEdge = center + side * (half + between(38, 58));
  polygon(
    ctx,
    [
      [center, annexTop],
      [annexEdge, annexTop + 10],
      [annexEdge, base],
      [center, base],
    ],
    WALL_BOTTOM,
  );
  polygon(
    ctx,
    [
      [center, annexTop - 34],
      [annexEdge + side * 14, annexTop + 16],
      [center, annexTop + 16],
    ],
    ROOF,
  );

  // Torre principal, mais larga no topo, com leve inclinação
  polygon(
    ctx,
    [
      [center - half + lean, roofBase],
      [center + half + lean, roofBase],
      [center + half * 0.84, base],
      [center - half * 0.84, base],
    ],
    wall,
  );

  // Chaminé e canos, atrás do telhado
  const chimney = center - side * half * 0.55 + lean;
  polygon(
    ctx,
    [
      [chimney - 13, roofBase - 118],
      [chimney + 13, roofBase - 122],
      [chimney + 11, roofBase],
      [chimney - 11, roofBase],
    ],
    ROOF,
  );
  ctx.fillStyle = ROOF;
  ctx.fillRect(chimney - 18, roofBase - 130, 36, 12);
  ctx.strokeStyle = ROOF;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const x = center + side * (half * 0.5 + i * 17) + lean;
    const y = roofBase - between(70, 125);
    ctx.beginPath();
    ctx.moveTo(x, roofBase);
    ctx.lineTo(x, y);
    ctx.quadraticCurveTo(x, y - 16, x + side * 15, y - 18);
    ctx.stroke();
  }

  // Telhado
  if (variant % 3 === 2) {
    polygon(
      ctx,
      [
        [center - half - 20 + lean, roofBase + 10],
        [center - half * 0.66 + lean, top + 60],
        [center + half * 0.66 + lean, top + 60],
        [center + half + 20 + lean, roofBase + 10],
      ],
      ROOF,
    );
    ctx.fillStyle = ROOF;
    for (let i = -2; i <= 2; i++) ctx.fillRect(center + lean + i * half * 0.3 - 2, top + 32, 4, 30);
    ctx.fillRect(center + lean - half * 0.62, top + 46, half * 1.24, 4);
  } else {
    polygon(
      ctx,
      [
        [center - half - 22 + lean, roofBase + 14],
        [center - half * 0.42 + lean, roofBase - 62],
        [center + lean * 2.2, top],
        [center + half * 0.42 + lean, roofBase - 62],
        [center + half + 22 + lean, roofBase + 14],
      ],
      ROOF,
    );
    ctx.fillStyle = ROOF;
    ctx.fillRect(center + lean * 2.2 - 2, top - 34, 4, 40);
    polygon(
      ctx,
      [
        [center + lean * 2.2, top - 34],
        [center + lean * 2.2 + 24, top - 27],
        [center + lean * 2.2, top - 19],
      ],
      ROOF,
    );
  }
  ctx.fillStyle = TRIM;
  ctx.fillRect(center - half - 14 + lean, roofBase + 12, half * 2 + 28, 5);

  // Janelas, porta e tijolos soltos
  litWindow(ctx, center + lean * 0.8, roofBase + 70, 44, 62, true);
  litWindow(ctx, center - half * 0.46, 468, 32, 46, random() > 0.45);
  litWindow(ctx, center + half * 0.46, 468, 32, 46, random() > 0.45);
  ctx.fillStyle = TRIM;
  for (let i = 0; i < 9; i++) {
    ctx.fillRect(
      center + between(-0.7, 0.62) * half,
      between(roofBase + 120, base - 40),
      between(10, 20),
      4,
    );
  }
  ctx.fillStyle = '#090512';
  ctx.beginPath();
  ctx.arc(center, 568, 27, Math.PI, 0);
  ctx.lineTo(center + 27, base);
  ctx.lineTo(center - 27, base);
  ctx.fill();
  ctx.fillStyle = '#ffc65a';
  ctx.beginPath();
  ctx.arc(center, 566, 8, 0, Math.PI * 2);
  ctx.fill();
}

/** Poste com lanterna, na mesma escala das casas. Canvas esperado: 160 x 480. */
export function drawLamp(ctx: Ctx): void {
  const glow = ctx.createRadialGradient(118, 128, 4, 118, 128, 42);
  glow.addColorStop(0, 'rgba(255, 170, 40, .75)');
  glow.addColorStop(1, 'rgba(255, 170, 40, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(60, 60, 100, 130);
  ctx.fillStyle = '#0a0614';
  ctx.fillRect(38, 40, 11, 440);
  ctx.fillRect(28, 462, 31, 18);
  ctx.fillRect(38, 46, 86, 8);
  ctx.fillRect(116, 50, 4, 44);
  polygon(
    ctx,
    [
      [98, 108],
      [118, 90],
      [138, 108],
    ],
    '#0a0614',
  );
  ctx.fillRect(101, 146, 34, 7);
  ctx.fillStyle = '#ffbf4d';
  ctx.fillRect(105, 108, 26, 38);
  ctx.fillStyle = '#0a0614';
  ctx.fillRect(116, 108, 4, 38);
}

export function makeCanvas(
  width: number,
  height: number,
  draw: (ctx: Ctx) => void,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx);
  return canvas;
}
