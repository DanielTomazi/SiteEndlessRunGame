import { Component, ElementRef, computed, signal, viewChildren } from '@angular/core';
import { CHARACTERS } from '../../../core/data/characters.data';
import { prefersReducedMotion } from '../../../shared/motion';

@Component({
  selector: 'app-characters',
  templateUrl: './characters.html',
  styleUrl: './characters.scss',
})
export class Characters {
  private readonly tabs = viewChildren<ElementRef<HTMLButtonElement>>('tab');
  private readonly calm = prefersReducedMotion();

  protected readonly characters = CHARACTERS;
  protected readonly index = signal(0);
  protected readonly current = computed(() => CHARACTERS[this.index()]);
  protected readonly tilt = signal<readonly [number, number]>([0, 0]);

  protected onKey(event: KeyboardEvent): void {
    const last = CHARACTERS.length - 1;
    const index = this.index();
    const target = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    this.index.set(target);
    this.tabs()[target].nativeElement.focus();
  }

  protected onPointer(event: PointerEvent): void {
    if (this.calm || event.pointerType !== 'mouse') return;
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.tilt.set([
      ((event.clientX - box.left) / box.width) * 2 - 1,
      ((event.clientY - box.top) / box.height) * 2 - 1,
    ]);
  }
}
