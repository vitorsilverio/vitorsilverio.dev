import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  escapaTemplate,
  hashEsquema,
  obterSvg,
  parseCerca,
  parseFoto,
  parsePinos,
  posprocessaSvg,
  tagCircuito,
  tagComponente,
  VERSAO_CACHE,
} from './circuito.mjs';

// SVG fixo no formato que o schemdraw 0.23 devolve (com defs/ids e texto com chaves e arroba).
const SVG_BRUTO =
  '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xml:lang="en" height="58.8pt" width="117.2pt" viewBox="-4.6 -45.2 117.2 58.8" style="background-color:none;">' +
  '<defs><marker id="seta"><path d="M0 0" fill="black" /></marker></defs>' +
  '<path d="M 0,0 L 36,0" marker-end="url(#seta)" style="stroke:black;fill:none;stroke-width:2;stroke-dasharray:-;" />' +
  '<use href="#seta" />' +
  '<text x="54.0" y="-40.6" fill="black" font-size="14" font-family="sans" text-anchor="middle"><tspan x="54.0" dy="14">R{1} @a</tspan></text>' +
  '</svg>';
const SVG_OUTRO = SVG_BRUTO.replace('36,0', '48,0');

const renderInline = (md: string) => md.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const semDims = () => null;

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'esquemas-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const executorFixo = (svg = SVG_BRUTO) =>
  vi.fn((_codigo: string, _estilo: string) => ({ svg, erro: null }));

describe('posprocessaSvg', () => {
  const saida = posprocessaSvg(SVG_BRUTO, 'esq-1-')!;

  it('mantém só o viewBox e marca o desenho como decorativo', () => {
    expect(saida).toMatch(
      /^<svg viewBox="-4.6 -45.2 117.2 58.8" style="--es-w:135px" aria-hidden="true" focusable="false" class="esquema-svg">/,
    );
    expect(saida).not.toMatch(/width=|height=|xmlns|xml:lang|background/);
  });

  it('troca preto por currentColor, sem sobrar preto', () => {
    expect(saida).toContain('stroke:currentColor');
    expect(saida).toContain('fill="currentColor"');
    expect(saida).not.toMatch(/black|#000/i);
  });

  it('remove a fonte fixa e o dasharray inválido; texto continua <text>', () => {
    expect(saida).not.toContain('font-family');
    expect(saida).not.toContain('dasharray');
    expect(saida).toContain('<text ');
  });

  it('prefixa ids e suas referências', () => {
    expect(saida).toContain('id="esq-1-seta"');
    expect(saida).toContain('url(#esq-1-seta)');
    expect(saida).toContain('href="#esq-1-seta"');
    expect(saida).not.toContain('"seta"');
  });

  it('escapa chaves e arroba para o template Angular', () => {
    expect(saida).toContain('R&#123;1&#125; &#64;a');
    expect(escapaTemplate('{a}@')).toBe('&#123;a&#125;&#64;');
  });

  it('aceita atributos extras e recusa SVG sem viewBox', () => {
    expect(saida).toContain('style="--es-w:135px"'); // 117,2 x 1,15
    expect(posprocessaSvg(SVG_BRUTO, 'p-', 'simbolo-iec')).toMatch(/^<svg simbolo-iec viewBox=/);
    expect(posprocessaSvg('<svg width="1"></svg>', 'p-')).toBeNull();
    expect(posprocessaSvg('lixo', 'p-')).toBeNull();
  });
});

describe('cache', () => {
  it('o hash muda com código, estilo e versão', () => {
    const base = hashEsquema('d += elm.Resistor()\n', 'iec');
    expect(base).toMatch(/^[0-9a-f]{64}$/);
    expect(hashEsquema('d += elm.Resistor()\n', 'ansi')).not.toBe(base);
    expect(hashEsquema('d += elm.Capacitor()\n', 'iec')).not.toBe(base);
    expect(VERSAO_CACHE).toContain('schemdraw-');
  });

  it('grava o SVG no primeiro uso e depois lê do cache sem chamar o Docker', () => {
    const executa = executorFixo();
    const a = obterSvg('x\n', 'iec', { dirCache: dir, executa });
    const b = obterSvg('x\n', 'iec', { dirCache: dir, executa });
    expect(executa).toHaveBeenCalledTimes(1);
    expect(a.doCache).toBe(false);
    expect(b.doCache).toBe(true);
    expect(b.svg?.trim()).toBe(SVG_BRUTO);
    expect(readdirSync(dir)).toEqual([`${a.hash}.svg`]);
  });

  it('com cache e sem Docker funciona; sem cache o erro vem do executor', () => {
    const { hash } = obterSvg('y\n', 'iec', { dirCache: dir, executa: executorFixo() });
    const semDocker = vi.fn(() => ({ svg: null, erro: 'sem docker' }));
    expect(obterSvg('y\n', 'iec', { dirCache: dir, executa: semDocker }).svg).toContain('<svg');
    expect(semDocker).not.toHaveBeenCalled();
    writeFileSync(join(dir, `${hash}.svg`), SVG_OUTRO);
    expect(obterSvg('y\n', 'iec', { dirCache: dir, executa: semDocker }).svg).toBe(SVG_OUTRO);
    const r = obterSvg('z\n', 'iec', { dirCache: dir, executa: semDocker });
    expect(r).toMatchObject({ svg: null, erro: 'sem docker' });
  });
});

describe('parseCerca / parsePinos / parseFoto', () => {
  it('separa metadados do corpo e avisa chave desconhecida', () => {
    const r = parseCerca('resumo: a\nfoo: b\n---\ncorpo', ['resumo'], 'n', true);
    expect(r.meta).toEqual({ resumo: 'a' });
    expect(r.corpo).toBe('corpo');
    expect(r.erros[0]).toContain('foo: b');
  });

  it('exige o corte quando pedido e o dispensa quando opcional', () => {
    expect(parseCerca('resumo: a', ['resumo'], 'n', true).erros[0]).toContain('---');
    const r = parseCerca('simbolo: LED', ['simbolo'], 'n', false);
    expect(r.erros).toEqual([]);
    expect(r.meta['simbolo']).toBe('LED');
  });

  it('pinos separam por ponto e vírgula e cortam no primeiro dois-pontos', () => {
    const { pinos, erros } = parsePinos(
      'Ânodo (A): perna longa, lado + ; Cátodo (K): perna curta ; quebrado',
    );
    expect(pinos).toEqual([
      { nome: 'Ânodo (A)', descricao: 'perna longa, lado +' },
      { nome: 'Cátodo (K)', descricao: 'perna curta' },
    ]);
    expect(erros).toHaveLength(1);
  });

  it('foto lê as dimensões do arquivo quando vazias e recusa sem alt', () => {
    expect(
      parseFoto('/a.jpg | alt | | Fulano | CC BY 4.0 | https://x', () => ({
        largura: 3,
        altura: 2,
      })).foto,
    ).toEqual({
      src: '/a.jpg',
      alt: 'alt',
      largura: 3,
      altura: 2,
      credito: 'Fulano',
      licenca: 'CC BY 4.0',
      fonte: 'https://x',
    });
    expect(parseFoto('/a.jpg', semDims).foto).toBeNull();
    expect(parseFoto('/a.jpg | alt', semDims).erros[0]).toContain('não encontrado');
    expect(parseFoto('/a.jpg | alt | 10 x 5 | Fulano', semDims).erros[0]).toContain('sem licença');
  });
});

describe('tagCircuito', () => {
  const corpo = 'resumo: Fonte e resistor em série.\nestilo: iec\n---\nd += elm.Resistor()\n';

  it('gera <app-esquema> com título, resumo e SVG inline', () => {
    const executa = executorFixo();
    const { html, erros } = tagCircuito('Divisor de tensão', corpo, { dirCache: dir, executa });
    expect(erros).toEqual([]);
    expect(html).toMatch(
      /^<app-esquema titulo="Divisor de tensão" resumo="Fonte e resistor em série\.">\n  <svg viewBox=/,
    );
    expect(html).toMatch(/<\/svg>\n<\/app-esquema>\n$/);
    expect(html).toContain('currentColor');
    expect(executa).toHaveBeenCalledWith('d += elm.Resistor()\n', 'iec');
  });

  it('o estilo ansi chega ao executor; estilo inválido ignora o bloco', () => {
    const executa = executorFixo();
    tagCircuito('T', 'resumo: r\nestilo: ansi\n---\nd += elm.Resistor()', {
      dirCache: dir,
      executa,
    });
    expect(executa).toHaveBeenCalledWith('d += elm.Resistor()\n', 'ansi');
    const r = tagCircuito('T', 'resumo: r\nestilo: din\n---\nx', { dirCache: dir, executa });
    expect(r.html).toBeNull();
    expect(r.erros.join()).toContain('estilo "din" desconhecido');
  });

  it('sem resumo avisa e usa um genérico', () => {
    const { html, erros } = tagCircuito('T', '---\nd += elm.Resistor()', {
      dirCache: dir,
      executa: executorFixo(),
    });
    expect(erros.join()).toContain('falta `resumo:`');
    expect(html).toContain('resumo="Esquema elétrico: T."');
  });

  it('erros: sem código, sem ---, falha do Docker', () => {
    const executa = executorFixo();
    expect(tagCircuito('T', 'resumo: r\n---\n  \n', { dirCache: dir, executa }).html).toBeNull();
    expect(tagCircuito('T', 'resumo: r', { dirCache: dir, executa }).html).toBeNull();
    const falha = vi.fn(() => ({
      svg: null,
      erro: 'imagem ausente; rode `npm run esquema:imagem`',
    }));
    const r = tagCircuito('T', corpo, { dirCache: dir, executa: falha });
    expect(r.html).toBeNull();
    expect(r.erros.join()).toContain('npm run esquema:imagem');
  });

  it('escapa aspas e sinais no título e no resumo', () => {
    const { html } = tagCircuito('A "b" <c>', 'resumo: x & "y"\n---\nd += elm.Resistor()', {
      dirCache: dir,
      executa: executorFixo(),
    });
    expect(html).toContain('titulo="A &quot;b&quot; &lt;c&gt;" resumo="x &amp; &quot;y&quot;"');
  });
});

describe('tagComponente', () => {
  const ficha = [
    'simbolo: Resistor',
    'foto: /assets/x/r.jpg | Resistor de carbono | 1200 x 800 | Fulano | CC BY-SA 4.0 | https://commons.wikimedia.org/x',
    'pinos: Terminal 1: sem polaridade ; Terminal 2: sem polaridade',
    '---',
    'Limita a **corrente**.',
    '',
    'Segundo @parágrafo.',
  ].join('\n');

  it('emite símbolos IEC e ANSI quando diferem, foto com crédito, descrição e pinos', () => {
    const executa = vi.fn((_c: string, estilo: string) => ({
      svg: estilo === 'iec' ? SVG_BRUTO : SVG_OUTRO,
      erro: null,
    }));
    const { html, erros } = tagComponente('Resistor', ficha, renderInline, semDims, {
      dirCache: dir,
      executa,
    });
    expect(erros).toEqual([]);
    expect(html).toMatch(
      /^<app-componente nome="Resistor" foto="\/assets\/x\/r\.jpg" fotoAlt="Resistor de carbono" \[fotoLargura\]="1200" \[fotoAltura\]="800" credito="Fulano" licenca="CC BY-SA 4\.0" fonte="https:\/\/commons\.wikimedia\.org\/x">\n/,
    );
    expect(html).toContain('<svg simbolo-iec viewBox=');
    expect(html).toContain('<svg simbolo-ansi viewBox=');
    expect(html).toContain(
      '<div descricao><p>Limita a <strong>corrente</strong>.</p><p>Segundo &#64;parágrafo.</p></div>',
    );
    expect(html).toContain(
      '<dl pinos><dt>Terminal 1</dt><dd>sem polaridade</dd><dt>Terminal 2</dt><dd>sem polaridade</dd></dl>',
    );
    expect(html).toMatch(/<\/dl>\n<\/app-componente>\n$/);
    expect(executa).toHaveBeenCalledWith('d += elm.Resistor()\n', 'iec');
    expect(executa).toHaveBeenCalledWith('d += elm.Resistor()\n', 'ansi');
  });

  it('só emite o IEC quando o ANSI é idêntico', () => {
    const { html } = tagComponente(
      'Capacitor',
      'simbolo: Capacitor\n---\nTexto.',
      renderInline,
      semDims,
      { dirCache: dir, executa: executorFixo() },
    );
    expect(html).toContain('simbolo-iec');
    expect(html).not.toContain('simbolo-ansi');
  });

  it('foto e pinos são opcionais; ficha sem foto de terceiros não leva crédito', () => {
    const { html } = tagComponente(
      'LED',
      'simbolo: LED\nfoto: /a.jpg | alt | | \n---\nTexto.',
      renderInline,
      () => ({ largura: 30, altura: 20 }),
      { dirCache: dir, executa: executorFixo() },
    );
    expect(html).toMatch(
      /^<app-componente nome="LED" foto="\/a\.jpg" fotoAlt="alt" \[fotoLargura\]="30" \[fotoAltura\]="20">/,
    );
    expect(html).not.toMatch(/credito|<dl/);
  });

  it('erros: sem nome, símbolo ausente ou inválido, foto ilegível, Docker falho', () => {
    const o = { dirCache: dir, executa: executorFixo() };
    expect(tagComponente('', 'simbolo: LED', renderInline, semDims, o).html).toBeNull();
    expect(tagComponente('X', '---\ntexto', renderInline, semDims, o).html).toBeNull();
    expect(
      tagComponente('X', 'simbolo: os.system("x")\n---\nt', renderInline, semDims, o).html,
    ).toBeNull();
    const semFoto = tagComponente(
      'X',
      'simbolo: LED\nfoto: /nao.jpg | alt\n---\nt',
      renderInline,
      semDims,
      o,
    );
    expect(semFoto.html).not.toContain('foto=');
    expect(semFoto.erros.join()).toContain('arquivo não encontrado');
    const falha = vi.fn(() => ({ svg: null, erro: 'sem docker' }));
    expect(
      tagComponente('X', 'simbolo: LED\n---\nt', renderInline, semDims, {
        dirCache: join(dir, 'vazio'),
        executa: falha,
      }).erros.join(),
    ).toContain('sem docker');
  });
});

describe('cache versionado do repositório', () => {
  it('todo SVG do cache usa currentColor depois do pós-processamento e abre como SVG', () => {
    const base = join(import.meta.dirname, '../cache/esquemas');
    for (const f of readdirSync(base).filter((n) => n.endsWith('.svg'))) {
      const out = posprocessaSvg(readFileSync(join(base, f), 'utf8'), 'p-');
      expect(out, f).not.toBeNull();
      expect(out, f).toContain('currentColor');
      expect(out, f).not.toMatch(/black/);
    }
  });
});
