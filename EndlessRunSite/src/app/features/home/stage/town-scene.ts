import * as THREE from 'three';
import { SPRITES, SpriteSheet } from '../../../shared/sprites';
import {
  HOUSE_HEIGHT,
  HOUSE_VARIANTS,
  HOUSE_WIDTH,
  drawHouse,
  drawLamp,
  makeCanvas,
  seeded,
} from '../../../shared/town-art';
import { shotAt } from './keyframes';
import {
  BAT_FRAGMENT,
  BAT_VERTEX,
  EMBER_FRAGMENT,
  EMBER_VERTEX,
  MIST_FRAGMENT,
  SKY_FRAGMENT,
  WORLD_VERTEX,
} from './shaders';

interface Loop {
  readonly mesh: THREE.Mesh;
  readonly origin: number;
  readonly span: number;
}

interface Runner {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  readonly sheet: SpriteSheet;
  readonly fps: number;
}

export interface SceneInput {
  readonly progress: number;
  /** Ponteiro normalizado, de -1 a 1. */
  readonly pointer: readonly [number, number];
}

const ROWS = [
  { z: -5.5, count: 9, span: 48, size: [4.6, 6.4] },
  { z: -14, count: 14, span: 76, size: [7, 10] },
  { z: -29, count: 20, span: 128, size: [11, 17] },
] as const;

const WORLD_SPEED = 2.6;
const HERO_HEIGHT = 1.75;

const color = (hex: string) => new THREE.Color(hex);

/** Diorama da cidade: casas em camadas de profundidade, com câmera guiada pela rolagem. */
export class TownScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200);
  private readonly loops: Loop[] = [];
  private readonly resources: { dispose(): void }[] = [];
  private readonly time = { value: 0 };
  private readonly fog = new THREE.Fog('#6a6080', 9, 62);
  private readonly sky: THREE.ShaderMaterial;
  private readonly mists: THREE.ShaderMaterial[] = [];
  private readonly embers: THREE.ShaderMaterial;
  private readonly glow: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private hero!: Runner;
  private jack!: Runner;
  private vortex!: Runner;
  private progress = 0;
  private pointer: [number, number] = [0, 0];
  private distance = 0;
  private portrait = false;

  private readonly fogDay = color('#6a6080');
  private readonly fogNight = color('#150e26');
  private readonly fogDawn = color('#9a4a26');

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.scene.fog = this.fog;
    this.sky = this.buildSky();
    this.buildGround();
    this.buildHouses();
    this.buildLamps();
    this.buildMist();
    this.buildBats();
    this.embers = this.buildEmbers();
    this.glow = this.buildGlow();
  }

  /** Carrega os sprites e compila a cena antes do primeiro quadro. */
  async load(): Promise<void> {
    const [hero, jack, vortex] = await Promise.all([
      this.buildRunner(SPRITES.pumpkinRun, HERO_HEIGHT, 15, 12),
      this.buildRunner(SPRITES.jackRun, HERO_HEIGHT * 1.08, 14, 11),
      this.buildRunner(SPRITES.vortexFly, HERO_HEIGHT, 12, 13),
    ]);
    this.hero = hero;
    this.jack = jack;
    this.vortex = vortex;
  }

  resize(width: number, height: number): void {
    if (!width || !height) return;
    this.portrait = width / height < 0.9;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.portrait ? 2 : 1.6));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.embers.uniforms['uScale'].value = height * this.renderer.getPixelRatio();
    const moon = this.sky.uniforms['uMoon'].value as THREE.Vector3;
    if (this.portrait) moon.set(5.5, 19, 5);
    else moon.set(Math.min(26, 15 * this.camera.aspect), 15, 7);
  }

  /** `delta` em segundos. Com `still`, a cena responde à rolagem sem movimento próprio. */
  render(input: SceneInput, delta: number, still: boolean): void {
    const ease = still ? 1 : 1 - Math.exp(-delta * 5);
    const step = (input.progress - this.progress) * ease;
    this.progress += step;
    this.pointer[0] += (input.pointer[0] - this.pointer[0]) * ease * 0.6;
    this.pointer[1] += (input.pointer[1] - this.pointer[1]) * ease * 0.6;
    if (!still) {
      this.time.value += delta;
      this.distance += delta * WORLD_SPEED + Math.abs(step) * 14;
    }

    const shot = shotAt(this.progress);
    const heroX = this.portrait ? 0.45 : Math.min(2.3, 1.15 * this.camera.aspect);
    this.frameCamera(shot.camera, shot.look, heroX);

    for (const { mesh, origin, span } of this.loops) {
      mesh.position.x = THREE.MathUtils.euclideanModulo(origin - this.distance, span) - span / 2;
    }

    this.sky.uniforms['uNight'].value = shot.night;
    this.sky.uniforms['uDawn'].value = shot.dawn;
    this.fog.color
      .copy(this.fogDay)
      .lerp(this.fogNight, shot.night)
      .lerp(this.fogDawn, shot.dawn * 0.8);
    for (const mist of this.mists) {
      mist.uniforms['uOffset'].value = this.distance;
      (mist.uniforms['uColor'].value as THREE.Color).copy(this.fog.color).multiplyScalar(1.25);
    }
    this.embers.uniforms['uSpell'].value = shot.spell;
    (this.embers.uniforms['uHero'].value as THREE.Vector3).set(heroX, 0, 0.2);

    const t = this.time.value;
    this.animate(this.hero, heroX, HERO_HEIGHT / 2);
    this.animate(
      this.jack,
      heroX - shot.jack * (this.portrait ? 0.55 : 1),
      (HERO_HEIGHT * 1.08) / 2,
    );
    this.animate(
      this.vortex,
      heroX - (this.portrait ? 0.2 : 0.7) - (1 - shot.vortex) * 9,
      2.75 + Math.sin(t * 2.2) * 0.16 + (1 - shot.vortex) * 4,
    );
    this.glow.position.set(heroX, 1, -0.4);
    this.glow.material.opacity =
      shot.glow * (0.8 + Math.sin(t * 7) * 0.04 + Math.sin(t * 11.3) * 0.04);
    this.glow.material.color.set(shot.spell > 0.5 ? '#2fd45c' : '#ff7a12');

    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    for (const resource of this.resources) resource.dispose();
    this.renderer.dispose();
  }

  private frameCamera(at: readonly number[], look: readonly number[], heroX: number): void {
    const [px, py] = this.pointer;
    const distance = this.portrait ? at[2] * 1.18 : at[2];
    // Em retrato, o personagem fica na metade de baixo e o texto na de cima.
    const lift = this.portrait ? 0.75 : 0;
    const shift = this.portrait ? heroX * 0.4 : 0;
    this.camera.position.set(
      (this.portrait ? shift : at[0]) + px * 0.35,
      at[1] + lift - py * 0.2,
      distance,
    );
    this.camera.lookAt(this.portrait ? shift : look[0], look[1] + lift, look[2]);
  }

  private animate({ mesh, sheet, fps }: Runner, x: number, y: number): void {
    mesh.position.set(x, y, 0);
    const map = mesh.material.map;
    if (map) map.offset.x = (Math.floor(this.time.value * fps) % sheet.frames) / sheet.frames;
  }

  private keep<T extends { dispose(): void }>(resource: T): T {
    this.resources.push(resource);
    return resource;
  }

  private canvasTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
    const texture = this.keep(new THREE.CanvasTexture(canvas));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }

  private shader(options: THREE.ShaderMaterialParameters): THREE.ShaderMaterial {
    return this.keep(new THREE.ShaderMaterial(options));
  }

  private buildSky(): THREE.ShaderMaterial {
    const material = this.shader({
      vertexShader: WORLD_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      depthWrite: false,
      uniforms: {
        uTime: this.time,
        uNight: { value: 0 },
        uDawn: { value: 0 },
        uMoon: { value: new THREE.Vector3(26, 15, 7) },
        uTop: { value: color('#2b2147') },
        uHorizon: { value: color('#8b7fa6') },
        uNightTop: { value: color('#05030b') },
        uNightHorizon: { value: color('#1d1233') },
        uDawnColor: { value: color('#ff8a1f') },
        uMoonColor: { value: color('#f6ecd2') },
      },
    });
    const sky = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(260, 130)), material);
    sky.position.set(0, 20, -80);
    sky.renderOrder = -10;
    this.scene.add(sky);
    return material;
  }

  private buildGround(): void {
    const random = seeded(3);
    const stones = this.canvasTexture(
      makeCanvas(512, 512, (ctx) => {
        ctx.fillStyle = '#0f0a1b';
        ctx.fillRect(0, 0, 512, 512);
        for (let row = 0; row < 8; row++) {
          const shades = Array.from({ length: 6 }, () => 20 + random() * 13);
          for (let column = 0; column < 7; column++) {
            const shade = shades[column % 6];
            ctx.fillStyle = `rgb(${shade + 5} ${shade - 3} ${shade + 21})`;
            ctx.beginPath();
            ctx.roundRect(column * 85.33 - (row % 2) * 42.66 + 4, row * 64 + 4, 77, 56, 16);
            ctx.fill();
          }
        }
      }),
    );
    stones.wrapS = stones.wrapT = THREE.RepeatWrapping;
    stones.repeat.set(64, 24);
    const material = this.keep(new THREE.MeshBasicMaterial({ map: stones }));
    const ground = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(192, 72)), material);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -30);
    ground.renderOrder = -9;
    ground.onBeforeRender = () => (stones.offset.x = (this.distance / 3) % 1);
    this.scene.add(ground);
  }

  private buildHouses(): void {
    const materials = Array.from({ length: HOUSE_VARIANTS }, (_, variant) =>
      this.keep(
        new THREE.MeshBasicMaterial({
          map: this.canvasTexture(
            makeCanvas(HOUSE_WIDTH, HOUSE_HEIGHT, (ctx) => drawHouse(ctx, variant)),
          ),
          transparent: true,
          depthWrite: false,
        }),
      ),
    );
    const geometry = this.keep(new THREE.PlaneGeometry(HOUSE_WIDTH / HOUSE_HEIGHT, 1));
    geometry.translate(0, 0.5, 0);
    ROWS.forEach((row, rowIndex) => {
      const random = seeded(rowIndex + 21);
      for (let i = 0; i < row.count; i++) {
        const mesh = new THREE.Mesh(geometry, materials[Math.floor(random() * HOUSE_VARIANTS)]);
        const size = row.size[0] + random() * (row.size[1] - row.size[0]);
        mesh.scale.set(random() > 0.5 ? size : -size, size, 1);
        mesh.material.side = THREE.DoubleSide;
        mesh.position.set(0, -0.05, row.z - random() * 1.4);
        mesh.renderOrder = -rowIndex * 2;
        this.scene.add(mesh);
        this.loops.push({
          mesh,
          span: row.span,
          origin: ((i + random() * 0.45) / row.count) * row.span,
        });
      }
    });
  }

  private buildLamps(): void {
    const material = this.keep(
      new THREE.MeshBasicMaterial({
        map: this.canvasTexture(makeCanvas(160, 480, drawLamp)),
        transparent: true,
        depthWrite: false,
      }),
    );
    const geometry = this.keep(new THREE.PlaneGeometry(1.1, 3.3));
    geometry.translate(0, 1.65, 0);
    for (let i = 0; i < 4; i++) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(0, 0, -1.6);
      mesh.renderOrder = 5;
      this.scene.add(mesh);
      this.loops.push({ mesh, span: 36, origin: i * 9 + 4 });
    }
  }

  private buildMist(): void {
    const geometry = this.keep(new THREE.PlaneGeometry(1, 1));
    const layers = [
      { z: -3, width: 34, height: 3.4, opacity: 0.5, order: 1 },
      { z: -10, width: 60, height: 8, opacity: 0.75, order: -1 },
      { z: -22, width: 100, height: 15, opacity: 0.85, order: -3 },
    ];
    for (const layer of layers) {
      const material = this.shader({
        vertexShader: WORLD_VERTEX,
        fragmentShader: MIST_FRAGMENT,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: this.time,
          uOffset: { value: 0 },
          uOpacity: { value: layer.opacity },
          uColor: { value: color('#8478a0') },
        },
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.scale.set(layer.width, layer.height, 1);
      mesh.position.set(0, layer.height / 2 - 0.5, layer.z);
      mesh.renderOrder = layer.order;
      this.scene.add(mesh);
      this.mists.push(material);
    }
  }

  private seeds(count: number, seed: number): Float32Array {
    const random = seeded(seed);
    return Float32Array.from({ length: count * 4 }, () => random());
  }

  private buildEmbers(): THREE.ShaderMaterial {
    const count = 170;
    const geometry = this.keep(new THREE.BufferGeometry());
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(this.seeds(count, 5), 4));
    const material = this.shader({
      vertexShader: EMBER_VERTEX,
      fragmentShader: EMBER_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: this.time,
        uSpell: { value: 0 },
        uScale: { value: 900 },
        uHero: { value: new THREE.Vector3() },
      },
    });
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    points.renderOrder = 20;
    this.scene.add(points);
    return material;
  }

  private buildBats(): void {
    const count = 14;
    const wing = [0, 0.1, 0, 0.5, 0.28, 0, 0.34, -0.12, 0, 1, 0.05, 0];
    const mirrored = wing.map((value, index) => (index % 3 === 0 ? -value : value));
    const geometry = this.keep(new THREE.InstancedBufferGeometry());
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([...wing, ...mirrored], 3));
    geometry.setIndex([0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6]);
    geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(this.seeds(count, 9), 4));
    geometry.instanceCount = count;
    const material = this.shader({
      vertexShader: BAT_VERTEX,
      fragmentShader: BAT_FRAGMENT,
      side: THREE.DoubleSide,
      uniforms: { uTime: this.time },
    });
    const bats = new THREE.Mesh(geometry, material);
    bats.frustumCulled = false;
    bats.renderOrder = -3;
    this.scene.add(bats);
  }

  private buildGlow(): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
    const texture = this.canvasTexture(
      makeCanvas(256, 256, (ctx) => {
        const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
        gradient.addColorStop(0, 'rgba(255, 255, 255, .75)');
        gradient.addColorStop(0.35, 'rgba(255, 255, 255, .24)');
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 256, 256);
      }),
    );
    const mesh = new THREE.Mesh(
      this.keep(new THREE.PlaneGeometry(5.6, 5.6)),
      this.keep(
        new THREE.MeshBasicMaterial({
          map: texture,
          transparent: true,
          depthWrite: false,
          depthTest: false,
          fog: false,
          blending: THREE.AdditiveBlending,
        }),
      ),
    );
    mesh.renderOrder = 6;
    this.scene.add(mesh);
    return mesh;
  }

  private async buildRunner(
    sheet: SpriteSheet,
    height: number,
    fps: number,
    order: number,
  ): Promise<Runner> {
    const texture = this.keep(await new THREE.TextureLoader().loadAsync(sheet.src));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.repeat.x = 1 / sheet.frames;
    const material = this.keep(
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        fog: false,
      }),
    );
    const geometry = this.keep(
      new THREE.PlaneGeometry((height * sheet.width) / sheet.height, height),
    );
    const mesh = new THREE.Mesh(geometry, material);
    mesh.renderOrder = order;
    this.scene.add(mesh);
    return { mesh, sheet, fps };
  }
}
