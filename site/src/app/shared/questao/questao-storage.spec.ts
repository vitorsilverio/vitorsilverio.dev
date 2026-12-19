import { TestBed } from '@angular/core/testing';
import { CHAVE_QUESTOES, MAX_ITENS, QuestaoStorage, TTL_MS } from './questao-storage';

describe('QuestaoStorage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-19T12:00:00Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  const criar = () => TestBed.inject(QuestaoStorage);
  const bruto = () => JSON.parse(localStorage.getItem(CHAVE_QUESTOES)!);

  it('grava e lê no formato { v, itens: { id: { r, t } } }', () => {
    const s = criar();
    s.gravar('a#1', 'B');
    expect(s.ler('a#1')).toBe('B');
    expect(bruto()).toEqual({ v: 1, itens: { 'a#1': { r: 'B', t: Date.now() } } });
  });

  it('remover apaga a chave quando não sobra nada', () => {
    const s = criar();
    s.gravar('a#1', 'B');
    s.remover('a#1');
    expect(s.ler('a#1')).toBeNull();
    expect(localStorage.getItem(CHAVE_QUESTOES)).toBeNull();
  });

  it('descarta entradas com mais de 30 dias na leitura e na escrita', () => {
    const s = criar();
    s.gravar('velha', 'A');
    vi.advanceTimersByTime(TTL_MS - 1000);
    expect(s.ler('velha')).toBe('A');
    vi.advanceTimersByTime(2000);
    expect(s.ler('velha')).toBeNull();
    s.gravar('nova', 'C');
    expect(Object.keys(bruto().itens)).toEqual(['nova']);
  });

  it('limita a 200 entradas, tirando as mais antigas', () => {
    const s = criar();
    for (let i = 0; i < MAX_ITENS + 5; i++) {
      s.gravar(`q${i}`, 'A');
      vi.advanceTimersByTime(10);
    }
    const ids = Object.keys(bruto().itens);
    expect(ids).toHaveLength(MAX_ITENS);
    expect(ids).not.toContain('q0');
    expect(ids).toContain(`q${MAX_ITENS + 4}`);
  });

  it('JSON corrompido ou de outro formato vira armazenamento vazio', () => {
    for (const lixo of ['{nao e json', '{"v":2,"itens":{}}', 'null', '[]', '{"v":1,"itens":[1]}']) {
      localStorage.setItem(CHAVE_QUESTOES, lixo);
      const s = TestBed.runInInjectionContext(() => new QuestaoStorage());
      expect(s.ler('x')).toBeNull();
      s.gravar('x', 'D');
      expect(bruto().itens.x.r).toBe('D');
    }
  });

  it('ignora entradas malformadas', () => {
    localStorage.setItem(
      CHAVE_QUESTOES,
      JSON.stringify({
        v: 1,
        itens: { a: { r: 1, t: Date.now() }, b: null, c: { r: 'A', t: Date.now() } },
      }),
    );
    const s = criar();
    expect(s.ler('a')).toBeNull();
    expect(s.ler('b')).toBeNull();
    expect(s.ler('c')).toBe('A');
  });

  it('sem localStorage (lança) funciona em memória', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('negado');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('cota');
    });
    const s = criar();
    expect(() => s.gravar('m', 'E')).not.toThrow();
    expect(s.ler('m')).toBe('E');
  });
});
