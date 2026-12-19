// Servidor estático da prévia do site (roda no contêiner "preview", na rede do tailscale; porta 4500).
// Serve o build pré-renderizado de PREVIEW_ROOT (padrão /out/atual) como o GitHub Pages: arquivo,
// <p>.html, <p>/index.html; o resto cai no index.csr.html (rota resolvida no navegador) com status 404.
// Somente GET/HEAD, caminho validado, no-store, X-Robots-Tag: noindex. Lê do disco a cada pedido:
// um build novo aparece sem reiniciar. Variáveis: PREVIEW_ROOT, PREVIEW_PORTA.
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { candidatos, tipoMime } from './lib/preview.ts';

const raiz = resolve(process.env.PREVIEW_ROOT ?? '/out/atual');
const porta = Number(process.env.PREVIEW_PORTA ?? 4500);

function arquivo(rel: string): string | null {
  const p = resolve(raiz, rel);
  if (p !== raiz && !p.startsWith(raiz + sep)) return null;
  try {
    return statSync(p).isFile() ? p : null;
  } catch {
    return null;
  }
}

const servidor = createServer((req, res) => {
  const cab = {
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex, nofollow',
    'X-Content-Type-Options': 'nosniff',
  };
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { ...cab, Allow: 'GET, HEAD' });
    return void res.end();
  }
  const cands = candidatos(new URL(req.url ?? '/', 'http://x').pathname);
  if (!cands) {
    res.writeHead(400, cab);
    return void res.end('Caminho inválido');
  }
  if (!arquivo('index.html')) {
    res.writeHead(503, { ...cab, 'Content-Type': 'text/plain; charset=utf-8' });
    return void res.end('Ainda não há prévia gerada. Rode: npm run preview:docker');
  }
  let alvo: string | null = null;
  for (const c of cands) if ((alvo = arquivo(c))) break;
  let status = 200;
  if (!alvo) {
    alvo = arquivo('index.csr.html') ?? arquivo('index.html');
    status = 404;
  }
  if (!alvo) {
    res.writeHead(404, cab);
    return void res.end();
  }
  res.writeHead(status, {
    ...cab,
    'Content-Type': tipoMime(alvo),
    'Content-Length': statSync(alvo).size,
  });
  if (req.method === 'HEAD') return void res.end();
  createReadStream(alvo)
    .on('error', () => res.destroy())
    .pipe(res);
});
servidor.on('error', (e) => {
  console.error(`Falha ao subir: ${e.message}`);
  process.exitCode = 1;
});
servidor.listen(porta, '0.0.0.0', () => console.log(`Prévia em :${porta} servindo ${raiz}`));
