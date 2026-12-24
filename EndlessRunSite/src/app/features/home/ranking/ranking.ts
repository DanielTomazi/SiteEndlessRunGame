import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RankingStore } from '../../../core/services/ranking.store';
import { Sprite } from '../../../shared/sprite';

const REFRESH_MS = 30_000;
const TOP = 10;

@Component({
  selector: 'app-ranking',
  imports: [DatePipe, DecimalPipe, Sprite],
  templateUrl: './ranking.html',
  styleUrl: './ranking.scss',
})
export class Ranking {
  protected readonly store = inject(RankingStore);
  protected readonly query = signal('');

  protected readonly podium = computed(() => this.store.players().slice(0, 3));
  protected readonly rows = computed(() => {
    const term = normalize(this.query());
    return term
      ? this.store
          .players()
          .filter(({ nome }) => normalize(nome).includes(term))
          .slice(0, TOP)
      : this.store.players().slice(3, TOP);
  });

  constructor() {
    void this.store.refresh();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') void this.store.refresh();
    }, REFRESH_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected search(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }
}

const normalize = (text: string): string =>
  text
    .trim()
    .toLocaleLowerCase('pt-BR')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');
