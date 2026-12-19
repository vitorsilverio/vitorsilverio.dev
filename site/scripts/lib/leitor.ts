// Lógica pura do leitor de rascunhos (scripts/leitor.ts): escolha da interface de rede,
// segurança de caminhos, listagem e renderização de Markdown.
import { readdirSync, statSync, realpathSync } from 'node:fs';
import { resolve, sep, posix, relative } from 'node:path';
import { marked, Renderer } from 'marked';

// ---------- rede ----------

export interface IfaceInfo {
  address: string;
  family: string | number;
  internal: boolean;
}
export type Interfaces = Record<string, IfaceInfo[] | undefined>;

/** true se o texto é um IPv4 em 100.64.0.0/10 (faixa CGNAT usada pelo Tailscale). */
export function ehIpTailscale(ip: string): boolean {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip.trim());
  if (!m) return false;
  const p = m.slice(1).map(Number);
  if (p.some((x) => x > 255)) return false;
  return p[0] === 100 && p[1] >= 64 && p[1] <= 127;
}

/**
 * Escolhe o IP em que o servidor pode escutar fora de container: a saída de `tailscale ip -4`
 * (se válida) ou o primeiro IPv4 externo em 100.64/10 das interfaces. Nunca devolve LAN.
 */
export function escolherIpTailscale(saidaCli: string | null, interfaces: Interfaces): string | null {
  for (const linha of (saidaCli ?? '').split(/\r?\n/)) {
    if (ehIpTailscale(linha)) return linha.trim();
  }
  for (const lista of Object.values(interfaces)) {
    for (const i of lista ?? []) {
      const v4 = i.family === 'IPv4' || i.family === 4;
      if (v4 && !i.internal && ehIpTailscale(i.address)) return i.address;
    }
  }
  return null;
}

export const MSG_SEM_TAILSCALE = `O leitor só escuta na interface do Tailscale (100.64.0.0/10), para que nada fique exposto na rede de casa.
Não encontrei o Tailscale neste PC. Instale em https://tailscale.com/download, entre na sua conta
(o app no PC e no celular, na mesma conta) e rode de novo.
Para só testar neste PC, use:  npm run leitor -- --local   (escuta apenas em 127.0.0.1)
Ou rode no Docker com nó próprio do Tailscale:  npm run leitor:docker`;

export interface OpcoesBind {
  local: boolean;
  emContainer: boolean;
  ipTailscale: string | null;
}
/** Decide o endereço de escuta. Lança se não houver um endereço seguro. */
export function escolherBind(o: OpcoesBind): string {
  if (o.emContainer) return '0.0.0.0'; // netns do container: só o Tailscale alcança
  if (o.local) return '127.0.0.1';
  if (!o.ipTailscale) throw new Error(MSG_SEM_TAILSCALE);
  return o.ipTailscale;
}

// ---------- caminhos ----------

export interface Raiz {
  nome: string;
  dir: string;
}

/** Resolve `rel` dentro de `raiz`; devolve o caminho absoluto de um .md existente ou null. */
export function caminhoSeguro(raiz: string, rel: string): string | null {
  if (rel.includes('\0') || !rel.toLowerCase().endsWith('.md')) return null;
  const base = resolve(raiz);
  const alvo = resolve(base, rel);
  if (!alvo.startsWith(base + sep)) return null;
  try {
    const real = realpathSync(alvo);
    const baseReal = realpathSync(base);
    if (!real.startsWith(baseReal + sep) || !statSync(real).isFile()) return null;
    return real;
  } catch {
    return null;
  }
}

export interface Entrada {
  raiz: string;
  pasta: string; // relativa à raiz, "" para a própria raiz
  rel: string; // caminho relativo à raiz, com "/"
  nome: string;
  mtime: number;
}

/** Lista os .md das raízes, ordenados por raiz/pasta e mtime decrescente. */
export function listar(raizes: Raiz[]): Entrada[] {
  const saida: Entrada[] = [];
  const ler = (r: Raiz, dir: string) => {
    let itens;
    try {
      itens = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const it of itens) {
      if (it.name === 'node_modules' || it.name.startsWith('.')) continue;
      const p = resolve(dir, it.name);
      if (it.isDirectory()) ler(r, p);
      else if (it.isFile() && it.name.toLowerCase().endsWith('.md')) {
        const rel = relative(r.dir, p).split(sep).join('/');
        const i = rel.lastIndexOf('/');
        saida.push({ raiz: r.nome, pasta: i < 0 ? '' : rel.slice(0, i), rel, nome: it.name, mtime: statSync(p).mtimeMs });
      }
    }
  };
  for (const r of raizes) ler(r, resolve(r.dir));
  return saida.sort(
    (a, b) => a.raiz.localeCompare(b.raiz) || a.pasta.localeCompare(b.pasta) || b.mtime - a.mtime,
  );
}

// ---------- HTML ----------

export function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const FENCES_CUSTOM = new Set([
  'nota', 'formula', 'grafico', 'circuito', 'componente', 'linha-do-tempo', 'bitfield', 'objdump',
]);

const CSS = `
:root{color-scheme:light dark;--bg:#fafaf7;--fg:#1d1d1b;--mut:#66665f;--lk:#0b5cad;--bd:#d9d9d0;--cd:#efefe8}
@media(prefers-color-scheme:dark){:root{--bg:#14161a;--fg:#e6e6e1;--mut:#9a9a92;--lk:#7db4f0;--bd:#33363d;--cd:#1e2128}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--fg);font:18px/1.65 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:70ch;margin:0 auto;padding:1rem 1rem 4rem}
a{color:var(--lk)} h1,h2,h3,h4{line-height:1.25;margin:1.6em 0 .5em} h1{font-size:1.7rem;margin-top:.6em}
code,pre{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:.85em}
code{background:var(--cd);padding:.1em .3em;border-radius:4px;overflow-wrap:anywhere}
pre{background:var(--cd);border:1px solid var(--bd);border-radius:6px;padding:.8rem;overflow-x:auto;white-space:pre-wrap;overflow-wrap:anywhere}
pre code{background:none;padding:0}
.tab{overflow-x:auto;margin:1em 0}table{border-collapse:collapse;min-width:100%}
th,td{border:1px solid var(--bd);padding:.4em .6em;text-align:left;vertical-align:top}th{background:var(--cd)}
blockquote{margin:1em 0;padding:.1em 1em;border-left:4px solid var(--bd);color:var(--mut)}
img{max-width:100%}
.raw{border:1px dashed var(--lk);border-radius:6px;margin:1em 0}
.raw>b{display:block;padding:.2em .6em;font:600 .75rem system-ui;text-transform:uppercase;letter-spacing:.05em;color:var(--lk)}
.raw pre{margin:0;border:0;border-top:1px dashed var(--bd);border-radius:0 0 6px 6px}
nav{font-size:.9rem;color:var(--mut)} .idx h2{font-size:1rem;color:var(--mut);margin:1.6em 0 .3em}
.idx ul{list-style:none;padding:0;margin:0}.idx li{padding:.55em 0;border-bottom:1px solid var(--bd)}
.idx small{display:block;color:var(--mut)}
`;

export function pagina(titulo: string, corpo: string): string {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>${esc(titulo)}</title><style>${CSS}</style></head><body><main>${corpo}</main></body></html>`;
}

/** Converte Markdown em HTML; fences customizadas viram blocos rotulados com o texto cru. */
export function renderizarMarkdown(md: string, raiz: string, relDir: string): string {
  const r = new Renderer();
  r.code = ({ text, lang }) => {
    const tipo = (lang ?? '').trim().split(/\s+/)[0].toLowerCase();
    const legenda = (lang ?? '').trim().slice(tipo.length).trim();
    if (FENCES_CUSTOM.has(tipo)) {
      return `<div class="raw"><b>${esc(tipo)}${legenda ? ` · ${esc(legenda)}` : ''}</b><pre><code>${esc(text)}</code></pre></div>\n`;
    }
    return `<pre><code${tipo ? ` class="language-${esc(tipo)}"` : ''}>${esc(text)}</code></pre>\n`;
  };
  r.html = ({ text }) => esc(text);
  r.table = function (token) {
    const html = Renderer.prototype.table.call(this, token);
    return `<div class="tab">${html}</div>`;
  };
  r.link = function (token) {
    const href = token.href;
    let alvo = href;
    if (!/^[a-z][a-z0-9+.-]*:|^[#/]/i.test(href) && /\.md(#.*)?$/i.test(href)) {
      const [arq, ancora] = href.split('#');
      const junto = posix.normalize(posix.join(relDir, decodeURI(arq)));
      alvo = `/ver/${encodeURIComponent(raiz)}/${junto.split('/').map(encodeURIComponent).join('/')}${ancora ? `#${ancora}` : ''}`;
    }
    const txt = this.parser.parseInline(token.tokens);
    return `<a href="${esc(alvo)}">${txt}</a>`;
  };
  return marked.parse(md, { gfm: true, async: false, renderer: r });
}

export function htmlIndice(entradas: Entrada[], agora = Date.now(), previa = ''): string {
  const fmt = (t: number) => new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  let corpo = '<div class="idx"><h1>Rascunhos</h1>' + previa;
  let grupo = '';
  for (const e of entradas) {
    const g = `${e.raiz}/${e.pasta}`.replace(/\/$/, '');
    if (g !== grupo) {
      if (grupo) corpo += '</ul>';
      corpo += `<h2>${esc(g)}</h2><ul>`;
      grupo = g;
    }
    const href = `/ver/${encodeURIComponent(e.raiz)}/${e.rel.split('/').map(encodeURIComponent).join('/')}`;
    corpo += `<li><a href="${href}">${esc(e.nome)}</a><small>${fmt(e.mtime)}</small></li>`;
  }
  if (grupo) corpo += '</ul>';
  if (!entradas.length) corpo += '<p>Nenhum arquivo .md encontrado.</p>';
  corpo += `<p><small>${entradas.length} arquivos · atualizado ${fmt(agora)}</small></p></div>`;
  return pagina('Rascunhos', corpo);
}

export function htmlDocumento(md: string, raiz: string, rel: string): string {
  const i = rel.lastIndexOf('/');
  const corpo = renderizarMarkdown(md, raiz, i < 0 ? '' : rel.slice(0, i));
  return pagina(rel, `<nav><a href="/">&larr; índice</a> · ${esc(raiz)}/${esc(rel)}</nav>${corpo}`);
}

export type PassoDocker = { titulo: string; args: string[] };

const COMPOSE = ['compose', '-f', 'docker/leitor/docker-compose.yml'];
const LOGIN_AVULSO =
  'tailscaled --tun=userspace-networking --statedir=/var/lib/tailscale >/tmp/d.log 2>&1 & sleep 3; ' +
  'tailscale up --hostname=vitorsilverio-leitor --accept-dns=false --timeout=0 && tailscale ip -4';

/** Comandos do `docker` para subir o leitor (e, com login, fazer o login do nó antes). */
export const passosDocker = {
  ip: [...COMPOSE, 'exec', '-T', 'tailscale', 'tailscale', 'ip', '-4'],
  sequencia(login: boolean): PassoDocker[] {
    const subir: PassoDocker[] = [
      { titulo: 'Subindo o tailscale', args: [...COMPOSE, 'up', '-d', '--no-deps', 'tailscale'] },
      // O leitor usa a rede do tailscale: depois de ele subir/reiniciar, o leitor tem de ser recriado.
      { titulo: 'Recriando o leitor na rede atual do tailscale', args: [...COMPOSE, 'up', '-d', '--build', '--force-recreate', '--no-deps', 'leitor'] },
    ];
    if (!login) return subir;
    return [
      { titulo: 'Parando a pilha (a URL de login só vale com um processo único)', args: [...COMPOSE, 'stop'] },
      {
        titulo: 'Login: abra a URL abaixo no navegador; este comando espera sem limite de tempo',
        args: [...COMPOSE, 'run', '--rm', '--no-deps', '--entrypoint', 'sh', 'tailscale', '-c', LOGIN_AVULSO],
      },
      ...subir,
    ];
  },
};
