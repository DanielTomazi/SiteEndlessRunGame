import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { readStorage, writeStorage } from '../../../core/services/storage';
import { GameState, PracticeGame } from './practice-game';

const BEST_KEY = 'pumpkin-run:treino';
const SWIPE_DISTANCE = 24;
const SWIPE_SLIDE_MS = 600;

@Component({
  selector: 'app-practice',
  templateUrl: './practice.html',
  styleUrl: './practice.scss',
  host: {
    '(document:keydown)': 'onKey($event, true)',
    '(document:keyup)': 'onKey($event, false)',
    '(document:visibilitychange)': 'pause()',
    '(window:blur)': 'pause()',
  },
})
export class Practice {
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private game: PracticeGame | null = null;
  private touchY = 0;
  private swiped = false;

  protected readonly state = signal<GameState>('idle');
  protected readonly score = signal(0);
  protected readonly best = signal(readStorage(BEST_KEY, 0));
  protected readonly jumping = signal(false);
  protected readonly sliding = signal(false);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const canvas = this.canvas().nativeElement;
      const game = new PracticeGame(canvas, (score) => this.finish(score));
      this.game = game;
      let frame = 0;
      let last = 0;

      const loop = (now: number) => {
        game.step(Math.min(0.033, (now - last) / 1000));
        last = now;
        this.score.set(game.score);
        frame = requestAnimationFrame(loop);
      };
      const resize = new ResizeObserver(() => game.resize());
      resize.observe(canvas);
      const visibility = new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(frame);
        if (entry.isIntersecting) {
          last = performance.now();
          frame = requestAnimationFrame(loop);
        } else {
          this.pause();
        }
      });
      visibility.observe(canvas);
      void game.load().catch(() => undefined);

      destroyRef.onDestroy(() => {
        cancelAnimationFrame(frame);
        resize.disconnect();
        visibility.disconnect();
      });
    });
  }

  protected play(): void {
    if (this.state() === 'paused') this.game?.setPaused(false);
    else this.game?.start();
    this.state.set('running');
    this.canvas().nativeElement.focus({ preventScroll: true });
  }

  protected pause(): void {
    if (this.state() !== 'running') return;
    this.game?.setPaused(true);
    this.release();
    this.state.set('paused');
  }

  /** As teclas só são capturadas durante a partida; fora dela, continuam rolando a página. */
  protected onKey(event: KeyboardEvent, down: boolean): void {
    if (this.state() !== 'running') return;
    if (event.key === 'Escape' && down) return this.pause();
    if (event.key === 'ArrowUp' || event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) this.jump(down);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!event.repeat) this.slide(down);
    }
  }

  protected jump(down: boolean): void {
    this.jumping.set(down);
    if (down) this.game?.jump();
  }

  protected slide(down: boolean): void {
    this.sliding.set(down);
    this.game?.slide(down);
  }

  protected touchStart(event: PointerEvent): void {
    if (this.state() !== 'running') return;
    this.touchY = event.clientY;
    this.swiped = false;
  }

  protected touchMove(event: PointerEvent): void {
    if (this.state() !== 'running' || this.swiped || !event.buttons) return;
    if (event.clientY - this.touchY > SWIPE_DISTANCE) {
      this.swiped = true;
      this.slide(true);
      setTimeout(() => this.slide(false), SWIPE_SLIDE_MS);
    }
  }

  protected touchEnd(): void {
    if (this.state() !== 'running' || this.swiped) return;
    this.jump(true);
    setTimeout(() => this.jumping.set(false), 160);
  }

  private release(): void {
    this.jumping.set(false);
    this.slide(false);
  }

  private finish(score: number): void {
    this.release();
    this.score.set(score);
    this.state.set('over');
    if (score > this.best()) {
      this.best.set(score);
      writeStorage(BEST_KEY, score);
    }
  }
}
