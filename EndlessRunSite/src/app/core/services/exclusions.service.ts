import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import { readStorage, writeStorage } from './storage';

interface BinResponse {
  readonly record?: { readonly deletedPlayers?: string[] };
}

export type SaveScope = 'global' | 'local';

const STORAGE_KEY = 'deletedPlayers';
const CACHE_MS = 5 * 60 * 1000;
const TIMEOUT_MS = 10_000;

/** Lista de jogadores ocultados do ranking, guardada no JSONBin com cópia local. */
@Injectable({ providedIn: 'root' })
export class ExclusionsService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.jsonBin.baseUrl}/b/${environment.jsonBin.binId}`;
  private readonly headers = { 'X-Master-Key': environment.jsonBin.apiKey };
  private cache: { readonly keys: readonly string[]; readonly expiresAt: number } | null = null;

  async load(): Promise<readonly string[]> {
    if (this.cache && this.cache.expiresAt > Date.now()) return this.cache.keys;
    try {
      return await this.fetchRemote();
    } catch {
      return readStorage<string[]>(STORAGE_KEY, []);
    }
  }

  async add(key: string): Promise<SaveScope> {
    let current: readonly string[];
    try {
      // Sempre parte da versão remota atual, para não sobrescrever exclusões feitas em outro lugar.
      current = await this.fetchRemote();
    } catch {
      this.remember([...new Set([...readStorage<string[]>(STORAGE_KEY, []), key])]);
      return 'local';
    }
    return current.includes(key) ? 'global' : this.save([...current, key]);
  }

  clear(): Promise<SaveScope> {
    return this.save([]);
  }

  private async fetchRemote(): Promise<readonly string[]> {
    const response = await firstValueFrom(
      this.http
        .get<BinResponse>(`${this.url}/latest`, { headers: this.headers })
        .pipe(timeout(TIMEOUT_MS)),
    );
    const keys = response.record?.deletedPlayers ?? [];
    this.remember(keys);
    return keys;
  }

  private async save(keys: readonly string[]): Promise<SaveScope> {
    try {
      const body = { deletedPlayers: keys, lastUpdated: new Date().toISOString(), version: 1 };
      await firstValueFrom(
        this.http.put(this.url, body, { headers: this.headers }).pipe(timeout(TIMEOUT_MS)),
      );
      this.remember(keys);
      return 'global';
    } catch {
      this.remember(keys);
      return 'local';
    }
  }

  private remember(keys: readonly string[]): void {
    this.cache = { keys, expiresAt: Date.now() + CACHE_MS };
    writeStorage(STORAGE_KEY, keys);
  }
}
