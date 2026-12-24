export interface Player {
  readonly nome: string;
  readonly pontos: number;
}

export interface RankedPlayer extends Player {
  readonly posicao: number;
}

/** Identificador usado na lista de exclusões, no mesmo formato gravado pelo site original. */
export const playerKey = ({ nome, pontos }: Player): string => `${nome}_${pontos}`;
