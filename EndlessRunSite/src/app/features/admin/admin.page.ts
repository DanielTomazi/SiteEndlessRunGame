import { DecimalPipe } from '@angular/common';
import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { RankedPlayer } from '../../core/models/player.model';
import { SaveScope } from '../../core/services/exclusions.service';
import { RankingStore } from '../../core/services/ranking.store';

type Pending =
  { readonly kind: 'remove'; readonly player: RankedPlayer } | { readonly kind: 'restore' };

@Component({
  selector: 'app-admin-page',
  imports: [DecimalPipe, RouterLink],
  templateUrl: './admin.page.html',
  styleUrl: './admin.page.scss',
})
export class AdminPage {
  protected readonly store = inject(RankingStore);
  protected readonly authenticated = signal(false);
  protected readonly loginError = signal(false);
  protected readonly pending = signal<Pending | null>(null);
  protected readonly saving = signal(false);
  protected readonly message = signal('');
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('confirmDialog');

  protected login(event: Event, input: HTMLInputElement): void {
    event.preventDefault();
    const valid = input.value === environment.adminPassword;
    this.loginError.set(!valid);
    if (!valid) {
      input.select();
      return;
    }
    this.authenticated.set(true);
    void this.store.refresh();
  }

  protected logout(): void {
    this.authenticated.set(false);
    this.message.set('');
  }

  protected ask(action: Pending): void {
    this.pending.set(action);
    this.dialog()?.nativeElement.showModal();
  }

  protected async confirm(): Promise<void> {
    const action = this.pending();
    if (!action || this.saving()) return;
    this.saving.set(true);
    try {
      if (action.kind === 'remove') {
        const scope = await this.store.remove(action.player);
        this.message.set(`${action.player.nome} saiu do ranking${suffix(scope)}`);
      } else {
        const scope = await this.store.restoreAll();
        this.message.set(`Todos os jogadores foram restaurados${suffix(scope)}`);
      }
    } finally {
      this.saving.set(false);
      this.dialog()?.nativeElement.close();
    }
  }
}

const suffix = (scope: SaveScope): string =>
  scope === 'global'
    ? ' para todos os visitantes.'
    : ' só neste navegador: o servidor não respondeu.';
