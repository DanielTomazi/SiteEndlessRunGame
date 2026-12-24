import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';
import { GAME_URL, SECTIONS } from '../../core/data/site.data';
import { ScrollService } from '../../core/services/scroll.service';
import { Sprite } from '../../shared/sprite';

@Component({
  selector: 'app-header',
  imports: [RouterLink, Sprite],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {
  private readonly router = inject(Router);
  protected readonly scroll = inject(ScrollService);
  protected readonly gameUrl = GAME_URL;
  protected readonly sections = SECTIONS;
  protected readonly menuOpen = signal(false);
  private readonly menu = viewChild.required<ElementRef<HTMLDialogElement>>('menu');

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: '/' },
  );
  protected readonly onHome = computed(() => !this.url().startsWith('/admin'));

  protected readonly active = computed(() => {
    this.scroll.y();
    if (!this.onHome()) return '';
    const line = innerHeight * 0.45;
    let current = SECTIONS[0].fragment;
    for (const { fragment } of SECTIONS) {
      const top = document.getElementById(fragment)?.getBoundingClientRect().top;
      if (top !== undefined && top <= line) current = fragment;
    }
    return current;
  });

  protected openMenu(): void {
    this.menu().nativeElement.showModal();
    this.menuOpen.set(true);
  }

  protected closeMenu(): void {
    this.menu().nativeElement.close();
  }
}
