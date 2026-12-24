export type CharacterId = 'pumpkin' | 'jack' | 'vortex';

export interface Character {
  readonly id: CharacterId;
  readonly name: string;
  readonly epithet: string;
  readonly description: string;
  readonly image: string;
  readonly width: number;
  readonly height: number;
  readonly facts: readonly { readonly label: string; readonly value: string }[];
}
