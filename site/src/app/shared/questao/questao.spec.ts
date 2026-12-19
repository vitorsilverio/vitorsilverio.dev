import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import axe from 'axe-core';
import { Questao } from './questao';

@Component({
  imports: [Questao],
  template: `
    <app-questao rotulo="Item 3 · múltipla escolha" tipo="multipla" resposta="E" autoria="propria">
      <div class="q-enunciado"><p>Qual NÃO é fundamento?</p></div>
      <ol class="q-alternativas">
        <li>soberania</li>
        <li>cidadania</li>
        <li>separação dos Poderes</li>
      </ol>
      <div class="q-comentario"><p>Está no art. 2º.</p></div>
    </app-questao>
    <app-questao rotulo="Item 1 · certo-errado" tipo="certo-errado" resposta="certo">
      <div class="q-enunciado"><p>Afirmação.</p></div>
    </app-questao>
    <app-questao
      rotulo="Cebraspe 2024 · TCE-PR"
      tipo="certo-errado"
      resposta="errado"
      fonte="https://exemplo.dev/q"
    >
      <div class="q-enunciado"><p>Outra.</p></div>
    </app-questao>
  `,
})
class Hospedeiro {}

describe('Questao', () => {
  beforeEach(() => localStorage.clear());

  async function montar() {
    const f = TestBed.createComponent(Hospedeiro);
    f.detectChanges();
    await f.whenStable();
    return f.nativeElement as HTMLElement;
  }

  const q = (el: HTMLElement, i: number) => el.querySelectorAll('app-questao')[i];
  const radios = (e: Element) => [...e.querySelectorAll<HTMLInputElement>('input[type=radio]')];

  it('depois do boot troca a lista por radios nativos de um mesmo grupo, com letra e texto', async () => {
    const el = await montar();
    const r = radios(q(el, 0));
    expect(r).toHaveLength(3);
    expect(new Set(r.map((i) => i.name)).size).toBe(1);
    expect(q(el, 0).querySelector('ol.q-alternativas')).toBeNull();
    expect([...q(el, 0).querySelectorAll('.alt')].map((l) => l.textContent!.trim())).toEqual([
      '(A)soberania',
      '(B)cidadania',
      '(C)separação dos Poderes',
    ]);
  });

  it('marcar errado mostra o resultado em texto, os selos e abre o comentário', async () => {
    const f = TestBed.createComponent(Hospedeiro);
    f.detectChanges();
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    radios(q(el, 0))[1].click();
    f.detectChanges();
    expect(q(el, 0).querySelector('[role=status]')!.textContent).toBe(
      'Você marcou (B): errado. Resposta: (E).',
    );
    expect(q(el, 0).querySelector('details')!.open).toBe(true);
    expect([...q(el, 0).querySelectorAll('.selo')].map((s) => s.textContent)).toEqual([
      '✗ Sua resposta, errada',
    ]);
  });

  it('certo-errado: acertar mostra "certo" e Refazer limpa a escolha', async () => {
    const f = TestBed.createComponent(Hospedeiro);
    f.detectChanges();
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    radios(q(el, 1))[0].click();
    f.detectChanges();
    expect(q(el, 1).querySelector('[role=status]')!.textContent).toBe('Você marcou Certo: certo.');
    q(el, 1).querySelector<HTMLButtonElement>('.refazer')!.click();
    f.detectChanges();
    expect(q(el, 1).querySelector('[role=status]')!.textContent).toBe('');
    expect(radios(q(el, 1)).some((i) => i.checked)).toBe(false);
    expect(q(el, 1).querySelector('details')!.open).toBe(false);
  });

  it('lembra a escolha ao recarregar (localStorage)', async () => {
    const f = TestBed.createComponent(Hospedeiro);
    f.detectChanges();
    await f.whenStable();
    radios(q(f.nativeElement, 0))[2].click();
    f.detectChanges();
    const g = TestBed.createComponent(Hospedeiro);
    g.detectChanges();
    await g.whenStable();
    expect(radios(q(g.nativeElement, 0))[2].checked).toBe(true);
    expect(q(g.nativeElement, 0).querySelector('[role=status]')!.textContent).toContain(
      '(C): errado',
    );
  });

  it('esconde a resposta e o comentário num <details> fechado', async () => {
    const el = await montar();
    const d = el.querySelector('app-questao details')!;
    expect(d.hasAttribute('open')).toBe(false);
    expect(d.querySelector('summary')!.textContent).toContain('Ver resposta');
    expect(d.textContent).toContain('Resposta: E');
    expect(d.textContent).toContain('Está no art. 2º.');
  });

  it('certo-errado mostra Certo e Errado e capitaliza a resposta', async () => {
    const el = await montar();
    const q = el.querySelectorAll('app-questao')[1];
    expect([...q.querySelectorAll('.alt .texto')].map((l) => l.textContent!.trim())).toEqual([
      'Certo',
      'Errado',
    ]);
    expect(q.querySelector('.resposta strong')!.textContent).toBe('Certo');
  });

  it('indica a autoria própria ou o link da fonte', async () => {
    const el = await montar();
    const qs = el.querySelectorAll('app-questao');
    expect(qs[0].querySelector('.origem')!.textContent).toContain('de minha autoria');
    const a = qs[2].querySelector<HTMLAnchorElement>('.origem a')!;
    expect(a.getAttribute('href')).toBe('https://exemplo.dev/q');
    expect(a.getAttribute('rel')).toBe('noopener');
  });

  it('nomeia o grupo pelo rótulo, com ids únicos', async () => {
    const el = await montar();
    const g = el.querySelector('app-questao [role=group]')!;
    expect(g.getAttribute('aria-labelledby')).toBeTruthy();
    const ids = [...el.querySelectorAll('[id]')].map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('exclui o conteúdo do glossário inline', async () => {
    const el = await montar();
    expect(el.querySelector('app-questao')!.getAttribute('data-glossario')).toBe('nao');
  });

  it('não tem violações do axe', async () => {
    const el = await montar();
    document.body.append(el);
    const r = await axe.run(el, { rules: { 'color-contrast': { enabled: false } } });
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });
});
