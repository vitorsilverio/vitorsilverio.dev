import { fileURLToPath } from 'node:url';
import { dirname, resolve, basename } from 'node:path';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { marked } from 'marked';
import { highlightCode } from './lib/highlight.mjs';
import { ehObjdump, pareceBitField } from './lib/blocos.mjs';
import { dimensoes, parseFiguras } from './lib/imagem.mjs';
import { tagNota } from './lib/nota.mjs';
import { tagLinhaDoTempo } from './lib/linha-do-tempo.mjs';
import { tagGrafico } from './lib/grafico.mjs';
import { tagCircuito, tagComponente } from './lib/circuito.mjs';
import { tagFormula } from './lib/formula.mjs';
import { tagQuestao } from './lib/questao.mjs';
import { extensaoTraducao, preservarEspacos, usaTraducao } from './lib/traducao.mjs';
import { preservaEspacosInline } from './lib/espacos.mjs';
import { marcarMatriz, marcarTabela } from './lib/tabela-lista.mjs';

const SITE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const POSTS_DIR = resolve(SITE_ROOT, 'src/app/pages/article-detail/posts');
const ARTICLES_TS = resolve(SITE_ROOT, 'src/app/data/articles.ts');
const ROUTES_TS = resolve(SITE_ROOT, 'src/app/app.routes.ts');
const PRERENDER = resolve(SITE_ROOT, 'src/prerender-routes.txt');
const SITEMAP = resolve(SITE_ROOT, 'public/sitemap.xml');
const BASE_URL = 'https://vitorsilverio.dev';

const args = process.argv.slice(2);
const opts = {};
for (let i = 0; i < args.length; i++) {
  if (args[i].startsWith('--')) {
    const key = args[i].slice(2);
    const next = args[i + 1];
    if (next !== undefined && !next.startsWith('--')) {
      opts[key] = next;
      i++;
    } else {
      opts[key] = true;
    }
  }
}

const DRY_RUN = !!opts['dry-run'];
const USAGE =
  'Uso:\n' +
  '  node scripts/new-article.mjs --from proximos-artigos/<arquivo>.md [--dry-run]\n' +
  '  node scripts/new-article.mjs --slug <slug-kebab> [--title "..."] [--tags "A,B"] [--excerpt "..."] [--reading-time "9 min"] [--dry-run]';

// --------------------------------------------------------------------------
// Modo --from: extrai metadados + corpo de um Markdown no formato padrão de
// proximos-artigos/ e gera o template Angular do post.
// --------------------------------------------------------------------------
let mdMeta = null;
let mdTemplate = null;
let mdUsa = { routerLink: false, bitField: false, objdump: false, figura: false, nota: false, formula: false, questao: false, linhaDoTempo: false, grafico: false, esquema: false, componente: false, traducao: false };

if (opts.from) {
  const mdPath = resolve(SITE_ROOT, opts.from);
  if (!existsSync(mdPath)) {
    console.error(`Arquivo não encontrado: ${mdPath}`);
    process.exit(1);
  }
  const raw = readFileSync(mdPath, 'utf8').replace(/\r\n/g, '\n');
  mdMeta = parseHeader(raw, mdPath);
  const knownSlugs = new Set(
    [...readFileSync(ARTICLES_TS, 'utf8').matchAll(/slug:\s*'([^']+)'/g)].map(
      (m) => m[1],
    ),
  );
  const { html, usa } = mdBodyToHtml(mdMeta.body, knownSlugs, dirname(mdPath));
  mdTemplate = html;
  mdUsa = usa;
}

const slug = opts.slug ?? mdMeta?.slug;
if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
  console.error(`Slug inválido ou ausente: ${slug ?? '(nenhum)'}\n\n${USAGE}`);
  process.exit(1);
}

const title = opts.title ?? mdMeta?.title ?? slug;
// O excerpt é renderizado como texto puro (card do índice, RSS, og:description,
// llms.txt), então crase e ênfase de markdown (`código`, *itálico*, **negrito**)
// apareceriam literais.
const excerpt = (
  opts.excerpt ??
  mdMeta?.excerpt ??
  'TODO: escreva o resumo (excerpt) do artigo.'
)
  .replace(/`/g, '')
  .replace(/(\*\*|__)(.+?)\1/g, '$2')
  .replace(/\*([^*\n]+)\*/g, '$1');
const readingTime = opts['reading-time'] ?? mdMeta?.readingTime ?? '9 min';
const tags = (opts.tags ? opts.tags.split(',') : (mdMeta?.tags ?? ['Artigo']))
  .map((t) => t.trim())
  .filter(Boolean);
const today = new Date().toISOString().slice(0, 10);
const className =
  'Article' +
  slug.split('-').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('');
const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");

const read = (p) => readFileSync(p, 'utf8');
const write = (p, c) => {
  if (DRY_RUN) {
    console.log(`  (dry-run) escreveria ${p}`);
    if (opts.print && p === postFile) console.log(c);
    return;
  }
  writeFileSync(p, c, 'utf8');
};
const log = (msg) => console.log(msg);

// 1) Componente do post -----------------------------------------------------
const postFile = resolve(POSTS_DIR, `${slug}.ts`);
if (existsSync(postFile)) {
  log(`• posts/${slug}.ts já existe — pulando criação.`);
} else {
  write(postFile, buildPostComponent());
  log(
    `✓ criado posts/${slug}.ts (classe ${className})` +
      (mdTemplate ? ' a partir do Markdown' : ' (stub)'),
  );
}

// 2) articles.ts ----------------------------------------------------------
let articles = read(ARTICLES_TS);
if (articles.includes(`slug: '${slug}'`)) {
  log('• articles.ts já tem este slug — pulando.');
} else {
  const entry = `  {\n    slug: '${esc(slug)}',\n    title: '${esc(title)}',\n    date: '${today}',\n    readingTime: '${esc(readingTime)}',\n    excerpt: '${esc(excerpt)}',\n    tags: [${tags.map((t) => `'${esc(t)}'`).join(', ')}],\n  },`;
  const idx = articles.lastIndexOf('];');
  if (idx === -1) {
    console.error('Não encontrei "];" em articles.ts');
    process.exit(1);
  }
  articles = articles.slice(0, idx) + entry + '\n];' + articles.slice(idx + 2);
  write(ARTICLES_TS, articles);
  log('✓ articles.ts atualizado');
}

// 3) app.routes.ts (postLoaders) ------------------------------------------
let routes = read(ROUTES_TS);
if (routes.includes(`m.${className}`)) {
  log('• app.routes.ts já tem o loader — pulando.');
} else {
  const loader = `  '${slug}': () =>\n    import('./pages/article-detail/posts/${slug}').then((m) => m.${className}),\n`;
  const idx = routes.lastIndexOf('} as const;');
  if (idx === -1) {
    console.error('Não encontrei "as const" do postLoaders em app.routes.ts');
    process.exit(1);
  }
  routes = routes.slice(0, idx) + loader + routes.slice(idx);
  write(ROUTES_TS, routes);
  log('✓ app.routes.ts (postLoaders) atualizado');
}

// 4) prerender-routes.txt ----------------------------------------------------
let pre = read(PRERENDER);
const preLine = `/artigos/${slug}`;
if (pre.includes(preLine)) {
  log('• prerender-routes.txt já tem esta rota — pulando.');
} else {
  pre = pre.replace(/\n*$/, '\n') + preLine + '\n';
  write(PRERENDER, pre);
  log('✓ prerender-routes.txt atualizado');
}

// 5) sitemap.xml ----------------------------------------------------------
let sm = read(SITEMAP);
const smLoc = `${BASE_URL}/artigos/${slug}/`;
if (sm.includes(smLoc)) {
  log('• sitemap.xml já tem esta URL — pulando.');
} else {
  const block = `  <url>\n    <loc>${smLoc}</loc>\n    <changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>\n`;
  const idx = sm.lastIndexOf('</urlset>');
  if (idx === -1) {
    console.error('Não encontrei </urlset> em sitemap.xml');
    process.exit(1);
  }
  sm = sm.slice(0, idx) + block + sm.slice(idx);
  write(SITEMAP, sm);
  log('✓ sitemap.xml atualizado');
}

// 6) Geradores de assets/SEO (capas, PNGs, sitemap, feed) ------------------
if (DRY_RUN) {
  log('  (dry-run) pularia "npm run gen:assets".');
} else {
  log('\n→ rodando "npm run gen:assets"…');
  try {
    execSync('npm run gen:assets', { cwd: SITE_ROOT, stdio: 'inherit' });
  } catch {
    log('⚠ "npm run gen:assets" falhou — rode "npm run gen:assets" antes do build.');
  }
}

log(
  DRY_RUN
    ? '\n(dry-run) nenhuma alteração foi gravada.'
    : mdTemplate
      ? `\nPronto. Revise posts/${slug}.ts e rode "npm run build" + "npm run test".`
      : `\nPronto. Agora edite posts/${slug}.ts com o conteúdo real e rode "npm run build".`,
);

// ========================================================================
// Helpers
// ========================================================================

/** Extrai `# Título`, **Slug/Tags/Reading time/Excerpt** e o corpo (após `---`). */
function parseHeader(raw, mdPath) {
  const sep = raw.match(/^---[ \t]*$/m);
  const sepIdx = sep ? sep.index : -1;
  const head = sepIdx === -1 ? raw : raw.slice(0, sepIdx);
  const body = sepIdx === -1 ? '' : raw.slice(raw.indexOf('\n', sepIdx) + 1);

  const field = (name) => {
    const m = head.match(
      new RegExp(`\\*\\*${name}:\\*\\*\\s*(.+?)\\s*$`, 'im'),
    );
    return m ? m[1].trim() : undefined;
  };
  const unbacktick = (s) => (s ?? '').replace(/`/g, '').trim();

  const titleMatch = head.match(/^#\s+(.+?)\s*$/m);
  const slug =
    unbacktick(field('Slug')) ||
    basename(mdPath).replace(/\.md$/i, '');
  const tagsRaw = field('Tags') ?? '';
  const tags = tagsRaw
    .split(',')
    .map((t) => t.replace(/`/g, '').trim())
    .filter(Boolean);

  return {
    title: titleMatch ? titleMatch[1].trim() : slug,
    slug,
    tags,
    readingTime: field('Reading time') ?? field('Reading Time'),
    excerpt: field('Excerpt'),
    body,
  };
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/// Conteúdo que vai dentro de um atributo HTML (`listagem="…"`, `campos="…"`).
/// Quebras de linha são preservadas — Angular aceita atributo multilinha, e
/// tanto o objdump quanto a fita são formatos de uma entrada por linha.
function escAttr(s) {
  return escapeHtml(s).replace(/"/g, '&quot;');
}

/**
 * Converte o corpo Markdown para HTML pronto para o template inline do Angular:
 * - fences ```lang -> <pre><code class="language-lang">
 * - tabelas -> <div class="scroll-x"><table><caption?> com scope col/row
 *   (caption vem de uma linha "Tabela: ..." logo acima da tabela)
 * - links internos ("/artigos/...") -> [routerLink], externos -> href+target+rel
 *   (link para /artigos/<slug> inexistente vira texto simples + aviso)
 * - remove o rodapé "**Referências cruzadas:** ..." (redundante com a seção
 *   "Artigos relacionados" que o próprio article-detail já renderiza)
 */
function mdBodyToHtml(body, knownSlugs = new Set(), mdDir = SITE_ROOT) {
  const usa = { routerLink: false, bitField: false, objdump: false, figura: false, nota: false, formula: false, questao: false, linhaDoTempo: false, grafico: false, esquema: false, componente: false, traducao: false };
  const deadLinks = [];
  const candidatosBf = [];
  let autoObjdump = 0;
  let numNota = 0;
  const avisosImg = [];
  const avisosNota = [];
  const avisosFormula = [];
  const avisosQuestao = [];
  const avisosTempo = [];
  const avisosGrafico = [];
  const avisosEsquema = [];

  /// Dimensões do arquivo: em public/ (já publicado) ou ao lado do .md (rascunho).
  const lerDims = (src) => {
    // public/ (publicado), ao lado do .md, ou <slug>-exemplos/img/ (rascunho que já
    // cita o caminho final /assets/artigos/<slug>/x.png).
    const rel = src.replace(/^\//, '');
    const f = [
      resolve(SITE_ROOT, 'public', rel),
      resolve(mdDir, rel),
      resolve(mdDir, `${mdMeta?.slug}-exemplos`, 'img', basename(src)),
    ].find((c) => existsSync(c));
    return f ? dimensoes(readFileSync(f)) : null;
  };
  const tagFigura = (f) => {
    usa.figura = true;
    const leg = f.legenda ? `\n      legenda="${escAttr(f.legenda)}"` : '';
    const cred =
      (f.credito ? `\n      credito="${escAttr(f.credito)}"` : '') +
      (f.licenca ? `\n      licenca="${escAttr(f.licenca)}"` : '') +
      (f.fonte ? `\n      fonte="${escAttr(f.fonte)}"` : '');
    return (
      `<app-figura\n      src="${escAttr(f.src)}"\n      alt="${escAttr(f.alt)}"` +
      `\n      [largura]="${f.largura}"\n      [altura]="${f.altura}"${leg}${cred}\n    />\n`
    );
  };

  // Remove a linha de "Referências cruzadas" (e sua régua/linhas em branco).
  let src = body.replace(
    /\n*^[*_]{0,2}Refer[êe]ncias cruzadas:?[*_]{0,2}.*$\n?/gim,
    '\n',
  );

  // Captions: "Tabela: X" (ou "Table: X") imediatamente antes de uma tabela.
  // Cada legenda vira um marcador `<!--legenda:N-->` no lugar da linha; depois do lexer,
  // o marcador é ligado à tabela que vem logo a seguir (e só a ela). Assim uma tabela sem
  // legenda não consome a de outra, e uma legenda sem tabela vira aviso.
  const captions = [];
  const avisosLegenda = [];
  src = src.replace(
    /^(?:Tabela|Table)(\s*\(matriz\))?:[ \t]*(.*)\r?\n(?=\s*\|)/gim,
    (todo, matriz, c) => {
      // "Tabela (matriz): legenda" = opt-out da apresentação em lista (ver lib/tabela-lista.mjs).
      // Sem o marcador, a legenda continua obrigatória (linha "Tabela:" vazia não é legenda).
      if (!matriz && !c.trim()) return todo;
      captions.push({ texto: c.trim(), matriz: !!matriz });
      return `<!--legenda:${captions.length - 1}-->\n\n`;
    },
  );

  const renderer = new marked.Renderer();

  // Título da seção corrente, para nomear tabelas que não têm legenda explícita.
  let tituloSecao = null;
  renderer.heading = function (token) {
    const t = (token.text ?? '').trim();
    if (t) tituloSecao = t;
    return marked.Renderer.prototype.heading.call(this, token);
  };

  // A "linguagem" do fence é o tipo; o resto da linha vira legenda.
  //   ```objdump  Trecho do laço
  //   ```bitfield e0810002 = add r0, r1, r2
  renderer.code = ({ text, lang }) => {
    const info = (lang || '').trim();
    const tipo = info.split(/\s+/)[0] || 'text';
    const legenda = info.slice(tipo.length).trim();

    if (tipo === 'objdump') {
      usa.objdump = true;
      const l = legenda ? `\n      legenda="${escAttr(legenda)}"` : '';
      return `<app-objdump${l}\n      listagem="${escAttr(text)}"\n    />\n`;
    }
    if (tipo === 'figura') {
      const { figuras, erros } = parseFiguras(text, lerDims);
      avisosImg.push(...erros);
      return figuras.map(tagFigura).join('');
    }
    if (tipo === 'nota') {
      const tag = tagNota(numNota + 1, text, (md) => marked.parseInline(md, { renderer }));
      if (tag === null) {
        avisosNota.push('bloco ```nota vazio (ignorado)');
        return '';
      }
      numNota++;
      usa.nota = true;
      return tag;
    }
    if (tipo === 'linha-do-tempo') {
      const { html: tag, erros } = tagLinhaDoTempo(legenda, text, (md) =>
        marked.parseInline(md, { renderer }),
      );
      avisosTempo.push(...erros);
      if (tag === null) return '';
      usa.linhaDoTempo = true;
      return tag;
    }
    if (tipo === 'grafico') {
      const { html: tag, erros } = tagGrafico(legenda, text);
      avisosGrafico.push(...erros);
      if (tag === null) return '';
      usa.grafico = true;
      return tag;
    }
    if (tipo === 'circuito') {
      const { html: tag, erros } = tagCircuito(legenda, text);
      avisosEsquema.push(...erros);
      if (tag === null) return '';
      usa.esquema = true;
      return tag;
    }
    if (tipo === 'componente') {
      const { html: tag, erros } = tagComponente(
        legenda,
        text,
        (md) => marked.parseInline(md, { renderer }),
        lerDims,
      );
      avisosEsquema.push(...erros);
      if (tag === null) return '';
      usa.componente = true;
      return tag;
    }
    if (tipo === 'questao') {
      const { html: tag, erros } = tagQuestao(legenda, text, (md) =>
        marked.parseInline(md, { renderer }),
      );
      avisosQuestao.push(...erros);
      if (tag === null) return '';
      usa.questao = true;
      return tag;
    }
    if (tipo === 'formula') {
      const { html: tag, erros } = tagFormula(legenda, text, (md) =>
        marked.parseInline(md, { renderer }),
      );
      avisosFormula.push(...erros);
      if (tag === null) return '';
      usa.formula = true;
      return tag;
    }
    if (tipo === 'bitfield') {
      usa.bitField = true;
      const l = legenda ? `\n      titulo="${escAttr(legenda)}"` : '';
      return `<app-bit-field${l}\n      campos="${escAttr(text)}"\n    />\n`;
    }

    // Detecção automática: listagem de objdump tem forma reconhecível
    // (endereço, bytes em hex, mnemônico), então não exige fence especial.
    if (ehObjdump(text)) {
      usa.objdump = true;
      autoObjdump++;
      const l = legenda ? `\n      legenda="${escAttr(legenda)}"` : '';
      return `<app-objdump${l}\n      listagem="${escAttr(text)}"\n    />\n`;
    }

    // Layout de bits NÃO é convertido sozinho: o formato é livre demais e uma
    // largura errada produz um diagrama que mente. Só avisa o autor.
    if (pareceBitField(text)) {
      candidatosBf.push(text.split('\n')[0].trim().slice(0, 60));
    }

    const { html, langClass } = highlightCode(text, tipo);
    return `<pre><code class="${langClass}">${html}</code></pre>\n`;
  };

  // ![alt](src): vira <app-figura> se as dimensões puderem ser lidas do arquivo
  // (public/ ou ao lado do .md); senão avisa e mantém <img> simples.
  renderer.image = ({ href, title, text }) => {
    const d = lerDims(href);
    if (d && text.trim()) return tagFigura({ src: href, alt: text, ...d, legenda: title ?? '' });
    avisosImg.push(
      text.trim()
        ? `imagem sem dimensões legíveis (arquivo não encontrado?): ${href}. Use a cerca \`\`\`figura com "largura x altura".`
        : `imagem sem alt: ${href}`,
    );
    return `<img src="${escAttr(href)}" alt="${escAttr(text)}" />`;
  };

  renderer.table = (token) => {
    const { texto: cap, matriz } = token.legenda ?? { texto: '', matriz: false };
    const caption = cap ? `<caption>${escapeHtml(cap)}</caption>` : '';
    // Nome acessível: legenda explícita; senão o título da seção; senão genérico.
    const rotulo = cap
      ? `${cap} (rolável)`
      : tituloSecao
        ? `Tabela: ${tituloSecao} (rolável)`
        : 'Tabela (rolável)';
    const head = token.header
      .map((c) => `<th scope="col">${marked.parseInline(c.text)}</th>`)
      .join('');
    const rows = token.rows
      .map((row) => {
        const cells = row
          .map((c, i) =>
            i === 0
              ? `<th scope="row">${marked.parseInline(c.text)}</th>`
              : `<td>${marked.parseInline(c.text)}</td>`,
          )
          .join('');
        return `      <tr>${cells}</tr>`;
      })
      .join('\n');
    const tabela =
      `<table>\n    ${caption}` +
      `<thead>\n      <tr>${head}</tr>\n    </thead>\n` +
      `    <tbody>\n${rows}\n    </tbody>\n  </table>`;
    // Padrão: em tela estreita a tabela se apresenta como lista de definição (roles ARIA +
    // data-label; ver lib/tabela-lista.mjs). "Tabela (matriz):" mantém a tabela com rolagem.
    const marcada = matriz ? marcarMatriz(tabela) : marcarTabela(tabela).html;
    return (
      // Tabela larga rola dentro do contêiner: precisa de foco por teclado (WCAG 2.1.1).
      `<div class="scroll-x" tabindex="0" role="group" aria-label="${escAttr(rotulo)}">\n  ${marcada}\n</div>\n`
    );
  };

  renderer.link = function ({ href, title, tokens }) {
    const text = this.parser.parseInline(tokens);
    const t = title ? ` title="${escapeHtml(title)}"` : '';
    if (/^\/(?!\/)/.test(href)) {
      // Caminho interno com extensão de arquivo (/curso-arm/exemplos/x.s,
      // /feed.xml, ...) ou dentro de exemplos (Dockerfile, Makefile, ...) =
      // asset estático servido direto, não uma rota do SPA.
      if (/\.[a-z0-9]+([#?].*)?$/i.test(href) || /\/exemplos\//.test(href)) {
        return `<a href="${href}"${t}>${text}</a>`;
      }
      const m = href.match(/^\/artigos\/([^/#?]+)/);
      if (m && knownSlugs.size && !knownSlugs.has(m[1])) {
        deadLinks.push(href);
        return text; // artigo ainda não publicado: mantém o texto, sem link
      }
      usa.routerLink = true;
      return `<a routerLink="${href}"${t}>${text}</a>`;
    }
    if (/^https?:\/\//.test(href)) {
      return `<a href="${href}"${t} target="_blank" rel="noopener">${text}</a>`;
    }
    return `<a href="${href}"${t}>${text}</a>`;
  };

  marked.setOptions({ gfm: true, breaks: false });
  marked.use({ extensions: [extensaoTraducao()] });
  const tokens = marked.lexer(src);
  ligarLegendas(tokens, captions, avisosLegenda);
  let html = marked.parser(tokens, { ...marked.defaults, renderer, async: false });
  html = preservarEspacos(html);
  usa.traducao = usaTraducao(html);

  // Os .md de proximos-artigos usam `---` como divisória entre quase todas as
  // seções; no site o padrão é sem <hr>. Remove as réguas temáticas.
  html = html.replace(/<hr\s*\/?>\n?/g, '');

  // `![alt](src)` sozinho vira <p><app-figura/></p>; <figure> dentro de <p> é HTML
  // inválido (o navegador fecha o <p> antes). Tira o parágrafo em volta.
  html = html.replace(/<p>(<app-figura\b[^>]*?\/>)\s*<\/p>/g, '$1');

  // Angular apaga nó de texto só com espaço: `<strong>a</strong> <em>b</em>` viraria "ab".
  html = preservaEspacosInline(html);

  // Angular: TODA chave vira entidade, não só o par `{{`/`}}`.
  //
  // Uma chave solta basta para o parser tentar ler uma mensagem ICU e explodir
  // — foi o que aconteceu com `{cond}` escrito como código inline na prosa
  // (`\`{cond}\``), que o marked entrega como <code>{cond}</code>. O template
  // de um post é HTML estático, sem control flow, então não há nada em `{}`
  // que precise sobreviver.
  html = html.replace(/\{/g, '&#123;').replace(/\}/g, '&#125;');

  if (deadLinks.length) {
    console.warn(
      `⚠ ${deadLinks.length} link(s) para artigo(s) não publicado(s) — mantidos como texto:\n  ` +
        [...new Set(deadLinks)].join('\n  '),
    );
  }
  if (avisosLegenda.length) {
    console.warn(
      `⚠ ${avisosLegenda.length} legenda(s) de tabela sem tabela logo a seguir (ignoradas):\n  ` +
        avisosLegenda.join('\n  '),
    );
  }
  if (avisosImg.length) {
    console.warn(`⚠ ${avisosImg.length} problema(s) com imagens:\n  ` + avisosImg.join('\n  '));
  }
  if (avisosNota.length) {
    console.warn(
      `⚠ ${avisosNota.length} problema(s) com notas:\n  ` + avisosNota.join('\n  '),
    );
  }
  if (avisosTempo.length) {
    console.warn(
      `⚠ ${avisosTempo.length} problema(s) com linhas do tempo:\n  ` + avisosTempo.join('\n  '),
    );
  }
  if (avisosGrafico.length) {
    console.warn(
      `⚠ ${avisosGrafico.length} problema(s) com gráficos:\n  ` + avisosGrafico.join('\n  '),
    );
  }
  if (avisosEsquema.length) {
    console.warn(
      `⚠ ${avisosEsquema.length} problema(s) com circuitos/componentes:\n  ` +
        avisosEsquema.join('\n  '),
    );
  }
  if (avisosFormula.length) {
    console.warn(
      `⚠ ${avisosFormula.length} problema(s) com fórmulas:\n  ` + avisosFormula.join('\n  '),
    );
  }
  if (avisosQuestao.length) {
    console.warn(
      `⚠ ${avisosQuestao.length} problema(s) com questões:\n  ` + avisosQuestao.join('\n  '),
    );
  }
  if (autoObjdump) {
    console.log(`• ${autoObjdump} bloco(s) reconhecido(s) como objdump → <app-objdump>`);
  }
  if (candidatosBf.length) {
    console.warn(
      `⚠ ${candidatosBf.length} bloco(s) parecem layout de campos de bits.\n` +
        `  Troque a cerca por \`\`\`bitfield para virar <app-bit-field> (ver AGENTS.md):\n  ` +
        candidatosBf.join('\n  '),
    );
  }

  return { html: html.trim(), usa };
}

/**
 * Liga cada marcador `<!--legenda:N-->` à tabela que vem imediatamente depois dele
 * (token.legenda) e remove o marcador. Marcador sem tabela logo a seguir gera aviso.
 * Percorre também listas e citações (tokens aninhados).
 */
function ligarLegendas(tokens, captions, avisos) {
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const m = t.type === 'html' ? /^<!--legenda:(\d+)-->\s*$/.exec(t.text) : null;
    if (m) {
      const legenda = captions[Number(m[1])];
      let j = i + 1;
      while (tokens[j]?.type === 'space') j++;
      if (tokens[j]?.type === 'table') tokens[j].legenda = legenda;
      else avisos.push(`"Tabela: ${legenda.texto}": não há tabela logo depois da legenda`);
      tokens.splice(i, 1);
      i--;
      continue;
    }
    if (Array.isArray(t.items)) ligarLegendas(t.items, captions, avisos);
    if (Array.isArray(t.tokens)) ligarLegendas(t.tokens, captions, avisos);
  }
}

/** Monta o arquivo .ts do componente do post. */
function buildPostComponent() {
  const bodyHtml = mdTemplate ?? stubTemplate();
  // Escapa para caber numa template string (crase e ${ ) — sem perder o texto.
  const safe = bodyHtml.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '$\\{');

  // O stub (sem `--from`) já vem com um link, então importa RouterLink.
  const usa = mdTemplate ? mdUsa : { routerLink: true, bitField: false, objdump: false, figura: false, nota: false, formula: false, questao: false, linhaDoTempo: false, grafico: false, esquema: false, componente: false, traducao: false };

  const nomes = [];
  const linhas = [];
  if (usa.routerLink) {
    nomes.push('RouterLink');
    linhas.push("import { RouterLink } from '@angular/router';");
  }
  if (usa.bitField) {
    nomes.push('BitField');
    linhas.push("import { BitField } from '../../../shared/bit-field/bit-field';");
  }
  if (usa.figura) {
    nomes.push('Figura');
    linhas.push("import { Figura } from '../../../shared/figura/figura';");
  }
  if (usa.nota) {
    nomes.push('Nota');
    linhas.push("import { Nota } from '../../../shared/nota/nota';");
  }
  if (usa.formula) {
    nomes.push('Formula');
    linhas.push("import { Formula } from '../../../shared/formula/formula';");
  }
  if (usa.questao) {
    nomes.push('Questao');
    linhas.push("import { Questao } from '../../../shared/questao/questao';");
  }
  if (usa.linhaDoTempo) {
    nomes.push('LinhaDoTempo');
    linhas.push("import { LinhaDoTempo } from '../../../shared/linha-do-tempo/linha-do-tempo';");
  }
  if (usa.grafico) {
    nomes.push('Grafico');
    linhas.push("import { Grafico } from '../../../shared/grafico/grafico';");
  }
  if (usa.esquema) {
    nomes.push('Esquema');
    linhas.push("import { Esquema } from '../../../shared/esquema/esquema';");
  }
  if (usa.componente) {
    nomes.push('Componente');
    linhas.push("import { Componente } from '../../../shared/componente/componente';");
  }
  if (usa.traducao) {
    nomes.push('Traducao');
    linhas.push("import { Traducao } from '../../../shared/traducao/traducao';");
  }
  if (usa.objdump) {
    nomes.push('Objdump');
    linhas.push("import { Objdump } from '../../../shared/objdump/objdump';");
  }

  const importLines = linhas.length ? linhas.join('\n') + '\n' : '';
  const importsMeta = nomes.length ? `  imports: [${nomes.join(', ')}],\n` : '';

  return (
    `import { Component } from '@angular/core';\n` +
    importLines +
    `\n@Component({\n` +
    importsMeta +
    `  selector: 'app-article-${slug}',\n` +
    `  template: \`\n${safe}\n\`,\n` +
    `})\n` +
    `export class ${className} {}\n`
  );
}

function stubTemplate() {
  const asm = highlightCode(
    '.syntax unified\n.text\n.global _start\n\n_start:\n    mov   r0, #1\n    bx    lr',
    'armasm',
  ).html;
  return (
    `    <p>TODO: escreva o artigo "${escapeHtml(title)}".</p>\n\n` +
    `    <h2>Seção de exemplo</h2>\n` +
    `    <p>Texto de exemplo com <a routerLink="/artigos">link para artigos</a>.</p>\n\n` +
    `    <pre><code class="language-armasm">${asm}</code></pre>`
  );
}
