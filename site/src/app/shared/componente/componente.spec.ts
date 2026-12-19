import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import axe from 'axe-core';
import { Componente } from './componente';

@Component({
  imports: [Componente],
  template: `
    <app-componente
      nome="LED"
      [foto]="foto()"
      fotoAlt="LED vermelho de 5 mm com a perna longa (ânodo) à esquerda"
      [fotoLargura]="1200"
      [fotoAltura]="800"
      [credito]="credito()"
      licenca="CC BY-SA 4.0"
      fonte="https://commons.wikimedia.org/wiki/File:LED.jpg"
    >
      <svg simbolo-iec viewBox="0 0 40 20" aria-hidden="true" focusable="false">
        <path d="M0 10 H40" stroke="currentColor" />
      </svg>
      @if (ansi()) {
        <svg simbolo-ansi viewBox="0 0 40 20" aria-hidden="true" focusable="false">
          <path d="M0 10 H40" stroke="currentColor" />
        </svg>
      }
      <div descricao><p>Diodo emissor de luz.</p></div>
      <dl pinos>
        <dt>Ânodo (A)</dt>
        <dd>perna mais longa, lado +</dd>
        <dt>Cátodo (K)</dt>
        <dd>perna curta, lado chanfrado</dd>
      </dl>
    </app-componente>
  `,
})
class Hospedeiro {
  readonly foto = input('/assets/artigos/x/led.jpg');
  readonly credito = input('Fulano');
  readonly ansi = input(true);
}

function montar(o: { foto?: string; credito?: string; ansi?: boolean } = {}): HTMLElement {
  document.body.replaceChildren();
  const f = TestBed.createComponent(Hospedeiro);
  if (o.foto !== undefined) f.componentRef.setInput('foto', o.foto);
  if (o.credito !== undefined) f.componentRef.setInput('credito', o.credito);
  if (o.ansi !== undefined) f.componentRef.setInput('ansi', o.ansi);
  document.body.append(f.nativeElement);
  f.detectChanges();
  return f.nativeElement as HTMLElement;
}

describe('Componente', () => {
  it('rotula a ficha e cada símbolo com texto visível', () => {
    const el = montar();
    expect(el.querySelector('section')!.getAttribute('aria-label')).toBe('Componente: LED');
    const legendas = Array.from(el.querySelectorAll('figcaption')).map((c) => c.textContent);
    expect(legendas.some((t) => t!.includes('Símbolo IEC 60617 (usado no Brasil, ABNT)'))).toBe(
      true,
    );
    expect(legendas.some((t) => t!.includes('Símbolo ANSI/IEEE (americano)'))).toBe(true);
  });

  it('projeta símbolos, descrição e pinagem', () => {
    const el = montar();
    expect(el.querySelectorAll('.cp-svg svg').length).toBe(2);
    expect(el.querySelector('.cp-texto')!.textContent).toContain('Diodo emissor');
    expect(el.querySelectorAll('.cp-pinos dt').length).toBe(2);
  });

  it('foto com NgOptimizedImage, link para o original e crédito', () => {
    const el = montar();
    const img = el.querySelector('img')!;
    expect(img.getAttribute('width')).toBe('1200');
    expect(img.getAttribute('alt')).toContain('perna longa');
    expect(el.querySelector('a.cp-link')!.getAttribute('href')).toBe('/assets/artigos/x/led.jpg');
    const cred = el.querySelector('app-credito')!;
    expect(cred.textContent).toContain('Fulano');
    expect(cred.textContent).toContain('CC BY-SA 4.0');
    expect(cred.querySelector('a')!.getAttribute('href')).toContain('commons.wikimedia.org');
  });

  it('foto sem crédito assume o autor', () => {
    const el = montar({ credito: '' });
    expect(el.querySelector('app-credito')!.textContent).toMatch(/Vítor Silvério/);
  });

  it('sem foto não há imagem nem crédito', () => {
    const el = montar({ foto: '' });
    expect(el.querySelector('img')).toBeNull();
    expect(el.querySelector('app-credito')).toBeNull();
  });

  it('sem símbolo ANSI o espaço do símbolo fica vazio (escondido por CSS)', () => {
    const el = montar({ ansi: false });
    const vazios = Array.from(el.querySelectorAll('.cp-svg')).filter((d) => !d.firstElementChild);
    expect(vazios.length).toBe(1);
  });

  it('não tem violações do axe', async () => {
    const el = montar();
    const r = await axe.run(el, { rules: { 'color-contrast': { enabled: false } } });
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });
});
