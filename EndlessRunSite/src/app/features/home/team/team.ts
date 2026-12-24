import { Component, signal } from '@angular/core';
import { TEAM } from '../../../core/data/team.data';

@Component({
  selector: 'app-team',
  template: `
    <section id="sobre-nos">
      <div class="wrap">
        <h2 class="rise">Quem criou essa corrida</h2>
        <p class="lead rise">
          Projeto educacional de estudantes de Ciência da Computação da Universidade Nove de Julho.
        </p>
        <ul>
          @for (member of team; track member.name) {
            <li
              [class.open]="open() === $index"
              (pointerenter)="open.set($index)"
              (focusin)="open.set($index)"
            >
              <a [href]="member.linkedin" target="_blank" rel="noopener noreferrer">
                <img [src]="member.photo" alt="" width="640" height="800" loading="lazy" />
                <span class="caption">
                  <strong>{{ member.name }}</strong>
                  <span>Ver LinkedIn<span class="visually-hidden">, abre em nova aba</span></span>
                </span>
              </a>
            </li>
          }
        </ul>
      </div>
    </section>
  `,
  styleUrl: './team.scss',
})
export class Team {
  protected readonly team = TEAM;
  protected readonly open = signal(0);
}
