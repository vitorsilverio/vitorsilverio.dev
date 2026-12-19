// Leitor privado de rascunhos: serve, somente leitura, os .md de site/proximos-artigos/ (inclui
// roteiros/) e de DOCS/ para ler no celular. Essas pastas são confidenciais: nada é copiado para
// public/, dist/ ou qualquer lugar versionado.
//
// USO (em site/)
//   npm run leitor                  escuta SÓ no IP do Tailscale (100.64.0.0/10); porta 4400
//   npm run leitor -- --porta 4500
//   npm run leitor -- --local       escuta só em 127.0.0.1 (teste neste PC)
//   npm run leitor:docker           sobe no Docker com nó próprio do Tailscale (docker/leitor/)
//   npm run leitor:url              mostra a URL e o QR do contêiner em execução
//
// REDE (privacidade é o objetivo)
//   Fora de contêiner o IP vem de `tailscale ip -4` ou da varredura das interfaces (100.64/10).
//   Sem Tailscale o programa recusa subir (nunca usa 0.0.0.0 nem o IP da LAN).
//   Só em contêiner (LEITOR_EM_CONTAINER=1) escuta 0.0.0.0, porque a rede do contêiner
//   só é alcançável pelo Tailscale (veja docker/leitor/docker-compose.yml, sem `ports:`).
//   Na primeira vez o Windows pode perguntar se o Node pode usar a rede: permita somente em
//   redes PRIVADAS. O script não mexe no firewall nem na configuração do Tailscale.
//
// VARIÁVEIS: LEITOR_EM_CONTAINER=1, LEITOR_PORTA, LEITOR_PROXIMOS e LEITOR_DOCS (pastas raiz).
//
// Somente GET/HEAD, caminhos validados, Cache-Control: no-store, X-Robots-Tag: noindex.
import { createServer } from 'node:http';
import type { Server } from 'node:http';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import {
  caminhoSeguro, escolherBind, escolherIpTailscale, htmlDocumento, htmlIndice, listar, pagina,
} from './lib/leitor.ts';
import type { Raiz } from './lib/leitor.ts';
import { qrParaTerminal } from './lib/qr.ts';
import { htmlLinkPrevia, lerInfo } from './lib/preview.ts';

/** Prévia do site (npm run preview:docker), se estiver no ar na mesma rede (porta 4500). */
async function previa(host: string | undefined): Promise<string> {
  try {
    const r = await fetch('http://127.0.0.1:4500/preview.json', { signal: AbortSignal.timeout(800) });
    return r.ok ? htmlLinkPrevia(lerInfo(await r.text()), host) : '';
  } catch {
    return '';
  }
}

const CABECALHOS = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:",
};

export function criarServidor(raizes: Raiz[]): Server {
  const responder = (res: import('node:http').ServerResponse, status: number, html: string, head: boolean) => {
    res.writeHead(status, { ...CABECALHOS, 'Content-Type': 'text/html; charset=utf-8' });
    res.end(head ? undefined : html);
  };
  return createServer(async (req, res) => {
    const head = req.method === 'HEAD';
    if (req.method !== 'GET' && !head) {
      res.writeHead(405, { ...CABECALHOS, Allow: 'GET, HEAD' });
      res.end();
      return;
    }
    const url = new URL(req.url ?? '/', 'http://x');
    const naoAchou = () => responder(res, 404, pagina('Não encontrado', '<h1>Não encontrado</h1><p><a href="/">índice</a></p>'), head);
    if (url.pathname === '/') return responder(res, 200, htmlIndice(listar(raizes), Date.now(), await previa(req.headers.host)), head);
    const m = /^\/ver\/([^/]+)\/(.+)$/.exec(url.pathname);
    if (!m) return naoAchou();
    try {
      const raiz = raizes.find((r) => r.nome === decodeURIComponent(m[1]));
      const rel = decodeURIComponent(m[2]);
      const arq = raiz && caminhoSeguro(raiz.dir, rel);
      if (!raiz || !arq) return naoAchou();
      responder(res, 200, htmlDocumento(readFileSync(arq, 'utf8'), raiz.nome, rel), head);
    } catch {
      naoAchou();
    }
  });
}

function ipDoCli(): string | null {
  const candidatos = ['tailscale', 'C:\\Program Files\\Tailscale\\tailscale.exe'];
  for (const c of candidatos) {
    try {
      return execFileSync(c, ['ip', '-4'], { encoding: 'utf8', timeout: 5000, stdio: ['ignore', 'pipe', 'ignore'] });
    } catch {
      /* tenta o próximo */
    }
  }
  return null;
}

function main(): void {
  const { values } = parseArgs({
    options: { local: { type: 'boolean', default: false }, porta: { type: 'string' } },
  });
  const porta = Number(values.porta ?? process.env.LEITOR_PORTA ?? 4400);
  if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
    console.error(`Porta inválida: ${values.porta}`);
    process.exitCode = 1;
    return;
  }
  const emContainer = process.env.LEITOR_EM_CONTAINER === '1';
  const site = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const raizes: Raiz[] = [
    { nome: 'proximos-artigos', dir: process.env.LEITOR_PROXIMOS ?? resolve(site, 'proximos-artigos') },
    { nome: 'DOCS', dir: process.env.LEITOR_DOCS ?? resolve(site, '..', 'DOCS') },
  ].filter((r) => existsSync(r.dir));
  if (!raizes.length) {
    console.error('Nenhuma pasta de rascunhos encontrada (proximos-artigos/ ou DOCS/).');
    process.exitCode = 1;
    return;
  }

  let host: string;
  try {
    const ip = values.local || emContainer ? null : escolherIpTailscale(ipDoCli(), networkInterfaces());
    host = escolherBind({ local: !!values.local, emContainer, ipTailscale: ip });
  } catch (e) {
    console.error((e as Error).message);
    process.exitCode = 1;
    return;
  }

  const servidor = criarServidor(raizes);
  servidor.on('error', (e: NodeJS.ErrnoException) => {
    console.error(e.code === 'EADDRINUSE' ? `Porta ${porta} já em uso. Use --porta.` : `Falha ao subir: ${e.message}`);
    process.exitCode = 1;
  });
  servidor.listen(porta, host, () => {
    const url = `http://${host === '0.0.0.0' ? '<IP do Tailscale do contêiner>' : host}:${porta}/`;
    console.log(`Leitor de rascunhos em ${url}`);
    console.log(`Pastas: ${raizes.map((r) => `${r.nome} (${r.dir})`).join(', ')}`);
    if (host !== '0.0.0.0') console.log(`\n${qrParaTerminal(url)}\n`);
    else console.log('Em contêiner: veja a URL e o QR com `npm run leitor:url`.');
    if (!emContainer && !values.local) {
      console.log('O Windows pode pedir permissão para o Node usar a rede na primeira vez: permita só em redes PRIVADAS.');
    }
    console.log('Ctrl+C para parar.');
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
