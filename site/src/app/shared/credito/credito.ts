import { Component, computed, input } from '@angular/core';

/**
 * Linha de crédito de uma foto: "Foto: {credito} · {licenca}", com o crédito ligado à `fonte`
 * (nova aba, com aviso para leitor de tela). Sem `credito`, assume foto do autor.
 * Usado por `app-figura` e `app-componente`.
 */
@Component({
  selector: 'app-credito',
  template: `
    <p class="cr">
      Foto:
      @if (fonte()) {
        <a [href]="fonte()" target="_blank" rel="noopener"
          >{{ nome() }}<span class="cr-sr"> (abre a fonte em outra aba)</span></a
        >
      } @else {
        {{ nome() }}
      }
      @if (licenca()) {
        · {{ licenca() }}
      }
    </p>
  `,
  styles: `
    :host {
      display: block;
    }
    .cr {
      margin: 0.35rem 0 0;
      font-size: 0.8125rem;
      line-height: 1.5;
      color: var(--muted);
    }
    .cr a {
      color: inherit;
      text-decoration: underline;
      text-underline-offset: 2px;
    }
    .cr a:focus-visible {
      outline: 2px solid var(--ring);
      outline-offset: 2px;
      border-radius: 2px;
    }
    .cr-sr {
      position: absolute;
      width: 1px;
      height: 1px;
      margin: -1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  `,
})
export class Credito {
  readonly credito = input('');
  readonly licenca = input('');
  readonly fonte = input('');

  protected readonly nome = computed(() => this.credito().trim() || 'Vítor Silvério');
}
