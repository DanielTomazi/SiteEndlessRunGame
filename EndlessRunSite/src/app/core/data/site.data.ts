export const GAME_URL = 'https://pumpkin-run.vercel.app/';
export const REPOSITORY_URL = 'https://github.com/DanielTomazi/SiteEndlessRunGame';

export interface SectionLink {
  readonly fragment: string;
  readonly label: string;
}

export const SECTIONS: readonly SectionLink[] = [
  { fragment: 'inicio', label: 'Início' },
  { fragment: 'sobre', label: 'Personagens' },
  { fragment: 'como-jogar', label: 'Como jogar' },
  { fragment: 'ranking', label: 'Ranking' },
  { fragment: 'sobre-nos', label: 'Equipe' },
  { fragment: 'fale-conosco', label: 'Contato' },
];
