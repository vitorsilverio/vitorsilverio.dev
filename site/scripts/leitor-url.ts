// Mostra a URL (e o QR) do leitor que roda no Docker, perguntando o IP ao nó do Tailscale.
// Uso (em site/): npm run leitor:url
import { execFileSync } from 'node:child_process';
import { ehIpTailscale } from './lib/leitor.ts';
import { qrParaTerminal } from './lib/qr.ts';

try {
  const saida = execFileSync(
    'docker',
    ['compose', '-f', 'docker/leitor/docker-compose.yml', 'exec', '-T', 'tailscale', 'tailscale', 'ip', '-4'],
    { encoding: 'utf8', timeout: 20000, stdio: ['ignore', 'pipe', 'pipe'] },
  );
  const ip = saida.split(/\r?\n/).map((l) => l.trim()).find(ehIpTailscale);
  if (!ip) throw new Error(`Resposta inesperada do Tailscale: ${saida.trim() || '(vazia)'}`);
  const url = `http://${ip}:4400/`;
  console.log(`${url}\n\n${qrParaTerminal(url)}\n`);
} catch (e) {
  console.error(
    'Não consegui obter o IP do Tailscale do contêiner. Ele está no ar e logado?\n' +
      '  npm run leitor:docker   e depois   docker compose -f docker/leitor/docker-compose.yml logs tailscale\n' +
      `Detalhe: ${(e as Error).message.split('\n')[0]}`,
  );
  process.exitCode = 1;
}
