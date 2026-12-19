// Migração idempotente: nos posts publicados, troca o espaço entre duas tags inline
// (`</strong> <em>`) por `&ngsp;`, que o Angular não apaga. Sem isso, o compilador
// remove o nó de texto só com espaço e as palavras saem grudadas ("Decompilaçãomatching").
// Só markup; o texto dos artigos não muda. O gerador já faz o mesmo nos posts novos.
//
//   node scripts/espacos-posts.mjs [--dry-run] [slug.ts ...]
import { fileURLToPath } from 'node:url';
import { dirname, resolve, basename } from 'node:path';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { preservaEspacosInline } from './lib/espacos.mjs';

const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const pedidos = args.filter((a) => !a.startsWith('--')).map((a) => basename(a, '.ts') + '.ts');
const POSTS_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../src/app/pages/article-detail/posts',
);

const arquivos = readdirSync(POSTS_DIR)
  .filter((n) => n.endsWith('.ts'))
  .filter((n) => !pedidos.length || pedidos.includes(n));

let totalArquivos = 0;
let totalTrocas = 0;

for (const file of arquivos) {
  const path = resolve(POSTS_DIR, file);
  const antes = readFileSync(path, 'utf8');
  const depois = preservaEspacosInline(antes);
  if (depois === antes) continue;
  const trocas = (depois.match(/&ngsp;/g) ?? []).length - (antes.match(/&ngsp;/g) ?? []).length;
  totalArquivos++;
  totalTrocas += trocas;
  console.log(`${DRY_RUN ? '(dry-run) ' : ''}${file}: ${trocas} espaço(s)`);
  if (!DRY_RUN) writeFileSync(path, depois);
}

console.log(`\n${totalTrocas} espaço(s) em ${totalArquivos} post(s)${DRY_RUN ? ' — nada gravado' : ''}.`);
