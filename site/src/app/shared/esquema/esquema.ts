import { Component, input } from '@angular/core';

/**
 * Esquema elétrico gerado em build (schemdraw). O SVG vem como conteúdo, com traços e textos em
 * `currentColor`, e `aria-hidden`:
 *
 * ```html
 * <app-esquema titulo="Divisor de tensão" resumo="Fonte de 9 V em série com R1 e R2...">
 *   <svg viewBox="0 0 200 100" aria-hidden="true" focusable="false" class="esquema-svg">...</svg>
 * </app-esquema>
 * ```
 *
 * Acessibilidade: como o SVG é decorativo para o leitor de tela, o `resumo` fica visível como
 * legenda (equivale ao desenho para todos, inclusive quem enxerga mal ou tem dificuldade de ler
 * esquemas) e é o texto alternativo do `figure`. O painel do desenho rola na horizontal em tela
 * estreita (focável por teclado) quando o esquema declara `larguraMinima`; sombras nas bordas indicam que há mais para rolar.
 */
let proximoId = 0;

@Component({
  selector: 'app-esquema',
  templateUrl: './esquema.html',
  host: { '[style.--es-min]': 'larguraMinima()' },
  styleUrl: './esquema.css',
})
export class Esquema {
  readonly titulo = input.required<string>();
  readonly resumo = input.required<string>();
  /** Largura mínima do desenho (CSS, ex.: `30rem`) para esquemas largos; vazio = encolhe até caber. */
  readonly larguraMinima = input<string | null>(null);
  /** Ids únicos: pode haver vários esquemas na mesma página. */
  protected readonly id = `es-${proximoId++}`;
}
