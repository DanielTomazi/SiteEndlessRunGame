import { Injectable, signal } from '@angular/core';

/** Uma única leitura de rolagem por quadro, compartilhada por todas as animações do site. */
@Injectable({ providedIn: 'root' })
export class ScrollService {
  readonly y = signal(0);
  readonly progress = signal(0);
  readonly scrolling = signal(false);

  private frame = 0;
  private idleTimer = 0;

  constructor() {
    const schedule = () => {
      if (!this.frame) this.frame = requestAnimationFrame(() => this.read());
    };
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule, { passive: true });
    schedule();
  }

  /** Quanto do elemento já foi percorrido, de 0 (topo na tela) a 1 (fim na tela). */
  static through(element: HTMLElement): number {
    const rect = element.getBoundingClientRect();
    return Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height - innerHeight)));
  }

  private read(): void {
    this.frame = 0;
    const max = document.documentElement.scrollHeight - innerHeight;
    if (scrollY !== this.y()) {
      this.scrolling.set(true);
      clearTimeout(this.idleTimer);
      this.idleTimer = window.setTimeout(() => this.scrolling.set(false), 160);
    }
    this.y.set(scrollY);
    this.progress.set(max > 0 ? Math.min(1, scrollY / max) : 0);
  }
}
