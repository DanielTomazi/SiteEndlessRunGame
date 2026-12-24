import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Player, RankedPlayer, playerKey } from '../models/player.model';
import { ExclusionsService, SaveScope } from './exclusions.service';
import { readStorage, writeStorage } from './storage';

export type RankingStatus = 'loading' | 'ready' | 'stale' | 'error';

interface Snapshot {
  readonly players: readonly Player[];
  readonly savedAt: number;
}

const STORAGE_KEY = 'pumpkin-run:ranking';
const TIMEOUT_MS = 12_000;

/** Estado do ranking compartilhado entre a página inicial e o painel administrativo. */
@Injectable({ providedIn: 'root' })
export class RankingStore {
  private readonly http = inject(HttpClient);
  private readonly exclusions = inject(ExclusionsService);
  private readonly snapshot = signal<Snapshot | null>(null);
  private readonly hidden = signal<ReadonlySet<string>>(new Set());
  private pending: Promise<void> | null = null;

  readonly status = signal<RankingStatus>('loading');
  readonly refreshing = signal(false);
  readonly updatedAt = computed(() => this.snapshot()?.savedAt ?? null);

  readonly players = computed<readonly RankedPlayer[]>(() =>
    (this.snapshot()?.players ?? [])
      .filter((player) => !this.hidden().has(playerKey(player)))
      .sort((a, b) => b.pontos - a.pontos)
      .map((player, index) => ({ ...player, posicao: index + 1 })),
  );

  /** Chamadas simultâneas compartilham a mesma requisição. */
  refresh(): Promise<void> {
    this.pending ??= this.load().finally(() => (this.pending = null));
    return this.pending;
  }

  async remove(player: Player): Promise<SaveScope> {
    const scope = await this.exclusions.add(playerKey(player));
    this.hidden.set(new Set(await this.exclusions.load()));
    return scope;
  }

  async restoreAll(): Promise<SaveScope> {
    const scope = await this.exclusions.clear();
    this.hidden.set(new Set(await this.exclusions.load()));
    return scope;
  }

  private async load(): Promise<void> {
    this.refreshing.set(true);
    const [ranking, hidden] = await Promise.allSettled([
      firstValueFrom(this.http.get<Player[]>(environment.rankingUrl).pipe(timeout(TIMEOUT_MS))),
      this.exclusions.load(),
    ]);
    if (hidden.status === 'fulfilled') this.hidden.set(new Set(hidden.value));

    if (ranking.status === 'fulfilled' && Array.isArray(ranking.value)) {
      const players = ranking.value.map(({ nome, pontos }) => ({
        nome: String(nome),
        pontos: Number(pontos) || 0,
      }));
      const snapshot = { players, savedAt: Date.now() };
      this.snapshot.set(snapshot);
      writeStorage(STORAGE_KEY, snapshot);
      this.status.set('ready');
    } else {
      // API fora do ar: usa o último placar salvo neste navegador, se houver.
      if (!this.snapshot()) this.snapshot.set(readStorage<Snapshot | null>(STORAGE_KEY, null));
      this.status.set(this.snapshot() ? 'stale' : 'error');
    }
    this.refreshing.set(false);
  }
}
