import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Footer } from './layout/footer/footer';
import { Header } from './layout/header/header';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Footer],
  template: `
    <a class="skip-link" href="#conteudo" (click)="focusContent($event, main)"
      >Pular para o conteúdo</a
    >
    <app-header />
    <main id="conteudo" tabindex="-1" #main>
      <router-outlet />
    </main>
    <app-footer />
  `,
})
export class App {
  protected focusContent(event: Event, main: HTMLElement): void {
    event.preventDefault();
    main.focus();
  }
}
