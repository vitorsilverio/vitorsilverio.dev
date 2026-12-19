// Cercas ```circuito e ```componente do rascunho -> <app-esquema> e <app-componente>.
// Os desenhos vêm do schemdraw, rodando em Docker (docker/schemdraw/); o SVG gerado fica em
// cache versionado (scripts/cache/esquemas/), então quem só gera artigos não precisa do Docker.
//
// Circuito (a linha de abertura é o título; antes de `---` os metadados; depois, código schemdraw
// que usa `d` (Drawing) e `elm`):
//
//   ```circuito Divisor de tensão
//   resumo: Fonte de 9 V em série com R1 e R2; a saída é medida sobre R2.
//   estilo: iec
//   ---
//   d += elm.SourceV().label('9 V')
//   d += elm.Resistor().right().label('R1\n10 kΩ')
//   ```
//
// Componente (a linha de abertura é o nome; depois de `---`, a descrição em Markdown):
//
//   ```componente LED
//   simbolo: LED
//   foto: /assets/artigos/<slug>/led.jpg | alt | 1200 x 800 | Autor | CC BY-SA 4.0 | https://…
//   pinos: Ânodo (A): perna mais longa ; Cátodo (K): perna curta
//   ---
//   Descrição em **Markdown**.
//   ```
//
// `estilo`: `iec` (padrão, IEC 60617, usado no Brasil) ou `ansi`. O `resumo` do circuito é
// obrigatório: é o texto equivalente do desenho (leitor de tela).

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { escapaArroba, paragrafosNota } from './nota.mjs';

export const VERSAO_SCHEMDRAW = '0.23';
/** Entra no hash do cache: muda se o schemdraw ou o script de entrada (desenha.py) mudar. */
export const VERSAO_CACHE = `schemdraw-${VERSAO_SCHEMDRAW}-r1`;
export const IMAGEM_DOCKER = `vitorsilverio-schemdraw:${VERSAO_SCHEMDRAW}`;
export const COMANDO_IMAGEM = 'npm run esquema:imagem';
export const ESTILOS = ['iec', 'ansi'];

const AQUI = dirname(fileURLToPath(import.meta.url));
export const DIR_CACHE = resolve(AQUI, '../cache/esquemas');

const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

// ---------------------------------------------------------------- cache e Docker

/** @param {string} codigo @param {string} estilo */
export function hashEsquema(codigo, estilo) {
  return createHash('sha256').update(`${codigo}\0${estilo}\0${VERSAO_CACHE}`).digest('hex');
}

/**
 * Executa o schemdraw no container (sem rede, só leitura, sem root).
 * @param {string} codigo @param {string} estilo
 * @returns {{ svg: string | null, erro: string | null }}
 */
export function executaDocker(codigo, estilo) {
  const r = spawnSync(
    'docker',
    [
      'run',
      '--rm',
      '-i',
      '--pull',
      'never',
      '--network',
      'none',
      '--read-only',
      '--user',
      '10001:10001',
      '--memory',
      '256m',
      IMAGEM_DOCKER,
      estilo,
    ],
    { input: codigo, encoding: 'utf8', timeout: 60_000, maxBuffer: 16 * 1024 * 1024 },
  );
  if (r.error && r.error.code === 'ENOENT') {
    return {
      svg: null,
      erro: `Docker não encontrado e o esquema não está no cache. Instale o Docker e rode \`${COMANDO_IMAGEM}\`.`,
    };
  }
  if (r.error) return { svg: null, erro: `falha ao executar o Docker: ${r.error.message}` };
  const stderr = (r.stderr ?? '').trim();
  if (r.status !== 0) {
    if (/No such image|Unable to find image|pull access denied/i.test(stderr)) {
      return {
        svg: null,
        erro: `imagem ${IMAGEM_DOCKER} ausente e o esquema não está no cache. Construa-a com \`${COMANDO_IMAGEM}\`.`,
      };
    }
    if (/daemon|Cannot connect|pipe/i.test(stderr) && !/Traceback/.test(stderr)) {
      return {
        svg: null,
        erro: `o Docker não está em execução (${stderr.split('\n')[0]}). Inicie-o ou, se a imagem não existir, rode \`${COMANDO_IMAGEM}\`.`,
      };
    }
    const ultima = stderr.split('\n').filter(Boolean).pop() ?? `código de saída ${r.status}`;
    return { svg: null, erro: `o schemdraw recusou o código: ${ultima}` };
  }
  if (!/^\s*<svg[\s>]/.test(r.stdout))
    return { svg: null, erro: 'o schemdraw não devolveu um SVG' };
  return { svg: r.stdout.trim(), erro: null };
}

/**
 * SVG bruto do schemdraw, do cache ou (sem cache) do executor.
 * @param {string} codigo @param {string} estilo
 * @param {{ dirCache?: string, executa?: typeof executaDocker }} [opcoes]
 * @returns {{ svg: string | null, erro: string | null, hash: string, doCache: boolean }}
 */
export function obterSvg(codigo, estilo, opcoes = {}) {
  const dirCache = opcoes.dirCache ?? DIR_CACHE;
  const executa = opcoes.executa ?? executaDocker;
  const hash = hashEsquema(codigo, estilo);
  const arquivo = resolve(dirCache, `${hash}.svg`);
  if (existsSync(arquivo))
    return { svg: readFileSync(arquivo, 'utf8'), erro: null, hash, doCache: true };
  const { svg, erro } = executa(codigo, estilo);
  if (svg === null) return { svg: null, erro, hash, doCache: false };
  mkdirSync(dirCache, { recursive: true });
  writeFileSync(arquivo, svg.endsWith('\n') ? svg : `${svg}\n`);
  return { svg, erro: null, hash, doCache: false };
}

// ---------------------------------------------------------------- pós-processamento do SVG

/**
 * px por unidade do viewBox. O schemdraw usa fonte de 14 unidades; 14 x 1,15 = 16,1 px, o tamanho
 * do texto do artigo. O desenho nunca passa disso (o CSS usa `--es-w` como largura e `max-width: 100%`).
 */
export const ESCALA_PX_POR_UNIDADE = 1.15;

const COR_PRETA = /\b(?:black)\b|#000000\b|#000\b|rgb\(\s*0\s*,\s*0\s*,\s*0\s*\)/gi;

/** `{`, `}` e `@` quebram o template Angular; viram entidade (o navegador mostra o caractere). */
export function escapaTemplate(s) {
  return s.replace(/\{/g, '&#123;').replace(/\}/g, '&#125;').replace(/@/g, '&#64;');
}

/**
 * Prepara o SVG do schemdraw para ir inline no artigo: só viewBox (sem width/height; a largura natural vai em `--es-w`), cor
 * preta -> currentColor, sem fundo, sem namespaces nem fonte fixa, ids únicos com `prefixo`,
 * e o escape para o template Angular.
 * @param {string} svg @param {string} prefixo prefixo dos ids (único por esquema)
 * @param {string} [atributosExtras] atributos acrescentados ao <svg> (ex.: `simbolo-iec`)
 * @returns {string | null} null se não for um SVG com viewBox
 */
export function posprocessaSvg(svg, prefixo, atributosExtras = '') {
  const m = /^\s*<svg\b([^>]*)>([\s\S]*)<\/svg>\s*$/i.exec(svg);
  if (!m) return null;
  const viewBox = /\bviewBox="([^"]+)"/.exec(m[1]);
  if (!viewBox) return null;
  let miolo = m[2];

  // ids únicos: id="x" e as referências url(#x), href="#x", xlink:href="#x"
  const ids = [...miolo.matchAll(/\sid="([^"]+)"/g)].map((x) => x[1]);
  for (const id of new Set(ids)) {
    const novo = `${prefixo}${id}`;
    const r = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    miolo = miolo
      .replace(new RegExp(`\\sid="${r}"`, 'g'), ` id="${novo}"`)
      .replace(new RegExp(`url\\(#${r}\\)`, 'g'), `url(#${novo})`)
      .replace(new RegExp(`(href=")#${r}"`, 'g'), `$1#${novo}"`);
  }

  miolo = miolo
    .replace(COR_PRETA, 'currentColor')
    .replace(/\sfont-family="[^"]*"/g, '')
    .replace(/\sstroke-dasharray:-;/g, '')
    .replace(/stroke-dasharray:-;/g, '')
    .replace(/\sxml:space="[^"]*"/g, '');

  const larguraVb = Number(viewBox[1].trim().split(/[\s,]+/)[2]);
  const estilo =
    Number.isFinite(larguraVb) && larguraVb > 0
      ? ` style="--es-w:${Math.round(larguraVb * ESCALA_PX_POR_UNIDADE)}px"`
      : '';
  const attrs = `${atributosExtras ? `${atributosExtras} ` : ''}viewBox="${viewBox[1]}"${estilo} aria-hidden="true" focusable="false" class="esquema-svg"`;
  return escapaTemplate(escapaArroba(`<svg ${attrs}>${miolo}</svg>`));
}

// ---------------------------------------------------------------- parsing das cercas

/**
 * Separa metadados (`chave: valor`) do corpo (depois de `---`).
 * @param {string} texto @param {string[]} chaves @param {string} nome
 * @param {boolean} corteObrigatorio
 * @returns {{ meta: Record<string, string>, corpo: string, erros: string[] }}
 */
export function parseCerca(texto, chaves, nome, corteObrigatorio) {
  const erros = [];
  const linhas = texto.replace(/\r\n/g, '\n').split('\n');
  const corte = linhas.findIndex((l) => l.trim() === '---');
  if (corte === -1 && corteObrigatorio)
    erros.push('falta a linha `---` entre os metadados e o corpo');
  const metaLinhas = corte === -1 ? (corteObrigatorio ? [] : linhas) : linhas.slice(0, corte);
  const corpo = corte === -1 ? '' : linhas.slice(corte + 1).join('\n');
  const meta = {};
  for (const bruta of metaLinhas) {
    const l = bruta.trim();
    if (!l) continue;
    const mm = /^([a-zà-ú-]+)\s*:\s*(.*)$/i.exec(l);
    if (!mm || !chaves.includes(mm[1].toLowerCase())) {
      erros.push(`metadado desconhecido ou malformado "${l}" (ignorado; use ${chaves.join(', ')})`);
      continue;
    }
    meta[mm[1].toLowerCase()] = mm[2].trim();
  }
  return { meta, corpo, erros: erros.map((e) => `${nome}: ${e}`) };
}

/** `pinos: Nome (A): descrição ; Outro: descrição` -> [{ nome, descricao }] */
export function parsePinos(texto) {
  const pinos = [];
  const erros = [];
  for (const parte of texto
    .split(';')
    .map((p) => p.trim())
    .filter(Boolean)) {
    const i = parte.indexOf(':');
    const nome = i === -1 ? '' : parte.slice(0, i).trim();
    const descricao = i === -1 ? '' : parte.slice(i + 1).trim();
    if (!nome || !descricao) {
      erros.push(`pino malformado "${parte}" (use "Nome: descrição"; ignorado)`);
      continue;
    }
    pinos.push({ nome, descricao });
  }
  return { pinos, erros };
}

/**
 * `src | alt | largura x altura | crédito | licença | fonte` (tudo depois do alt é opcional).
 * @param {string} texto @param {(src: string) => ({ largura: number, altura: number } | null)} lerDims
 */
export function parseFoto(texto, lerDims) {
  const [src = '', alt = '', dims = '', credito = '', licenca = '', ...resto] = texto
    .split('|')
    .map((s) => s.trim());
  const fonte = resto.join('|').trim();
  if (!src || !alt)
    return { foto: null, erros: [`foto sem src ou alt: "${texto.slice(0, 60)}" (ignorada)`] };
  let largura, altura;
  const m = /^(\d+)\s*[x×]\s*(\d+)$/i.exec(dims);
  if (m) {
    largura = Number(m[1]);
    altura = Number(m[2]);
  } else {
    const d = lerDims(src);
    if (!d)
      return {
        foto: null,
        erros: [`foto sem "largura x altura" e arquivo não encontrado: ${src} (ignorada)`],
      };
    ({ largura, altura } = d);
  }
  const erros = [];
  if (credito && !licenca) erros.push(`foto ${src}: crédito sem licença`);
  return { foto: { src, alt, largura, altura, credito, licenca, fonte }, erros };
}

// ---------------------------------------------------------------- tags

/**
 * ```circuito
 * @param {string} legenda título @param {string} texto corpo
 * @param {{ dirCache?: string, executa?: typeof executaDocker }} [opcoes]
 * @returns {{ html: string | null, erros: string[] }}
 */
export function tagCircuito(legenda, texto, opcoes = {}) {
  const titulo = legenda.trim();
  const nome = `circuito "${titulo || '(sem título)'}"`;
  const { meta, corpo, erros } = parseCerca(texto, ['resumo', 'estilo'], nome, true);
  const estilo = (meta['estilo'] ?? 'iec').toLowerCase();
  if (!ESTILOS.includes(estilo)) {
    return {
      html: null,
      erros: [
        ...erros,
        `${nome}: estilo "${estilo}" desconhecido (use ${ESTILOS.join(', ')}); bloco ignorado`,
      ],
    };
  }
  if (!corpo.trim())
    return { html: null, erros: [...erros, `${nome}: sem código schemdraw (ignorado)`] };
  if (!titulo) erros.push(`${nome}: sem título na linha de abertura`);
  let resumo = meta['resumo'] ?? '';
  if (!resumo) {
    erros.push(
      `${nome}: falta \`resumo:\` (obrigatório: é o texto de quem não vê o esquema); usei um resumo genérico, escreva o seu`,
    );
    resumo = `Esquema elétrico${titulo ? `: ${titulo}` : ''}.`;
  }
  const codigo = corpo.replace(/^\n+|\s+$/g, '') + '\n';
  const r = obterSvg(codigo, estilo, opcoes);
  if (r.svg === null) return { html: null, erros: [...erros, `${nome}: ${r.erro}`] };
  const svg = posprocessaSvg(r.svg, `esq-${r.hash.slice(0, 8)}-`);
  if (svg === null)
    return { html: null, erros: [...erros, `${nome}: SVG do schemdraw sem viewBox (ignorado)`] };
  const t = titulo ? ` titulo="${esc(titulo)}"` : '';
  return { html: `<app-esquema${t} resumo="${esc(resumo)}">\n  ${svg}\n</app-esquema>\n`, erros };
}

/** Nome de elemento do schemdraw: identificador simples (vai para código Python). */
const RE_SIMBOLO = /^[A-Za-z_][A-Za-z0-9_]*$/;

/**
 * ```componente
 * @param {string} legenda nome do componente @param {string} texto corpo
 * @param {(md: string) => string} renderInline
 * @param {(src: string) => ({ largura: number, altura: number } | null)} lerDims
 * @param {{ dirCache?: string, executa?: typeof executaDocker }} [opcoes]
 * @returns {{ html: string | null, erros: string[] }}
 */
export function tagComponente(legenda, texto, renderInline, lerDims, opcoes = {}) {
  const nome = legenda.trim();
  const rotulo = `componente "${nome || '(sem nome)'}"`;
  if (!nome)
    return { html: null, erros: ['componente sem nome na linha de abertura; bloco ignorado'] };
  const { meta, corpo, erros } = parseCerca(texto, ['simbolo', 'foto', 'pinos'], rotulo, false);
  const simbolo = meta['simbolo'] ?? '';
  if (!RE_SIMBOLO.test(simbolo)) {
    return {
      html: null,
      erros: [
        ...erros,
        `${rotulo}: falta \`simbolo:\` com o nome de um elemento do schemdraw (ex.: Resistor); bloco ignorado`,
      ],
    };
  }

  const codigo = `d += elm.${simbolo}()\n`;
  const iec = obterSvg(codigo, 'iec', opcoes);
  if (iec.svg === null) return { html: null, erros: [...erros, `${rotulo}: ${iec.erro}`] };
  const ansi = obterSvg(codigo, 'ansi', opcoes);
  const svgIec = posprocessaSvg(iec.svg, `esq-${iec.hash.slice(0, 8)}-`, 'simbolo-iec');
  if (svgIec === null)
    return { html: null, erros: [...erros, `${rotulo}: SVG do schemdraw sem viewBox (ignorado)`] };
  let svgAnsi = '';
  if (ansi.svg === null) {
    erros.push(`${rotulo}: variante ANSI indisponível (${ansi.erro}); emiti só o símbolo IEC`);
  } else if (ansi.svg.trim() !== iec.svg.trim()) {
    svgAnsi = posprocessaSvg(ansi.svg, `esq-${ansi.hash.slice(0, 8)}-`, 'simbolo-ansi') ?? '';
  }

  const attrs = [`nome="${esc(nome)}"`];
  if (meta['foto']) {
    const { foto, erros: errosFoto } = parseFoto(meta['foto'], lerDims);
    erros.push(...errosFoto.map((e) => `${rotulo}: ${e}`));
    if (foto) {
      attrs.push(
        `foto="${esc(foto.src)}"`,
        `fotoAlt="${esc(foto.alt)}"`,
        `[fotoLargura]="${foto.largura}"`,
        `[fotoAltura]="${foto.altura}"`,
      );
      if (foto.credito) attrs.push(`credito="${esc(foto.credito)}"`);
      if (foto.licenca) attrs.push(`licenca="${esc(foto.licenca)}"`);
      if (foto.fonte) attrs.push(`fonte="${esc(foto.fonte)}"`);
    }
  }

  const filhos = [`  ${svgIec}`];
  if (svgAnsi) filhos.push(`  ${svgAnsi}`);
  const ps = paragrafosNota(corpo);
  if (ps.length) {
    filhos.push(
      `  <div descricao>${ps.map((p) => `<p>${escapaArroba(renderInline(p))}</p>`).join('')}</div>`,
    );
  } else {
    erros.push(`${rotulo}: sem descrição depois de \`---\``);
  }
  if (meta['pinos']) {
    const { pinos, erros: errosPinos } = parsePinos(meta['pinos']);
    erros.push(...errosPinos.map((e) => `${rotulo}: ${e}`));
    if (pinos.length) {
      const itens = pinos
        .map(
          (p) =>
            `<dt>${escapaArroba(renderInline(p.nome))}</dt><dd>${escapaArroba(renderInline(p.descricao))}</dd>`,
        )
        .join('');
      filhos.push(`  <dl pinos>${itens}</dl>`);
    }
  }
  return {
    html: `<app-componente ${attrs.join(' ')}>\n${filhos.join('\n')}\n</app-componente>\n`,
    erros,
  };
}
