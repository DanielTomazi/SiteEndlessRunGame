import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { GAME_URL } from '../../../core/data/site.data';
import { ScrollService } from '../../../core/services/scroll.service';
import { prefersReducedMotion } from '../../../shared/motion';
import type { TownScene } from './town-scene';

@Component({
  selector: 'app-stage',
  imports: [RouterLink],
  templateUrl: './stage.html',
  styleUrl: './stage.scss',
})
export class Stage {
  private readonly destroyRef = inject(DestroyRef);
  private readonly section = viewChild.required<ElementRef<HTMLElement>>('section');
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  protected readonly gameUrl = GAME_URL;
  protected readonly ready = signal(false);
  protected readonly legend = [
    'A cada cem anos, no Halloween, uma lenda antiga acorda em uma pequena cidade mágica.',
    'O feitiço de um bruxo desaparecido dá vida a uma abóbora. O nome dela é Pumpkin.',
    'Então a Noite Eterna começa a cair, disposta a cobrir o mundo inteiro de escuridão.',
    'Só existe um jeito de impedir: Pumpkin precisa correr. E não pode parar.',
  ];

  constructor() {
    afterNextRender(() => void this.start());
  }

  private async start(): Promise<void> {
    let destroyed = false;
    this.destroyRef.onDestroy(() => (destroyed = true));

    let scene: TownScene;
    try {
      // O motor 3D fica fora do pacote inicial: o texto aparece antes, com o cenário em CSS.
      const { TownScene } = await import('./town-scene');
      if (destroyed) return;
      scene = new TownScene(this.canvas().nativeElement);
      await scene.load();
    } catch {
      return; // Sem WebGL, permanece o cenário em CSS.
    }
    if (destroyed) return scene.dispose();
    this.run(scene);
  }

  private run(scene: TownScene): void {
    const section = this.section().nativeElement;
    const canvas = this.canvas().nativeElement;
    const abort = new AbortController();
    const still = prefersReducedMotion();
    let pointer: [number, number] = [0, 0];
    let frame = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const delta = Math.min(0.05, (now - last) / 1000);
      last = now;
      scene.render({ progress: ScrollService.through(section), pointer }, delta, still);
      frame = still ? 0 : requestAnimationFrame(draw);
    };
    const play = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(draw);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const resize = new ResizeObserver(() => {
      scene.resize(canvas.clientWidth, canvas.clientHeight);
      if (still) play();
    });
    resize.observe(canvas);

    // Fora da tela, a cena não consome nada.
    const visibility = new IntersectionObserver(([entry]) =>
      entry.isIntersecting ? play() : stop(),
    );
    visibility.observe(section);

    if (still) {
      addEventListener('scroll', play, { passive: true, signal: abort.signal });
    } else if (matchMedia('(pointer: fine)').matches) {
      addEventListener(
        'pointermove',
        (event) =>
          (pointer = [(event.clientX / innerWidth) * 2 - 1, (event.clientY / innerHeight) * 2 - 1]),
        { passive: true, signal: abort.signal },
      );
    }

    this.ready.set(true);
    this.destroyRef.onDestroy(() => {
      stop();
      abort.abort();
      resize.disconnect();
      visibility.disconnect();
      scene.dispose();
    });
  }
}
