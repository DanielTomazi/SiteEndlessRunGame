import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GAME_URL, REPOSITORY_URL } from '../../core/data/site.data';

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  template: `
    <footer>
      <div class="wrap">
        <p>
          Pumpkin Run, projeto acadêmico de Ciência da Computação da Universidade Nove de Julho.
        </p>
        <ul>
          <li><a [href]="gameUrl">Jogo</a></li>
          <li><a [href]="repositoryUrl" target="_blank" rel="noopener">GitHub</a></li>
          <li><a routerLink="/admin">Administração</a></li>
        </ul>
      </div>
    </footer>
  `,
  styles: `
    footer {
      padding-block: 2rem;
      background: #0c0816;
      color: var(--mist);
      font-size: 1rem;
    }
    .wrap {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 1rem 3rem;
    }
    p {
      max-width: 48ch;
    }
    ul {
      display: flex;
      flex-wrap: wrap;
      gap: 0 1.5rem;
    }
    a {
      display: inline-block;
      padding-block: 0.4rem;
      text-underline-offset: 0.25em;
    }
    a:hover {
      color: var(--pumpkin);
    }
  `,
})
export class Footer {
  protected readonly gameUrl = GAME_URL;
  protected readonly repositoryUrl = REPOSITORY_URL;
}
