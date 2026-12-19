import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import {
  caminhoSeguro, ehIpTailscale, escolherBind, escolherIpTailscale, listar, passosDocker, renderizarMarkdown, MSG_SEM_TAILSCALE,
} from './lib/leitor.ts';
import { criarServidor } from './leitor.ts';
import { gerarQr } from './lib/qr.ts';

const lan = { Ethernet: [{ address: '192.168.0.10', family: 'IPv4', internal: false }] };
const ts = { Tailscale: [{ address: '100.101.102.103', family: 'IPv4', internal: false }], ...lan };

describe('interface de rede', () => {
  it('reconhece 100.64.0.0/10', () => {
    expect(ehIpTailscale('100.64.0.1')).toBe(true);
    expect(ehIpTailscale('100.127.255.254')).toBe(true);
    expect(ehIpTailscale('100.128.0.1')).toBe(false);
    expect(ehIpTailscale('100.63.0.1')).toBe(false);
    expect(ehIpTailscale('192.168.0.10')).toBe(false);
  });
  it('usa a saída do CLI quando válida', () => {
    expect(escolherIpTailscale('100.90.1.2\n', lan)).toBe('100.90.1.2');
  });
  it('varre as interfaces sem CLI', () => {
    expect(escolherIpTailscale(null, ts)).toBe('100.101.102.103');
  });
  it('só LAN: recusa', () => {
    expect(escolherIpTailscale(null, lan)).toBeNull();
    expect(() => escolherBind({ local: false, emContainer: false, ipTailscale: null })).toThrow(MSG_SEM_TAILSCALE);
  });
  it('bind: tailscale, local e contêiner', () => {
    expect(escolherBind({ local: false, emContainer: false, ipTailscale: '100.1.1.1' })).toBe('100.1.1.1');
    expect(escolherBind({ local: true, emContainer: false, ipTailscale: '100.1.1.1' })).toBe('127.0.0.1');
    expect(escolherBind({ local: false, emContainer: true, ipTailscale: null })).toBe('0.0.0.0');
  });
});

describe('caminhos e servidor', () => {
  let tmp = '';
  let servidor: Server;
  let base = '';
  beforeAll(async () => {
    tmp = mkdtempSync(join(tmpdir(), 'leitor-'));
    mkdirSync(join(tmp, 'raiz', 'roteiros'), { recursive: true });
    writeFileSync(join(tmp, 'raiz', 'a.md'), '# A\n\n[b](roteiros/b.md)');
    writeFileSync(join(tmp, 'raiz', 'roteiros', 'b.md'), '# B');
    writeFileSync(join(tmp, 'segredo.md'), 'SEGREDO');
    writeFileSync(join(tmp, 'raiz', 'x.txt'), 'x');
    try { symlinkSync(join(tmp, 'segredo.md'), join(tmp, 'raiz', 'link.md')); } catch { /* sem permissão */ }
    servidor = criarServidor([{ nome: 'raiz', dir: join(tmp, 'raiz') }]);
    await new Promise<void>((ok) => servidor.listen(0, '127.0.0.1', ok));
    base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  });
  afterAll(() => {
    servidor.close();
    rmSync(tmp, { recursive: true, force: true });
  });

  it('aceita .md dentro da raiz e recusa o resto', () => {
    const raiz = join(tmp, 'raiz');
    expect(caminhoSeguro(raiz, 'a.md')).not.toBeNull();
    expect(caminhoSeguro(raiz, 'roteiros/b.md')).not.toBeNull();
    expect(caminhoSeguro(raiz, '../segredo.md')).toBeNull();
    expect(caminhoSeguro(raiz, '..\\segredo.md')).toBeNull();
    expect(caminhoSeguro(raiz, 'x.txt')).toBeNull();
    expect(caminhoSeguro(raiz, 'a.md\0.md')).toBeNull();
    expect(caminhoSeguro(raiz, 'link.md')).toBeNull();
  });
  it('lista com pasta e mtime', () => {
    const l = listar([{ nome: 'raiz', dir: join(tmp, 'raiz') }]);
    expect(l.map((e) => e.rel)).toContain('roteiros/b.md');
  });
  it('serve índice e página com cabeçalhos de privacidade', async () => {
    const i = await fetch(`${base}/`);
    expect(i.headers.get('cache-control')).toBe('no-store');
    expect(i.headers.get('x-robots-tag')).toContain('noindex');
    expect(await i.text()).toContain('roteiros/b.md');
    const p = await fetch(`${base}/ver/raiz/a.md`);
    expect(p.status).toBe(200);
    expect(await p.text()).toContain('/ver/raiz/roteiros/b.md');
  });
  it('bloqueia traversal, método e raiz desconhecida', async () => {
    expect((await fetch(`${base}/ver/raiz/..%2Fsegredo.md`)).status).toBe(404);
    expect((await fetch(`${base}/ver/raiz/%2e%2e/segredo.md`)).status).toBe(404);
    expect((await fetch(`${base}/ver/outra/a.md`)).status).toBe(404);
    expect((await fetch(`${base}/ver/raiz/a.md`, { method: 'POST' })).status).toBe(405);
  });
});

describe('markdown', () => {
  it('rotula fences customizadas, rola tabelas e escapa HTML', () => {
    const md = '# T\n\n```nota Aviso\n**x** <b>\n```\n\n```ts\nlet a = 1;\n```\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n<script>alert(1)</script>\n';
    const html = renderizarMarkdown(md, 'raiz', '');
    expect(html).toContain('<h1');
    expect(html).toContain('<div class="raw"><b>nota · Aviso</b>');
    expect(html).toContain('**x** &lt;b&gt;');
    expect(html).toContain('class="language-ts"');
    expect(html).toContain('<div class="tab"><table>');
    expect(html).not.toContain('<script>');
  });
});

describe('qr', () => {
  it('gera matriz com o tamanho da versão 2 para uma URL curta', () => {
    expect(gerarQr('http://100.101.102.103:4400/').length).toBe(25);
  });
  it('recusa texto longo demais', () => {
    expect(() => gerarQr('x'.repeat(200))).toThrow();
  });
});

describe('passosDocker', () => {
  it('sempre recria o leitor depois de subir o tailscale', () => {
    const t = passosDocker.sequencia(false).map((p) => p.args.join(' '));
    expect(t).toHaveLength(2);
    expect(t[0]).toContain('up -d --no-deps tailscale');
    expect(t[1]).toContain('--force-recreate --no-deps leitor');
  });
  it('login para a pilha, roda o login avulso sem timeout e depois sobe', () => {
    const t = passosDocker.sequencia(true).map((p) => p.args.join(' '));
    expect(t[0]).toMatch(/ stop$/);
    expect(t[1]).toContain('--timeout=0');
    expect(t[1]).not.toContain('TS_AUTHKEY');
    expect(t).toHaveLength(4);
  });
});
