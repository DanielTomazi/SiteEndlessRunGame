export interface SpriteSheet {
  readonly src: string;
  readonly frames: number;
  /** Tamanho de um quadro, em pixels da folha. */
  readonly width: number;
  readonly height: number;
}

/** Folhas horizontais com os quadros originais do jogo, em resolução ampliada. */
export const SPRITES = {
  pumpkinRun: { src: 'assets/sprites/pumpkin-run.webp', frames: 8, width: 225, height: 300 },
  pumpkinJump: { src: 'assets/sprites/pumpkin-jump.webp', frames: 8, width: 228, height: 300 },
  pumpkinSlide: { src: 'assets/sprites/pumpkin-slide.webp', frames: 10, width: 276, height: 300 },
  jackRun: { src: 'assets/sprites/jack-run.webp', frames: 10, width: 246, height: 300 },
  vortexFly: { src: 'assets/sprites/vortex-fly.webp', frames: 10, width: 294, height: 300 },
} as const satisfies Record<string, SpriteSheet>;

export type SpriteName = keyof typeof SPRITES;
