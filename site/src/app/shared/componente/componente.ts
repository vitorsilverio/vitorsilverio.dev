import { NgOptimizedImage } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { Credito } from '../credito/credito';

/**
 * Ficha de um componente eletrônico: símbolo IEC (principal), símbolo ANSI e foto opcionais,
 * descrição e pinagem. Conteúdo projetado por atributo:
 *
 * ```html
 * <app-componente nome="LED" foto="/assets/artigos/x/led.jpg" fotoAlt="..."
 *   [fotoLargura]="1200" [fotoAltura]="800" credito="Fulano" licenca="CC BY-SA 4.0" fonte="https://...">
 *   <svg simbolo-iec ...></svg>
 *   <svg simbolo-ansi ...></svg>
 *   <div descricao><p>...</p></div>
 *   <dl pinos><dt>Ânodo</dt><dd>perna longa</dd></dl>
 * </app-componente>
 * ```
 *
 * Os SVGs são `aria-hidden`; cada símbolo fica numa `figure` com `figcaption` visível, que dá o
 * nome. Foto sem `credito` é tratada como do autor.
 */
@Component({
  selector: 'app-componente',
  imports: [NgOptimizedImage, Credito],
  templateUrl: './componente.html',
  styleUrl: './componente.css',
})
export class Componente {
  readonly nome = input.required<string>();
  readonly foto = input('');
  readonly fotoAlt = input('');
  readonly fotoLargura = input(0);
  readonly fotoAltura = input(0);
  readonly credito = input('');
  readonly licenca = input('');
  readonly fonte = input('');

  protected readonly temFoto = computed(
    () => this.foto() !== '' && this.fotoLargura() > 0 && this.fotoAltura() > 0,
  );
}
