import { Component, computed, input } from '@angular/core';
import { SPRITES, SpriteName } from './sprites';

/** Personagem animado quadro a quadro. A altura vem do CSS de quem usa. */
@Component({
  selector: 'app-sprite',
  template: '',
  styles: `
    :host {
      display: block;
      background-repeat: no-repeat;
      animation: frames var(--duration, 0.55s) infinite;
      animation-play-state: paused;
    }
    :host(.playing) {
      animation-play-state: running;
    }
    @keyframes frames {
      from {
        background-position: 0 0;
      }
      to {
        background-position: 100% 0;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      :host {
        animation: none;
      }
    }
  `,
  host: {
    'aria-hidden': 'true',
    '[class.playing]': 'playing()',
    '[style.background-image]': '"url(" + sheet().src + ")"',
    '[style.background-size]': 'sheet().frames * 100 + "% 100%"',
    '[style.aspect-ratio]': 'sheet().width + " / " + sheet().height',
    '[style.animation-timing-function]': '"steps(" + sheet().frames + ", jump-none)"',
  },
})
export class Sprite {
  readonly name = input.required<SpriteName>();
  readonly playing = input(true);
  protected readonly sheet = computed(() => SPRITES[this.name()]);
}
