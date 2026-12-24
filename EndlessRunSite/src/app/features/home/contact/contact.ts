import { Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { REPOSITORY_URL } from '../../../core/data/site.data';

const NOT_BLANK = Validators.pattern(/\S/);

@Component({
  selector: 'app-contact',
  imports: [ReactiveFormsModule],
  templateUrl: './contact.html',
  styleUrl: './contact.scss',
})
export class Contact {
  protected readonly topics = ['Sugestão', 'Problema no jogo', 'Problema no site', 'Elogio'];
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, NOT_BLANK, Validators.maxLength(80)]],
    topic: [this.topics[0]],
    message: ['', [Validators.required, NOT_BLANK, Validators.maxLength(2000)]],
  });

  protected invalid(field: 'name' | 'message'): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  /** O site não tem servidor próprio: a mensagem abre pronta como issue no repositório. */
  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      const first = this.form.controls.name.invalid ? 'contato-nome' : 'contato-mensagem';
      document.getElementById(first)?.focus();
      return;
    }
    const { name, topic, message } = this.form.getRawValue();
    const params = new URLSearchParams({
      title: `${topic}: mensagem de ${name.trim()}`,
      body: message.trim(),
    });
    open(`${REPOSITORY_URL}/issues/new?${params}`, '_blank', 'noopener');
  }
}
