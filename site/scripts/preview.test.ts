import { describe, expect, it } from 'vitest';
import {
  ambienteOrigem,
  candidatos,
  copiarDocs,
  copiarSite,
  htmlLinkPrevia,
  injetarBanner,
  interpretarArgs,
  lerInfo,
  normalizarRascunho,
  resolverRascunho,
  slugDoRascunho,
  tipoMime,
} from './lib/preview.ts';
import type { InfoPrevia } from './lib/preview.ts';

const info: InfoPrevia = {
  geradoEm: '2026-12-19T12:00:00Z',
  duracaoSegundos: 42,
  rascunhos: [{ slug: 'meu-artigo', titulo: 'Meu <artigo>', rota: '/artigos/meu-artigo' }],
};

describe('argumentos', () => {
  it('normaliza slug, arquivo e caminho', () => {
    expect(normalizarRascunho('meu-artigo')).toBe('meu-artigo');
    expect(normalizarRascunho('proximos-artigos/meu-artigo.md')).toBe('meu-artigo');
    expect(normalizarRascunho(String.raw`proximos-artigos\meu-artigo.MD`)).toBe('meu-artigo');
  });
  it('recusa slug inválido', () => {
    expect(() => normalizarRascunho('../x y')).toThrow(/inválido/);
    expect(() => normalizarRascunho('')).toThrow();
  });
  it('interpreta opções e remove duplicatas', () => {
    expect(interpretarArgs(['--dry-run', 'a', 'a.md', 'b'])).toEqual({
      dryRun: true,
      rascunhos: ['a', 'b'],
    });
    expect(() => interpretarArgs(['--x'])).toThrow(/desconhecida/);
  });
});

describe('rascunhos em subpastas', () => {
  const existentes = ['legislacao-ti/01-norma', 'curso-b/02-outra', 'curso-b/01-norma', 'solto'];
  it('mantém a subpasta', () => {
    expect(normalizarRascunho('proximos-artigos/legislacao-ti/01-norma.md')).toBe(
      'legislacao-ti/01-norma',
    );
    expect(normalizarRascunho(String.raw`proximos-artigos\legislacao-ti\01-norma.md`)).toBe(
      'legislacao-ti/01-norma',
    );
    expect(() => normalizarRascunho('proximos-artigos/../x')).toThrow(/inválido/);
  });
  it('resolve caminho, nome solto e acusa ambiguidade', () => {
    expect(resolverRascunho('legislacao-ti/01-norma.md', existentes)).toBe(
      'legislacao-ti/01-norma',
    );
    expect(resolverRascunho('02-outra', existentes)).toBe('curso-b/02-outra');
    expect(resolverRascunho('solto', existentes)).toBe('solto');
    expect(() => resolverRascunho('01-norma', existentes)).toThrow(/ambíguo/);
    expect(() => resolverRascunho('nada', existentes)).toThrow(/não encontrado/);
  });
});

describe('slug do rascunho', () => {
  it('usa a linha **Slug:** e cai no nome do arquivo', () => {
    const md = '# T\n\n**Slug:** `o-que-e-norma`\n**Tags:** a\n\n---\n\n**Slug:** `outro`\n';
    expect(slugDoRascunho(md, 'curso/01-o-que-e-norma')).toBe('o-que-e-norma');
    expect(slugDoRascunho('# T\n\n---\ncorpo', 'curso/01-x')).toBe('01-x');
  });
});

describe('--origem', () => {
  it('lê --origem <dir> e --origem=<dir>', () => {
    expect(interpretarArgs(['--origem', '../x/site', 'a'])).toEqual({
      dryRun: false,
      rascunhos: ['a'],
      origem: '../x/site',
    });
    expect(interpretarArgs(['--origem=../x/site']).origem).toBe('../x/site');
  });
  it('exige o valor', () => {
    expect(() => interpretarArgs(['--origem'])).toThrow(/exige/);
    expect(() => interpretarArgs(['--origem', '--dry-run'])).toThrow(/exige/);
  });
  it('monta as variáveis do compose', () => {
    expect(ambienteOrigem(String.raw`C:\u\w\site\ `.trim())).toEqual({
      PREVIEW_SITE: 'C:/u/w/site',
      PREVIEW_DOCS: 'C:/u/w/site/../DOCS',
    });
    expect(() => ambienteOrigem('')).toThrow();
  });
});

describe('cópia da árvore', () => {
  it('exclui dependências, caches, segredos e rascunhos', () => {
    for (const r of [
      'node_modules/x',
      '.angular/cache',
      'dist/site',
      '.git/HEAD',
      '.env',
      '.env.local',
      'proximos-artigos/a.md',
      'docker/leitor/x',
      'err.txt',
      'a/b.log',
    ]) {
      expect(copiarSite(r), r).toBe(false);
    }
    for (const r of [
      '',
      'src/app/app.ts',
      'public/assets/a.png',
      '.env.example',
      'package-lock.json',
    ])
      expect(copiarSite(r), r).toBe(true);
  });
  it('de DOCS só entram os exemplos', () => {
    expect(copiarDocs('exemplos/a/x.sh')).toBe(true);
    expect(copiarDocs('curso-arm/exemplos/y')).toBe(true);
    expect(copiarDocs('curso-arm/MANIFESTO.md')).toBe(false);
    expect(copiarDocs('pauta/HISTORICO-TOP5.md')).toBe(false);
  });
});

describe('banner', () => {
  const html =
    '<!doctype html><html><head><title>X</title><meta name="robots" content="max-image-preview:large"></head><body><p>oi</p></body></html>';
  it('injeta noindex, título e faixa', () => {
    const out = injetarBanner(html, info);
    expect(out).toContain('PRÉVIA — não publicado');
    expect(out).toContain('<title>[PRÉVIA] X</title>');
    expect(out).toContain('meu-artigo');
    expect(out.match(/name="robots"/g)).toHaveLength(1);
    expect(out).toContain('noindex, nofollow');
    expect(out.indexOf('data-previa-banner')).toBeLessThan(out.indexOf('</body>'));
  });
  it('é idempotente', () => {
    const uma = injetarBanner(html, info);
    expect(injetarBanner(uma, info)).toBe(uma);
  });
});

describe('servidor estático', () => {
  it('lista candidatos como o GitHub Pages', () => {
    expect(candidatos('/')).toEqual(['index.html']);
    expect(candidatos('/artigos/x/')).toEqual([
      'artigos/x',
      'artigos/x.html',
      'artigos/x/index.html',
    ]);
  });
  it('rejeita travessia de diretório', () => {
    expect(candidatos('/../etc/passwd')).toEqual([
      'etc/passwd',
      'etc/passwd.html',
      'etc/passwd/index.html',
    ]);
    expect(candidatos('/%2e%2e/%2e%2e/x')).toEqual(['x', 'x.html', 'x/index.html']);
    expect(candidatos('/a%00b')).toBeNull();
    expect(candidatos(String.raw`/a\..\b`)).toBeNull();
    expect(candidatos('/%zz')).toBeNull();
  });
  it('tipos MIME', () => {
    expect(tipoMime('a.html')).toContain('text/html');
    expect(tipoMime('a.xyz')).toBe('application/octet-stream');
  });
});

describe('índice do leitor', () => {
  it('monta o link com o host da requisição e escapa o título', () => {
    const h = htmlLinkPrevia(info, '100.64.212.120:4400');
    expect(h).toContain('href="http://100.64.212.120:4500"');
    expect(h).toContain('http://100.64.212.120:4500/artigos/meu-artigo');
    expect(h).toContain('Meu &lt;artigo&gt;');
    expect(htmlLinkPrevia(null, 'x')).toBe('');
  });
  it('valida o JSON', () => {
    expect(lerInfo(JSON.stringify(info))).toEqual(info);
    expect(lerInfo('{"a":1}')).toBeNull();
    expect(lerInfo('lixo')).toBeNull();
  });
});
