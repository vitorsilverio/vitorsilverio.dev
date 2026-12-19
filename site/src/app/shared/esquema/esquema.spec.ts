import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import axe from 'axe-core';
import { Esquema } from './esquema';

@Component({
  imports: [Esquema],
  template: `
    <app-esquema titulo="Divisor de tensão" resumo="Fonte de 9 V em série com R1 e R2.">
      <svg viewBox="0 0 200 100" aria-hidden="true" focusable="false" class="esquema-svg">
        <path d="M10 50 H190" stroke="currentColor" fill="none" />
      </svg>
    </app-esquema>
    <app-esquema titulo="Outro" resumo="Segundo esquema na mesma página." />
  `,
})
class Hospedeiro {}

function montar(): HTMLElement {
  document.body.replaceChildren();
  const f = TestBed.createComponent(Hospedeiro);
  document.body.append(f.nativeElement);
  f.detectChanges();
  return f.nativeElement as HTMLElement;
}

describe('Esquema', () => {
  it('mostra o título e o resumo como legenda visível do figure', () => {
    const el = montar();
    const cap = el.querySelector('figure figcaption')!;
    expect(cap.textContent).toContain('Divisor de tensão');
    expect(cap.textContent).toContain('Fonte de 9 V em série com R1 e R2.');
  });

  it('projeta o SVG (aria-hidden) dentro do painel rolável e focável', () => {
    const el = montar();
    const painel = el.querySelector('.es-painel') as HTMLElement;
    expect(painel.tabIndex).toBe(0);
    expect(painel.getAttribute('aria-label')).toContain('Divisor de tensão');
    expect(painel.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('sem larguraMinima o desenho encolhe até caber; com ela, declara a largura legível', () => {
    const f = TestBed.createComponent(Esquema);
    f.componentRef.setInput('titulo', 'T');
    f.componentRef.setInput('resumo', 'R');
    f.detectChanges();
    const host = f.nativeElement as HTMLElement;
    expect(host.style.getPropertyValue('--es-min')).toBe('');
    f.componentRef.setInput('larguraMinima', '30rem');
    f.detectChanges();
    expect(host.style.getPropertyValue('--es-min')).toBe('30rem');
  });

  it('nomeia e descreve o figure com ids únicos por instância', () => {
    const el = montar();
    const figs = Array.from(el.querySelectorAll('figure'));
    const ids = figs.flatMap((f) => [
      f.getAttribute('aria-labelledby')!,
      f.getAttribute('aria-describedby')!,
    ]);
    expect(new Set(ids).size).toBe(4);
    for (const f of figs) {
      expect(el.querySelector('#' + f.getAttribute('aria-labelledby'))).not.toBeNull();
    }
  });

  it('não tem violações do axe', async () => {
    const el = montar();
    const r = await axe.run(el, { rules: { 'color-contrast': { enabled: false } } });
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });
});
