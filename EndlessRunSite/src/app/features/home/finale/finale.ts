import { Component, ElementRef, computed, inject, viewChild } from '@angular/core';
import { GAME_URL } from '../../../core/data/site.data';
import { ScrollService } from '../../../core/services/scroll.service';
import { Sprite } from '../../../shared/sprite';

/** Encerramento: a rolagem faz Pumpkin atravessar a tela com Jack e Vortex logo atrás. */
@Component({
  selector: 'app-finale',
  imports: [Sprite],
  template: `
    <section #section [style.--run]="run()">
      <div class="wrap">
        <h2>A cidade está contando com você</h2>
        <a class="btn" [href]="gameUrl">Jogar agora</a>
      </div>
      <div class="chase" aria-hidden="true">
        <app-sprite class="vortex" name="vortexFly" />
        <app-sprite class="jack" name="jackRun" />
        <app-sprite class="pumpkin" name="pumpkinRun" />
      </div>
    </section>
  `,
  styleUrl: './finale.scss',
})
export class Finale {
  private readonly scroll = inject(ScrollService);
  private readonly section = viewChild.required<ElementRef<HTMLElement>>('section');
  protected readonly gameUrl = GAME_URL;

  protected readonly run = computed(() => {
    this.scroll.y();
    const { top, height } = this.section().nativeElement.getBoundingClientRect();
    return Math.min(1, Math.max(0, (innerHeight - top) / height));
  });
}
