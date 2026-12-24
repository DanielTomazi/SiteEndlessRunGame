/** Direção da cena: cada quadro-chave corresponde a um trecho do texto da lenda. */
export interface Shot {
  readonly camera: readonly [number, number, number];
  readonly look: readonly [number, number, number];
  /** 0 = entardecer, 1 = Noite Eterna, com a lua encoberta. */
  readonly night: number;
  readonly dawn: number;
  readonly spell: number;
  /** Distância de Jack até Pumpkin. */
  readonly jack: number;
  readonly vortex: number;
  readonly glow: number;
}

const SHOTS: readonly Shot[] = [
  {
    camera: [0, 2.15, 9],
    look: [0, 2.15, 0],
    night: 0,
    dawn: 0,
    spell: 0,
    jack: 3,
    vortex: 0,
    glow: 0.35,
  },
  {
    camera: [0, 1.9, 12],
    look: [0, 3.6, -10],
    night: 0.1,
    dawn: 0,
    spell: 0,
    jack: 7,
    vortex: 0,
    glow: 0.3,
  },
  {
    camera: [0.1, 1.5, 7],
    look: [0.1, 1.45, 0],
    night: 0.35,
    dawn: 0,
    spell: 1,
    jack: 8,
    vortex: 0,
    glow: 0.6,
  },
  {
    camera: [0, 2.5, 10],
    look: [0, 3, -4],
    night: 1,
    dawn: 0,
    spell: 0,
    jack: 2.1,
    vortex: 1,
    glow: 0.8,
  },
  {
    camera: [0, 1.7, 7.8],
    look: [0, 1.9, 0],
    night: 0.35,
    dawn: 1,
    spell: 0,
    jack: 7.5,
    vortex: 0,
    glow: 1,
  },
];

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
type Vec = readonly [number, number, number];
const mixVec = (a: Vec, b: Vec, t: number): Vec => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
];

export function shotAt(progress: number): Shot {
  const position = Math.min(1, Math.max(0, progress)) * (SHOTS.length - 1);
  const index = Math.min(SHOTS.length - 2, Math.floor(position));
  const raw = position - index;
  const t = raw * raw * (3 - 2 * raw);
  const a = SHOTS[index];
  const b = SHOTS[index + 1];
  return {
    camera: mixVec(a.camera, b.camera, t),
    look: mixVec(a.look, b.look, t),
    night: mix(a.night, b.night, t),
    dawn: mix(a.dawn, b.dawn, t),
    spell: mix(a.spell, b.spell, t),
    jack: mix(a.jack, b.jack, t),
    vortex: mix(a.vortex, b.vortex, t),
    glow: mix(a.glow, b.glow, t),
  };
}
