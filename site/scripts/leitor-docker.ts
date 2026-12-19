// Sobe (ou faz o login do) leitor no Docker com nó próprio do Tailscale.
// Uso (em site/):
//   npm run leitor:docker            build + sobe o tailscale e SEMPRE recria o leitor depois dele
//   npm run leitor:login             primeiro login sem TS_AUTHKEY: para a pilha, roda um tailscaled
//                                    avulso (mesmo volume) que mostra a URL de login e espera sem
//                                    timeout, sobe tudo e mostra URL+QR do leitor
//   npm run leitor:docker -- --dry-run   só lista os comandos
// A identidade do nó fica no volume "tailscale"; TS_AUTHKEY só vale para o primeiro login.
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { passosDocker } from './lib/leitor.ts';
import type { PassoDocker } from './lib/leitor.ts';

const { values } = parseArgs({ options: { login: { type: 'boolean' }, 'dry-run': { type: 'boolean' } } });

/** Espera o nó ter IP (até ~60 s); o login avulso já gravou a identidade no volume. */
function esperarIp(): boolean {
  for (let i = 0; i < 30; i++) {
    const r = spawnSync('docker', passosDocker.ip, { encoding: 'utf8', timeout: 10000 });
    if (r.status === 0 && r.stdout.trim()) return true;
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2000);
  }
  return false;
}

function executar(passo: PassoDocker): void {
  console.log(`\n> ${passo.titulo}`);
  if (values['dry-run']) return void console.log(`  docker ${passo.args.join(' ')}`);
  const r = spawnSync('docker', passo.args, { stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`"${passo.titulo}" falhou (código ${r.status ?? 'sinal'}).`);
}

try {
  for (const passo of passosDocker.sequencia(values.login === true)) executar(passo);
  if (!values['dry-run']) {
    if (!esperarIp()) throw new Error('O Tailscale não obteve IP. Veja: docker compose -f docker/leitor/docker-compose.yml logs tailscale');
    spawnSync(process.execPath, ['--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', 'scripts/leitor-url.ts'], { stdio: 'inherit' });
  }
} catch (e) {
  console.error(`Erro: ${(e as Error).message}`);
  process.exitCode = 1;
}
