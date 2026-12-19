import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { parseCorpo, secoesQuestao, tagQuestao } from './questao.mjs';

const ident = (s: string) => s;

const multipla = `tipo: multipla
resposta: E
autoria: propria
---
Qual NÃO é fundamento?

A) soberania
B) cidadania
C) pluralismo
E) x
---
Comentário um.

Comentário dois.`;

const ok = `tipo: multipla
resposta: B
---
Enunciado.

A) um
B) dois
---
Porque sim.`;

describe('secoesQuestao / parseCorpo', () => {
  it('separa as seções por linhas ---', () => {
    expect(secoesQuestao('a: 1\n---\ncorpo\n---\ncom')).toEqual(['a: 1', 'corpo', 'com']);
  });

  it('separa enunciado e alternativas, com continuação de linha', () => {
    const r = parseCorpo('Enun\n\nA) um\nB) dois\n   continua\nC) três');
    expect(r.enunciado).toBe('Enun');
    expect(r.alternativas).toEqual([
      { letra: 'A', texto: 'um' },
      { letra: 'B', texto: 'dois continua' },
      { letra: 'C', texto: 'três' },
    ]);
  });

  it('não confunde "B) …" no enunciado com alternativa antes do "A)"', () => {
    expect(parseCorpo('B) solto\nA) x').alternativas).toHaveLength(1);
  });
});

describe('tagQuestao', () => {
  it('gera <app-questao> com alternativas em <ol> e comentário', () => {
    const { html, erros } = tagQuestao('Item 1 · múltipla escolha', ok, ident);
    expect(erros).toEqual([]);
    expect(html).toContain(
      '<app-questao rotulo="Item 1 · múltipla escolha" tipo="multipla" resposta="B">',
    );
    expect(html).toContain('<ol class="q-alternativas">');
    expect(html!.match(/<li>/g)).toHaveLength(2);
    expect(html).toContain('<div class="q-comentario">');
    expect(html).not.toContain('autoria');
  });

  it('certo-errado não gera lista; normaliza a resposta; autoria própria', () => {
    const { html } = tagQuestao(
      'Item 2',
      'tipo: certo-errado\nresposta: Errado\nautoria: propria\n---\nAfirmação.\n---\nPor quê.',
      ident,
    );
    expect(html).toContain('resposta="errado"');
    expect(html).toContain('autoria="propria"');
    expect(html).not.toContain('<ol');
  });

  it('fonte (questão real) vira atributo; aspas do rótulo são escapadas', () => {
    const { html } = tagQuestao(
      'Cebraspe "2024"',
      'tipo: certo-errado\nresposta: certo\nfonte: https://exemplo.dev/q?a=1&b=2\n---\nX.',
      ident,
    );
    expect(html).toContain('rotulo="Cebraspe &quot;2024&quot;"');
    expect(html).toContain('fonte="https://exemplo.dev/q?a=1&amp;b=2"');
  });

  it('comentário é opcional', () => {
    const { html } = tagQuestao('x', 'tipo: certo-errado\nresposta: certo\n---\nX.', ident);
    expect(html).not.toBeNull();
    expect(html).not.toContain('q-comentario');
  });

  it('escapa @ no texto (Angular) e usa o renderizador inline', () => {
    const { html } = tagQuestao(
      'x',
      'tipo: certo-errado\nresposta: certo\n---\nVeja @if e **b**.',
      (s: string) => s.replace(/\*\*(.+?)\*\*/, '<strong>$1</strong>'),
    );
    expect(html).toContain('&#64;if');
    expect(html).toContain('<strong>b</strong>');
  });

  it('múltipla: vários parágrafos no enunciado viram <p> cada um', () => {
    const { html } = tagQuestao(
      'x',
      multipla.replace('E) x', 'D) x').replace('resposta: E', 'resposta: D'),
      ident,
    );
    expect(html!.match(/<p>/g)!.length).toBeGreaterThanOrEqual(3);
  });

  describe('avisos (ignora a questão)', () => {
    const casos: [string, string, RegExp][] = [
      ['sem resposta', 'tipo: multipla\n---\nE.\n\nA) a\nB) b', /falta "resposta:"/],
      ['sem tipo', 'resposta: A\n---\nE.\n\nA) a\nB) b', /tipo deve ser/],
      ['resposta fora', 'tipo: multipla\nresposta: D\n---\nE.\n\nA) a\nB) b', /não está entre/],
      ['uma alternativa', 'tipo: multipla\nresposta: A\n---\nE.\n\nA) a', /pelo menos 2/],
      ['letra pulada', 'tipo: multipla\nresposta: A\n---\nE.\n\nA) a\nC) c', /fora de ordem/],
      [
        'mais de 5',
        'tipo: multipla\nresposta: A\n---\nE.\n\nA) a\nB) b\nC) c\nD) d\nE) e\nF) f',
        /no máximo 5/,
      ],
      ['ce com resposta letra', 'tipo: certo-errado\nresposta: A\n---\nE.', /"certo" ou "errado"/],
      [
        'ce com alternativas',
        'tipo: certo-errado\nresposta: certo\n---\nE.\n\nA) a\nB) b',
        /não tem alternativas/,
      ],
      [
        'fonte inválida',
        'tipo: certo-errado\nresposta: certo\nfonte: javascript:x\n---\nE.',
        /link http/,
      ],
      [
        'autoria inválida',
        'tipo: certo-errado\nresposta: certo\nautoria: x\n---\nE.',
        /autoria só aceita/,
      ],
      ['sem separador', 'tipo: certo-errado\nresposta: certo', /faltam as seções/],
      ['enunciado vazio', 'tipo: certo-errado\nresposta: certo\n---\n', /enunciado vazio/],
      ['meta inválida', 'lixo\n---\nE.', /metadados inválida/],
    ];
    it.each(casos)('%s', (_n, texto, re) => {
      const { html, erros } = tagQuestao('Q', texto, ident);
      expect(erros.join()).toMatch(re);
      expect(html).toBeNull();
    });
  });
});

describe('gerador (new-article.mjs --dry-run)', () => {
  const site = resolve(import.meta.dirname, '..', '..');
  function gerar(corpo: string) {
    const dir = mkdtempSync(join(tmpdir(), 'qz-'));
    try {
      const md = join(dir, 'teste-qz.md');
      writeFileSync(
        md,
        `# Teste\n\n**Slug:** \`teste-qz\`\n**Tags:** \`ARM\`\n**Reading time:** 5 min\n**Excerpt:** Resumo.\n\n---\n\n${corpo}\n`,
      );
      const r = spawnSync(
        process.execPath,
        ['scripts/new-article.mjs', '--from', md, '--dry-run', '--print'],
        { cwd: site, encoding: 'utf8' },
      );
      expect(r.status).toBe(0);
      return r.stdout + r.stderr;
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }

  it('converte, escapa, importa Questao e avisa da questão ruim', () => {
    const out = gerar(
      [
        '```questao Item 1',
        'tipo: multipla',
        'resposta: B',
        '---',
        'Veja `${x}` e {a} e @if.',
        '',
        'A) um',
        'B) dois',
        '---',
        'Ok.',
        '```',
        '',
        '```questao Ruim',
        'tipo: multipla',
        '---',
        'Sem resposta.',
        '```',
      ].join('\n'),
    );
    expect(out).toContain("import { Questao } from '../../../shared/questao/questao';");
    expect(out.match(/<app-questao /g)).toHaveLength(1);
    expect(out).toContain('&#64;if');
    expect(out).toContain('&#123;a&#125;');
    expect(out).toContain('falta "resposta:"');
  });
});
