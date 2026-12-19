// Constrói a prévia DENTRO do contêiner "construtor" (docker/preview). Não use fora dele.
// Entradas: /repo/site e /repo/DOCS (somente leitura), PREVIEW_DRAFTS (slugs separados por vírgula).
// Fluxo: copia a árvore para /work (sem node_modules, .env, .git, proximos-artigos...), copia só os
// rascunhos pedidos, roda o novo-artigo do próprio repositório na CÓPIA, `npm ci` (cache em volume),
// `npm run build`, injeta o banner/noindex nos HTML e publica em /out/atual (+ preview.json).
// Nada é gravado no repositório; os rascunhos só existem na cópia e no volume de saída.
// Variáveis: PREVIEW_REPO (/repo), PREVIEW_WORK (/work), PREVIEW_OUT (/out), PREVIEW_DRAFTS.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import {
  copiarDocs,
  copiarSite,
  injetarBanner,
  normalizarRascunho,
  PRESERVAR_NA_LIMPEZA,
  rotaArtigo,
  slugDoRascunho,
} from './lib/preview.ts';
import type { InfoPrevia } from './lib/preview.ts';

const repo = process.env.PREVIEW_REPO ?? '/repo';
const work = process.env.PREVIEW_WORK ?? '/work';
const out = process.env.PREVIEW_OUT ?? '/out';
const caminhos = (process.env.PREVIEW_DRAFTS ?? '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)
  .map(normalizarRascunho);
const inicio = Date.now();
const etapa = (t: string) =>
  console.log(`\n== ${t} (${Math.round((Date.now() - inicio) / 1000)}s)`);

function rodar(cmd: string, args: string[], cwd: string): void {
  const r = spawnSync(cmd, args, { cwd, stdio: 'inherit' });
  if (r.status !== 0)
    throw new Error(`${cmd} ${args.join(' ')} falhou (código ${r.status ?? 'sinal'}).`);
}

function limpar(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const n of readdirSync(dir))
    if (!PRESERVAR_NA_LIMPEZA.includes(n)) rmSync(join(dir, n), { recursive: true, force: true });
}

function copiar(de: string, para: string, filtro: (rel: string) => boolean): void {
  cpSync(de, para, {
    recursive: true,
    filter: (src) => filtro(relative(de, src).split(sep).join('/')),
  });
}

function tituloDe(md: string, slug: string): string {
  return /^#\s+(.+)$/m.exec(md)?.[1].trim() ?? slug;
}

function htmls(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? htmls(join(dir, e.name))
      : e.name.endsWith('.html')
        ? [join(dir, e.name)]
        : [],
  );
}

function main(): void {
  const site = join(work, 'site');
  etapa('Copiando a árvore de trabalho');
  limpar(site);
  limpar(join(work, 'DOCS'));
  copiar(join(repo, 'site'), site, copiarSite);
  if (existsSync(join(repo, 'DOCS'))) copiar(join(repo, 'DOCS'), join(work, 'DOCS'), copiarDocs);

  const rascunhos: InfoPrevia['rascunhos'] = [];
  const arquivos: string[] = []; // caminho de cada rascunho (paralelo a `rascunhos`)
  for (const rel of caminhos) {
    const md = join(repo, 'site/proximos-artigos', `${rel}.md`);
    if (!existsSync(md)) throw new Error(`Rascunho não encontrado: proximos-artigos/${rel}.md`);
    const texto = readFileSync(md, 'utf8');
    const slug = slugDoRascunho(texto, rel); // o mesmo slug do novo-artigo (linha **Slug:**)
    const destino = join(site, 'proximos-artigos', `${rel}.md`);
    mkdirSync(dirname(destino), { recursive: true });
    cpSync(md, destino);
    arquivos.push(rel);
    // A pasta -exemplos fica ao lado do .md (mesma subpasta).
    const ex = join(repo, 'site/proximos-artigos', `${rel}-exemplos`);
    if (existsSync(ex)) {
      copiar(ex, join(site, 'proximos-artigos', `${rel}-exemplos`), () => true);
      // Como na publicação: img/ -> public/assets/artigos/<slug>/, o resto -> DOCS/exemplos/<slug>/.
      if (existsSync(join(ex, 'img')))
        copiar(join(ex, 'img'), join(site, 'public/assets/artigos', slug), () => true);
      copiar(
        ex,
        join(work, 'DOCS/exemplos', slug),
        (rel) => rel !== 'img' && !rel.startsWith('img/'),
      );
    }
    rascunhos.push({
      slug,
      titulo: tituloDe(texto, slug),
      rota: rotaArtigo(slug),
    });
  }

  // node_modules fica num volume; só reinstala quando o package-lock muda.
  etapa('Dependências');
  const lock = createHash('sha256')
    .update(readFileSync(join(site, 'package-lock.json')))
    .update(process.version + ' dev-v2')
    .digest('hex');
  const marca = join(site, 'node_modules/.preview-lock');
  if (existsSync(marca) && readFileSync(marca, 'utf8') === lock)
    console.log('node_modules em cache (package-lock igual).');
  else {
    rodar('npm', ['ci', '--include=dev', '--ignore-scripts', '--no-audit', '--no-fund'], site);
    writeFileSync(marca, lock);
  }

  for (const [i, s] of rascunhos.entries()) {
    etapa(`novo-artigo ${s.slug} (na cópia)`);
    rodar(
      'node',
      ['scripts/new-article.mjs', '--from', `proximos-artigos/${arquivos[i]}.md`],
      site,
    );
  }

  etapa('Build de produção');
  rodar('npm', ['run', 'build'], site);

  etapa('Banner e noindex');
  const dist = join(site, 'dist/site/browser');
  if (!existsSync(join(dist, 'index.html'))) throw new Error(`Build sem ${dist}/index.html.`);
  const info: InfoPrevia = { geradoEm: new Date().toISOString(), duracaoSegundos: 0, rascunhos };
  for (const f of htmls(dist)) writeFileSync(f, injetarBanner(readFileSync(f, 'utf8'), info));

  etapa('Publicando');
  info.duracaoSegundos = Math.round((Date.now() - inicio) / 1000);
  writeFileSync(join(dist, 'preview.json'), JSON.stringify(info));
  mkdirSync(out, { recursive: true });
  const nova = join(out, 'nova');
  rmSync(nova, { recursive: true, force: true });
  cpSync(dist, nova, { recursive: true });
  rmSync(join(out, 'atual'), { recursive: true, force: true });
  renameSync(nova, join(out, 'atual'));
  console.log(
    `Prévia pronta em ${info.duracaoSegundos}s. Rascunhos: ${rascunhos.map((r) => r.slug).join(', ') || '(nenhum)'}`,
  );
}

try {
  main();
} catch (e) {
  console.error(`Erro: ${(e as Error).message}`);
  process.exitCode = 1;
}
