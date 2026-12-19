// Prévia do site ANTES de publicar (inclui rascunhos), servida só na tailnet, na porta 4500 do nó
// do leitor (http://<IP do Tailscale>:4500/). Roda no Docker; o repositório é montado somente leitura
// e o build acontece numa cópia descartável: nada vai para o git nem para o site publicado.
// Uso (em site/):
//   npm run preview:docker                          prévia do estado atual da árvore de trabalho
//   npm run preview:docker -- <slug|arquivo.md> ... + esses rascunhos de proximos-artigos/ (novo-artigo na cópia)
//   npm run preview:docker -- --origem ../outro-worktree/site <slug>   usa o site/ (e o DOCS/ irmão) de OUTRA
//                                                    árvore, sempre somente leitura, no lugar da atual
//   npm run preview:docker -- --dry-run ...         só lista os comandos
// Requer o tailscale do leitor no ar (npm run leitor:docker). Cada página leva a faixa "PRÉVIA".
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ehIpTailscale, passosDocker } from './lib/leitor.ts';
import {
  ambienteOrigem,
  interpretarArgs,
  resolverRascunho,
  rotaArtigo,
  slugDoRascunho,
} from './lib/preview.ts';
import { qrParaTerminal } from './lib/qr.ts';

/** Rascunhos (.md) de proximos-artigos/, recursivo, como caminhos relativos sem `.md`. */
function listarRascunhos(dir: string, prefixo = ''): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? e.name.endsWith('-exemplos')
        ? []
        : listarRascunhos(resolve(dir, e.name), `${prefixo}${e.name}/`)
      : e.name.endsWith('.md')
        ? [`${prefixo}${e.name.slice(0, -3)}`]
        : [],
  );
}

const COMPOSE = ['compose', '-f', 'docker/leitor/docker-compose.yml'];

try {
  const { rascunhos: pedidos, dryRun, origem } = interpretarArgs(process.argv.slice(2));
  const raiz = origem ? resolve(origem) : resolve('.');
  if (origem && !existsSync(resolve(raiz, 'package.json')))
    throw new Error(`--origem: ${raiz} não parece uma pasta site/ (sem package.json).`);
  const env = origem ? { ...process.env, ...ambienteOrigem(raiz) } : process.env;
  if (origem) console.log(`Origem: ${raiz} (somente leitura)`);
  const existentes = listarRascunhos(resolve(raiz, 'proximos-artigos'));
  const rascunhos = [...new Set(pedidos.map((p) => resolverRascunho(p, existentes)))];
  const slugs = rascunhos.map((r) =>
    slugDoRascunho(readFileSync(resolve(raiz, 'proximos-artigos', `${r}.md`), 'utf8'), r),
  );
  const passos: { titulo: string; args: string[] }[] = [
    { titulo: 'Imagem da prévia', args: [...COMPOSE, 'build', 'preview'] },
    {
      titulo: `Construindo a prévia (${rascunhos.join(', ') || 'sem rascunhos'})`,
      args: [
        ...COMPOSE,
        'run',
        '--rm',
        '--no-deps',
        '-e',
        `PREVIEW_DRAFTS=${rascunhos.join(',')}`,
        'construtor',
      ],
    },
    {
      titulo: 'Subindo o servidor da prévia',
      args: [...COMPOSE, 'up', '-d', '--no-deps', '--force-recreate', 'preview'],
    },
  ];
  const t0 = Date.now();
  for (const p of passos) {
    console.log(`\n> ${p.titulo}`);
    if (dryRun) {
      console.log(`  docker ${p.args.join(' ')}`);
      continue;
    }
    const r = spawnSync('docker', p.args, { stdio: 'inherit', env });
    if (r.status !== 0) throw new Error(`"${p.titulo}" falhou (código ${r.status ?? 'sinal'}).`);
  }
  if (!dryRun) {
    const r = spawnSync('docker', passosDocker.ip, { encoding: 'utf8', timeout: 20000 });
    const ip = (r.stdout ?? '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find(ehIpTailscale);
    if (!ip)
      throw new Error('Não obtive o IP do Tailscale. O leitor está no ar? npm run leitor:docker');
    const url = `http://${ip}:4500/`;
    console.log(
      `\nPrévia pronta em ${Math.round((Date.now() - t0) / 1000)}s (inclui build e imagem).\n${url}`,
    );
    for (const s of slugs) console.log(`${url.slice(0, -1)}${rotaArtigo(s)}`);
    console.log(`\n${qrParaTerminal(url)}\n`);
  }
} catch (e) {
  console.error(`Erro: ${(e as Error).message}`);
  process.exitCode = 1;
}
