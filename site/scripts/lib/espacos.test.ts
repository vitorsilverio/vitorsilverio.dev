import { describe, expect, it } from 'vitest';

import { preservaEspacosInline } from './espacos.mjs';

describe('preservaEspacosInline', () => {
  it('troca o espaço entre duas tags inline por &ngsp;', () => {
    expect(preservaEspacosInline('<strong>Decompilação</strong> <em>matching</em>')).toBe(
      '<strong>Decompilação</strong>&ngsp;<em>matching</em>',
    );
    expect(preservaEspacosInline('<code>0x3F</code> <strong>rotacionado</strong>')).toBe(
      '<code>0x3F</code>&ngsp;<strong>rotacionado</strong>',
    );
  });

  it('vale para quebra de linha e para links com atributos', () => {
    expect(preservaEspacosInline('<code>a</code>\n<a routerLink="/x">b</a>')).toBe(
      '<code>a</code>&ngsp;<a routerLink="/x">b</a>',
    );
  });

  it('não mexe em espaço junto de texto nem entre blocos', () => {
    const html = '<p>um <em>dois</em> três</p>\n<p>quatro</p>\n<ul>\n<li>x</li>\n</ul>';
    expect(preservaEspacosInline(html)).toBe(html);
  });

  it('não mexe dentro de <pre>', () => {
    const pre =
      '<pre><code class="language-c"><span class="token">a</span> <span>b</span></code> <code>c</code></pre>';
    expect(preservaEspacosInline(pre)).toBe(pre);
  });

  it('não confunde tags que só começam com o nome de uma inline', () => {
    const html = '<b>x</b> <br>';
    expect(preservaEspacosInline(html)).toBe(html);
    expect(preservaEspacosInline('<s>x</s> <section>')).toBe('<s>x</s> <section>');
  });

  it('é idempotente', () => {
    const uma = preservaEspacosInline('<em>a</em> <em>b</em>');
    expect(preservaEspacosInline(uma)).toBe(uma);
  });

  it('cobre os componentes inline gerados (app-traducao, app-nota, span)', () => {
    expect(
      preservaEspacosInline(
        '<strong>a</strong> <app-traducao><span lang="en">x</span></app-traducao>',
      ),
    ).toBe('<strong>a</strong>&ngsp;<app-traducao><span lang="en">x</span></app-traducao>');
    expect(preservaEspacosInline('<em>a</em> <app-nota n="1">b</app-nota>')).toBe(
      '<em>a</em>&ngsp;<app-nota n="1">b</app-nota>',
    );
  });

  it('não duplica o &ngsp; que a tradução já põe e não toca em blocos de componente', () => {
    const ja = '<app-traducao>x</app-traducao>&ngsp;<app-traducao>y</app-traducao>';
    expect(preservaEspacosInline(ja)).toBe(ja);
    const bloco = [
      '<p>a</p>',
      '<app-nota n="1">b</app-nota>',
      '<app-questao>',
      '<div>x</div>',
      '</app-questao>',
    ].join(String.fromCharCode(10));
    expect(preservaEspacosInline(bloco)).toBe(bloco);
  });
});
