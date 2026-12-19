import { TestBed } from '@angular/core/testing';
import { Credito } from './credito';

function render(o: Record<string, string>): HTMLElement {
  const f = TestBed.createComponent(Credito);
  for (const [k, v] of Object.entries(o)) f.componentRef.setInput(k, v);
  f.detectChanges();
  return f.nativeElement as HTMLElement;
}

describe('Credito', () => {
  it('mostra "Foto: crédito · licença" com link para a fonte em nova aba', () => {
    const el = render({ credito: 'Fulano', licenca: 'CC BY-SA 4.0', fonte: 'https://x.org/f' });
    expect(el.textContent).toMatch(/Foto:\s*Fulano/);
    expect(el.textContent).toContain('· CC BY-SA 4.0');
    const a = el.querySelector('a') as HTMLAnchorElement;
    expect(a.getAttribute('href')).toBe('https://x.org/f');
    expect(a.target).toBe('_blank');
    expect(a.rel).toContain('noopener');
    expect(a.textContent).toContain('outra aba');
  });

  it('sem crédito assume foto do autor, sem link e sem licença', () => {
    const el = render({});
    expect(el.textContent).toMatch(/Foto:\s*Vítor Silvério/);
    expect(el.querySelector('a')).toBeNull();
    expect(el.textContent).not.toContain('·');
  });
});
