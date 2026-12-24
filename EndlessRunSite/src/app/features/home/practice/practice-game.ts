import { SPRITES, SpriteName } from '../../../shared/sprites';
import {
  HOUSE_HEIGHT,
  HOUSE_VARIANTS,
  HOUSE_WIDTH,
  drawHouse,
  makeCanvas,
  seeded,
} from '../../../shared/town-art';

export type GameState = 'idle' | 'running' | 'paused' | 'over';

interface Obstacle {
  readonly kind: 'jack' | 'vortex';
  x: number;
}

interface Box {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/** Altura lógica do cenário. A largura acompanha a proporção do canvas. */
const VIEW = 400;
const GROUND = 344;
const HERO = 112;
const HERO_SLIDING = 78;
const VORTEX_ALTITUDE = 88;
const GRAVITY = 2700;
const JUMP_SPEED = 960;
const FAST_FALL = 2.4;
const START_SPEED = 330;
const MAX_SPEED = 720;
const ACCELERATION = 9;
const MIN_SLIDE = 0.55;

/** Versão de treino do jogo, em canvas 2D. Não depende do Angular. */
export class PracticeGame {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly images = new Map<SpriteName, HTMLImageElement>();
  private readonly houses: HTMLCanvasElement[];
  private width = 800;
  private scale = 1;
  private state: GameState = 'idle';
  private obstacles: Obstacle[] = [];
  private time = 0;
  private distance = 0;
  private speed = START_SPEED;
  private altitude = 0;
  private velocity = 0;
  private slideLeft = 0;
  private slideHeld = false;
  private nextSpawn = 0;
  private sinceStart = 0;
  private lastKind: Obstacle['kind'] = 'vortex';

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly onOver: (score: number) => void,
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D indisponível');
    this.ctx = ctx;
    this.houses = Array.from({ length: HOUSE_VARIANTS }, (_, variant) =>
      makeCanvas(HOUSE_WIDTH, HOUSE_HEIGHT, (house) => drawHouse(house, variant)),
    );
  }

  get score(): number {
    return Math.floor(this.sinceStart * 2);
  }

  async load(): Promise<void> {
    await Promise.all(
      (Object.keys(SPRITES) as SpriteName[]).map(async (name) => {
        const image = new Image();
        image.src = SPRITES[name].src;
        await image.decode();
        this.images.set(name, image);
      }),
    );
  }

  resize(): void {
    const { clientWidth, clientHeight } = this.canvas;
    if (!clientWidth || !clientHeight) return;
    const ratio = Math.min(devicePixelRatio, 2);
    this.canvas.width = Math.round(clientWidth * ratio);
    this.canvas.height = Math.round(clientHeight * ratio);
    this.scale = this.canvas.height / VIEW;
    this.width = this.canvas.width / this.scale;
    this.draw();
  }

  start(): void {
    this.obstacles = [];
    this.speed = START_SPEED;
    this.altitude = this.velocity = this.slideLeft = this.sinceStart = 0;
    this.slideHeld = false;
    this.nextSpawn = 1.1;
    this.state = 'running';
  }

  setPaused(paused: boolean): void {
    if (paused && this.state === 'running') this.state = 'paused';
    else if (!paused && this.state === 'paused') this.state = 'running';
  }

  jump(): void {
    if (this.state !== 'running' || this.altitude > 0) return;
    this.slideLeft = 0;
    this.slideHeld = false;
    this.velocity = JUMP_SPEED;
    this.altitude = 0.01;
  }

  slide(held: boolean): void {
    if (this.state !== 'running') return;
    if (held && !this.slideHeld) this.slideLeft = MIN_SLIDE;
    this.slideHeld = held;
  }

  step(delta: number): void {
    if (this.state === 'running') this.update(delta);
    this.draw();
  }

  private get heroX(): number {
    return Math.max(24, this.width * 0.13);
  }

  private get sliding(): boolean {
    return this.altitude <= 0 && (this.slideHeld || this.slideLeft > 0);
  }

  private update(delta: number): void {
    this.time += delta;
    this.sinceStart += delta;
    this.speed = Math.min(MAX_SPEED, this.speed + ACCELERATION * delta);
    this.distance += this.speed * delta;

    if (this.altitude > 0) {
      // Segurar para baixo no ar acelera a queda.
      this.velocity -= GRAVITY * (this.slideHeld ? FAST_FALL : 1) * delta;
      this.altitude = Math.max(0, this.altitude + this.velocity * delta);
    } else {
      this.slideLeft = Math.max(0, this.slideLeft - delta);
    }

    this.nextSpawn -= delta;
    if (this.nextSpawn <= 0) this.spawn();
    for (const obstacle of this.obstacles) obstacle.x -= this.speed * delta;
    this.obstacles = this.obstacles.filter(({ x }) => x > -120);

    const hero = this.heroBox();
    if (this.obstacles.some((obstacle) => overlaps(hero, obstacleBox(obstacle)))) {
      this.state = 'over';
      this.onOver(this.score);
    }
  }

  private spawn(): void {
    // Os dois primeiros ensinam cada movimento; depois, a ordem é sorteada.
    const alternate = this.lastKind === 'jack' ? 'vortex' : 'jack';
    this.lastKind = this.sinceStart < 5 ? alternate : Math.random() < 0.55 ? 'jack' : 'vortex';
    this.obstacles.push({ kind: this.lastKind, x: this.width + 40 });
    this.nextSpawn = Math.max(1.05, 1.9 - this.sinceStart * 0.012) + Math.random() * 0.8;
  }

  private heroBox(): Box {
    const bottom = GROUND - this.altitude;
    const height = this.sliding ? HERO_SLIDING * 0.76 : HERO * 0.86;
    return {
      left: this.heroX + 22,
      right: this.heroX + 66,
      top: bottom - height,
      bottom: bottom - 6,
    };
  }

  private draw(): void {
    const { ctx } = this;
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    this.drawTown();

    for (const { kind, x } of this.obstacles) {
      if (kind === 'jack') this.sprite('jackRun', x, GROUND, 108, 15, true);
      else this.sprite('vortexFly', x, GROUND - VORTEX_ALTITUDE, 104, 13, true);
    }

    ctx.fillStyle = 'rgba(8, 4, 16, .5)';
    ctx.beginPath();
    const shadow = Math.max(0.35, 1 - this.altitude / 320);
    ctx.ellipse(this.heroX + 42, GROUND + 3, 36 * shadow, 6 * shadow, 0, 0, Math.PI * 2);
    ctx.fill();

    if (this.altitude > 0) this.sprite('pumpkinJump', this.heroX, GROUND - this.altitude, HERO, 10);
    else if (this.sliding) this.sprite('pumpkinSlide', this.heroX, GROUND + 3, HERO_SLIDING, 14);
    else this.sprite('pumpkinRun', this.heroX, GROUND, HERO, 16);
  }

  private drawTown(): void {
    const { ctx, width } = this;
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
    sky.addColorStop(0, '#3a2e5c');
    sky.addColorStop(1, '#9a8db5');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, VIEW);
    ctx.fillStyle = '#f6ecd2';
    ctx.beginPath();
    ctx.arc(width * 0.76, 92, 44, 0, Math.PI * 2);
    ctx.fill();

    this.drawRow(0.12, 190, 0.32, 5);
    this.drawRow(0.34, 285, 0.95, 11);

    ctx.fillStyle = '#120c20';
    ctx.fillRect(0, GROUND, width, VIEW - GROUND);
    ctx.fillStyle = '#2b2142';
    const offset = this.distance % 74;
    for (let x = -offset; x < width; x += 74) {
      ctx.fillRect(x, GROUND + 10, 58, 5);
      ctx.fillRect(x + 34, GROUND + 30, 58, 5);
    }
  }

  private drawRow(parallax: number, height: number, opacity: number, seed: number): void {
    const { ctx } = this;
    const houseWidth = (height * HOUSE_WIDTH) / HOUSE_HEIGHT;
    const gap = houseWidth * 1.02;
    const travelled = this.distance * parallax;
    const first = Math.floor(travelled / gap);
    ctx.globalAlpha = opacity;
    for (let i = first; (i - first - 1) * gap < this.width; i++) {
      const random = seeded(i * 13 + seed);
      const size = height * (0.82 + random() * 0.24);
      const house = this.houses[Math.floor(random() * HOUSE_VARIANTS)];
      const w = (size * HOUSE_WIDTH) / HOUSE_HEIGHT;
      ctx.drawImage(house, i * gap - travelled - (w - gap) / 2, GROUND - size + 1, w, size);
    }
    ctx.globalAlpha = 1;
  }

  private sprite(
    name: SpriteName,
    x: number,
    bottom: number,
    height: number,
    fps: number,
    flip = false,
  ): void {
    const image = this.images.get(name);
    if (!image) return;
    const sheet = SPRITES[name];
    const frame = Math.floor(this.time * fps) % sheet.frames;
    const width = (height * sheet.width) / sheet.height;
    const { ctx } = this;
    ctx.save();
    ctx.translate(flip ? x + width : x, bottom - height);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(image, frame * sheet.width, 0, sheet.width, sheet.height, 0, 0, width, height);
    ctx.restore();
  }
}

function obstacleBox({ kind, x }: Obstacle): Box {
  return kind === 'jack'
    ? { left: x + 22, right: x + 62, top: GROUND - 84, bottom: GROUND }
    : {
        left: x + 16,
        right: x + 82,
        top: GROUND - VORTEX_ALTITUDE - 220,
        bottom: GROUND - VORTEX_ALTITUDE + 8,
      };
}

function overlaps(a: Box, b: Box): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}
