// Lógica pura da prévia do site (scripts/preview*.ts): argumentos, cópia da árvore de trabalho,
// banner "PRÉVIA", caminhos do servidor estático e texto do índice do leitor.
import { posix } from 'node:path';

// ---------- argumentos ----------

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Aceita `nome`, `nome.md`, `proximos-artigos/nome.md` ou com subpastas
 * (`proximos-artigos/curso/NN-nome.md`, também com `\`) e devolve o caminho relativo a
 * `proximos-artigos/`, sem `.md` e com "/" (ex.: `curso/NN-nome`).
 */
export function normalizarRascunho(arg: string): string {
  const partes = arg
    .trim()
    .replace(/\\/g, '/')
    .replace(/\.md$/i, '')
    .split('/')
    .filter((p) => p !== '');
  if (partes[0] === 'proximos-artigos') partes.shift();
  if (partes.length === 0 || !partes.every((p) => SLUG.test(p)))
    throw new Error(
      `Rascunho inválido: "${arg}". Use o nome (ex.: meu-artigo), o caminho com subpastas ou o arquivo .md.`,
    );
  return partes.join('/');
}

/**
 * Resolve o argumento contra os rascunhos existentes (caminhos relativos a `proximos-artigos/`,
 * sem `.md`). Caminho exato vence; nome solto é procurado em todas as subpastas.
 * Erro se não achar ou se houver mais de um.
 */
export function resolverRascunho(arg: string, existentes: string[]): string {
  const rel = normalizarRascunho(arg);
  if (existentes.includes(rel)) return rel;
  const achados = existentes.filter((e) => e.endsWith(`/${rel}`));
  if (achados.length === 1) return achados[0];
  if (achados.length > 1)
    throw new Error(
      `Rascunho ambíguo: "${arg}" bate com ${achados.join(', ')}. Informe o caminho com a subpasta.`,
    );
  throw new Error(`Rascunho não encontrado em proximos-artigos/: ${arg}`);
}

/** Slug que o novo-artigo usa: a linha `**Slug:**` do cabeçalho ou, sem ela, o nome do arquivo. */
export function slugDoRascunho(md: string, rel: string): string {
  const sep = /^---[ \t]*$/m.exec(md);
  const head = sep ? md.slice(0, sep.index) : md;
  const m = /\*\*Slug:\*\*\s*(.+?)\s*$/im.exec(head);
  const slug = (m?.[1] ?? '').replace(/`/g, '').trim();
  return slug || (rel.split('/').pop() ?? rel);
}

export interface OpcoesPreview {
  rascunhos: string[];
  dryRun: boolean;
  /** Valor bruto de `--origem` (pasta `site/` de outra árvore, p.ex. um worktree), se dado. */
  origem?: string;
}

/** Interpreta `[--dry-run] [--origem <site/>] [slug|arquivo ...]`; remove duplicatas mantendo a ordem. */
export function interpretarArgs(argv: string[]): OpcoesPreview {
  let dryRun = false;
  let origem: string | undefined;
  const slugs: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') dryRun = true;
    else if (a === '--origem' || a.startsWith('--origem=')) {
      const v = a === '--origem' ? argv[++i] : a.slice('--origem='.length);
      if (!v || v.startsWith('--'))
        throw new Error('--origem exige a pasta site/ da outra árvore.');
      origem = v;
    } else if (a.startsWith('--')) throw new Error(`Opção desconhecida: ${a}`);
    else slugs.push(normalizarRascunho(a));
  }
  return { rascunhos: [...new Set(slugs)], dryRun, ...(origem ? { origem } : {}) };
}

/**
 * Variáveis do docker compose que trocam as duas montagens somente leitura do construtor
 * (`site/` e o `DOCS/` irmão) por outra árvore. `origemAbs` é o caminho absoluto de `site/`;
 * a barra invertida vira "/" (aceita pelo compose no Windows e no Linux).
 */
export function ambienteOrigem(origemAbs: string): Record<string, string> {
  const site = origemAbs.replace(/\\/g, '/').replace(/\/+$/, '');
  if (site === '' || /[\0\r\n]/.test(site)) throw new Error('Caminho de --origem inválido.');
  return { PREVIEW_SITE: site, PREVIEW_DOCS: `${site}/../DOCS` };
}

/** Rota do artigo no site (a mesma de app.routes.ts). */
export function rotaArtigo(slug: string): string {
  return `/artigos/${slug}`;
}

// ---------- cópia da árvore ----------

const PASTAS_FORA = new Set([
  'node_modules',
  '.angular',
  'dist',
  '.git',
  'tmp',
  'out-tsc',
  'proximos-artigos',
  'docker',
  '.idea',
]);

/**
 * Decide se um caminho de `site/` (relativo, com "/") vai para a cópia de trabalho.
 * Ficam de fora: dependências, caches, saída de build, segredos (.env*), logs e
 * `proximos-artigos/` inteiro (os rascunhos pedidos entram à parte).
 */
export function copiarSite(rel: string): boolean {
  if (rel === '' || rel === '.') return true;
  const partes = rel.split('/');
  if (partes.some((p) => PASTAS_FORA.has(p))) return false;
  const nome = partes[partes.length - 1];
  if (nome === '.env' || (nome.startsWith('.env.') && nome !== '.env.example')) return false;
  if (/\.(log|tmp)$/i.test(nome) || nome === 'err.txt') return false;
  return true;
}

/** De DOCS/ só as pastas de exemplos entram (o resto, como DOCS/pauta, é confidencial e inútil ao build). */
export function copiarDocs(rel: string): boolean {
  if (rel === '' || rel === '.') return true;
  const p = rel.split('/');
  if (p[0] === 'exemplos') return true;
  if (p[0] === 'curso-arm') return p.length === 1 || p[1] === 'exemplos';
  return false;
}

/** Nomes (de um diretório) que um nível de limpeza deve preservar na cópia de trabalho. */
export const PRESERVAR_NA_LIMPEZA = ['node_modules'];

// ---------- banner e noindex ----------

export interface InfoPrevia {
  geradoEm: string; // ISO
  duracaoSegundos: number;
  rascunhos: { slug: string; titulo: string; rota: string }[];
}

const MARCA = 'data-previa-banner';

export function textoBanner(info: InfoPrevia): string {
  const quando = new Date(info.geradoEm).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  });
  const rasc = info.rascunhos.length
    ? ` · rascunhos: ${info.rascunhos.map((r) => r.slug).join(', ')}`
    : '';
  return `PRÉVIA — não publicado · gerada em ${quando}${rasc}`;
}

function escHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Marca uma página HTML como prévia: `noindex` no <head>, "[PRÉVIA]" no <title> e uma faixa fixa
 * no rodapé da janela (sem deslocar o layout). Idempotente.
 */
export function injetarBanner(html: string, info: InfoPrevia): string {
  if (html.includes(MARCA)) return html;
  const faixa =
    `<div ${MARCA} role="status" style="position:fixed;left:0;right:0;bottom:0;z-index:2147483647;` +
    `background:#b00020;color:#fff;font:600 13px/1.3 system-ui,sans-serif;text-align:center;` +
    `padding:5px 8px;pointer-events:none">${escHtml(textoBanner(info))}</div>`;
  let out = html.replace(/<meta\s+name="robots"[^>]*>/gi, '');
  const meta = '<meta name="robots" content="noindex, nofollow">';
  out = /<head[^>]*>/i.test(out) ? out.replace(/<head[^>]*>/i, (m) => `${m}${meta}`) : meta + out;
  out = out.replace(/<title>/i, '<title>[PRÉVIA] ');
  out = /<\/body>/i.test(out) ? out.replace(/<\/body>/i, () => `${faixa}</body>`) : out + faixa;
  return out;
}

// ---------- servidor estático ----------

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.map': 'application/json',
};

export function tipoMime(caminho: string): string {
  return MIME[posix.extname(caminho).toLowerCase()] ?? 'application/octet-stream';
}

/**
 * Arquivos candidatos (relativos à raiz) para uma URL, na ordem em que o GitHub Pages tenta:
 * o próprio arquivo, `<p>.html`, `<p>/index.html`. Devolve null se o caminho for inseguro.
 */
export function candidatos(pathname: string): string[] | null {
  let p: string;
  try {
    p = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (p.includes('\0') || p.includes('\\')) return null;
  const norm = posix.normalize('/' + p);
  if (norm.split('/').includes('..')) return null;
  const rel = norm.replace(/^\/+/, '').replace(/\/+$/, '');
  if (rel === '') return ['index.html'];
  return [rel, `${rel}.html`, `${rel}/index.html`];
}

// ---------- índice do leitor ----------

/** Link para a prévia no índice do leitor: `host` vem do cabeçalho Host da requisição. */
export function htmlLinkPrevia(
  info: InfoPrevia | null,
  host: string | undefined,
  porta = 4500,
): string {
  if (!info) return '';
  const h = (host ?? '').replace(/:\d+$/, '');
  const base = /^[\w.\-]+$/.test(h) ? `http://${h}:${porta}` : '';
  const quando = new Date(info.geradoEm).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  });
  const itens = info.rascunhos
    .map((r) => `<li><a href="${escHtml(base + r.rota)}">${escHtml(r.titulo || r.slug)}</a></li>`)
    .join('');
  return (
    `<p><strong><a href="${escHtml(base || '/')}">Prévia do site (não publicado)</a></strong>` +
    `<br><small>gerada em ${escHtml(quando)} · ${info.duracaoSegundos}s` +
    (info.rascunhos.length
      ? ` · ${info.rascunhos.length} rascunho(s):</small></p><ul>${itens}</ul>`
      : ' · sem rascunhos</small></p>')
  );
}

/** Valida o JSON de prévia (dado externo) e devolve null se a forma não bater. */
export function lerInfo(texto: string): InfoPrevia | null {
  try {
    const o: unknown = JSON.parse(texto);
    if (typeof o !== 'object' || o === null) return null;
    const r = o as Record<string, unknown>;
    if (
      typeof r.geradoEm !== 'string' ||
      typeof r.duracaoSegundos !== 'number' ||
      !Array.isArray(r.rascunhos)
    )
      return null;
    const rascunhos = r.rascunhos.flatMap((x): InfoPrevia['rascunhos'] => {
      if (typeof x !== 'object' || x === null) return [];
      const d = x as Record<string, unknown>;
      return typeof d.slug === 'string' &&
        typeof d.titulo === 'string' &&
        typeof d.rota === 'string'
        ? [{ slug: d.slug, titulo: d.titulo, rota: d.rota }]
        : [];
    });
    return { geradoEm: r.geradoEm, duracaoSegundos: r.duracaoSegundos, rascunhos };
  } catch {
    return null;
  }
}
