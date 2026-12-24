import { Character } from '../models/character.model';

export const CHARACTERS: readonly Character[] = [
  {
    id: 'pumpkin',
    name: 'Pumpkin',
    epithet: 'a Abóbora Mágica',
    description:
      'A temida abóbora ninja, pronta para desviar dos inimigos e alcançar seu objetivo a todo custo.',
    image: 'assets/sprites/pumpkin.webp',
    width: 446,
    height: 696,
    facts: [
      { label: 'Papel', value: 'É você' },
      { label: 'Movimentos', value: 'Pula e rasteja' },
      { label: 'Missão', value: 'Impedir a Noite Eterna' },
    ],
  },
  {
    id: 'jack',
    name: 'Jack Sombrio',
    epithet: 'o Cowboy',
    description:
      'Perigoso, persegue a abóbora para acabar com ela por todo o caos que causou na cidade.',
    image: 'assets/sprites/jack.webp',
    width: 311,
    height: 486,
    facts: [
      { label: 'Papel', value: 'Inimigo' },
      { label: 'Ataca', value: 'Pelo chão' },
      { label: 'Como escapar', value: 'Pule por cima' },
    ],
  },
  {
    id: 'vortex',
    name: 'Vortex',
    epithet: 'o Ninja Fantasma',
    description:
      'Habilidoso, usa a destreza para surgir pelo alto e interromper a jornada do herói.',
    image: 'assets/sprites/vortex.webp',
    width: 465,
    height: 480,
    facts: [
      { label: 'Papel', value: 'Inimigo' },
      { label: 'Ataca', value: 'Pelo ar' },
      { label: 'Como escapar', value: 'Rasteje por baixo' },
    ],
  },
];
