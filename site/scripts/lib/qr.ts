// Gerador mínimo de QR Code (modo byte, correção L, versões 1 a 6) para imprimir no terminal.
// Suficiente para URLs de até 134 bytes; mais que isso lança erro.

const DADOS: Record<number, number> = { 1: 19, 2: 34, 3: 55, 4: 80, 5: 108, 6: 136 };
const EC_BLOCO: Record<number, number> = { 1: 7, 2: 10, 3: 15, 4: 20, 5: 26, 6: 18 };
const BLOCOS: Record<number, number> = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 2 };
const ALINHAMENTO: Record<number, number[]> = {
  1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34],
};

function multGf(x: number, y: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}

function divisor(grau: number): number[] {
  const r: number[] = new Array(grau).fill(0);
  r[grau - 1] = 1;
  let raiz = 1;
  for (let i = 0; i < grau; i++) {
    for (let j = 0; j < r.length; j++) {
      r[j] = multGf(r[j], raiz);
      if (j + 1 < r.length) r[j] ^= r[j + 1];
    }
    raiz = multGf(raiz, 2);
  }
  return r;
}

function resto(dados: number[], div: number[]): number[] {
  const r: number[] = new Array(div.length).fill(0);
  for (const b of dados) {
    const f = b ^ (r.shift() as number);
    r.push(0);
    div.forEach((c, i) => (r[i] ^= multGf(c, f)));
  }
  return r;
}

/** Devolve a matriz de módulos (true = escuro) do QR para o texto, em UTF-8. */
export function gerarQr(texto: string): boolean[][] {
  const bytes = [...new TextEncoder().encode(texto)];
  let versao = 0;
  for (let v = 1; v <= 6; v++) {
    if (4 + 8 + bytes.length * 8 <= DADOS[v] * 8) {
      versao = v;
      break;
    }
  }
  if (!versao) throw new Error('Texto longo demais para o QR embutido (máx. 134 bytes).');

  const bits: number[] = [];
  const pus = (val: number, n: number) => {
    for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  pus(0b0100, 4);
  pus(bytes.length, 8);
  bytes.forEach((b) => pus(b, 8));
  const cap = DADOS[versao] * 8;
  pus(0, Math.min(4, cap - bits.length));
  while (bits.length % 8) bits.push(0);
  for (let pad = 0xec; bits.length < cap; pad ^= 0xec ^ 0x11) pus(pad, 8);
  const dados: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    dados.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  }

  // Blocos + Reed-Solomon, intercalados.
  const nb = BLOCOS[versao];
  const tam = DADOS[versao] / nb;
  const div = divisor(EC_BLOCO[versao]);
  const blocos = Array.from({ length: nb }, (_, i) => dados.slice(i * tam, (i + 1) * tam));
  const ecs = blocos.map((b) => resto(b, div));
  const todos: number[] = [];
  for (let i = 0; i < tam; i++) blocos.forEach((b) => todos.push(b[i]));
  for (let i = 0; i < EC_BLOCO[versao]; i++) ecs.forEach((e) => todos.push(e[i]));

  const n = versao * 4 + 17;
  const mod: boolean[][] = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  const fn: boolean[][] = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  const setFn = (x: number, y: number, v: boolean) => {
    mod[y][x] = v;
    fn[y][x] = true;
  };
  for (let i = 0; i < n; i++) {
    setFn(6, i, i % 2 === 0);
    setFn(i, 6, i % 2 === 0);
  }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || y < 0 || x >= n || y >= n) continue;
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        setFn(x, y, d !== 2 && d !== 4);
      }
    }
  }
  const pos = ALINHAMENTO[versao];
  for (let a = 0; a < pos.length; a++) {
    for (let b = 0; b < pos.length; b++) {
      const ultimo = pos.length - 1;
      if ((a === 0 && b === 0) || (a === 0 && b === ultimo) || (a === ultimo && b === 0)) continue;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          setFn(pos[a] + dx, pos[b] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    }
  }
  const formato = (mascara: number) => {
    const d = (1 << 3) | mascara; // nível L = 01
    let r = d;
    for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const f = ((d << 10) | r) ^ 0x5412;
    const bit = (i: number) => ((f >>> i) & 1) !== 0;
    for (let i = 0; i <= 5; i++) setFn(8, i, bit(i));
    setFn(8, 7, bit(6));
    setFn(8, 8, bit(7));
    setFn(7, 8, bit(8));
    for (let i = 9; i < 15; i++) setFn(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) setFn(n - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) setFn(8, n - 15 + i, bit(i));
    setFn(8, n - 8, true);
  };
  formato(0); // reserva as áreas antes de posicionar os dados

  let i = 0;
  for (let dir = n - 1; dir >= 1; dir -= 2) {
    if (dir === 6) dir = 5;
    for (let vert = 0; vert < n; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = dir - j;
        const y = ((dir + 1) & 2) === 0 ? n - 1 - vert : vert;
        if (!fn[y][x] && i < todos.length * 8) {
          mod[y][x] = ((todos[i >>> 3] >>> (7 - (i & 7))) & 1) !== 0;
          i++;
        }
      }
    }
  }

  const mascaras: ((x: number, y: number) => boolean)[] = [
    (x, y) => (x + y) % 2 === 0,
    (_x, y) => y % 2 === 0,
    (x) => x % 3 === 0,
    (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
    (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
  ];
  const base = mod.map((l) => [...l]);
  let melhor = -1;
  let melhorPena = Infinity;
  for (let m = 0; m < 8; m++) {
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) mod[y][x] = base[y][x] !== (!fn[y][x] && mascaras[m](x, y));
    }
    formato(m);
    const p = penalidade(mod);
    if (p < melhorPena) {
      melhorPena = p;
      melhor = m;
    }
  }
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) mod[y][x] = base[y][x] !== (!fn[y][x] && mascaras[melhor](x, y));
  }
  formato(melhor);
  return mod;
}

// Penalidade simplificada (sequências de 5+ iguais, blocos 2x2, equilíbrio de escuros).
function penalidade(m: boolean[][]): number {
  const n = m.length;
  let p = 0;
  for (let y = 0; y < n; y++) {
    for (const horizontal of [true, false]) {
      let run = 1;
      for (let k = 1; k < n; k++) {
        const a = horizontal ? m[y][k] : m[k][y];
        const b = horizontal ? m[y][k - 1] : m[k - 1][y];
        run = a === b ? run + 1 : 1;
        if (run === 5) p += 3;
        else if (run > 5) p += 1;
      }
    }
  }
  let escuros = 0;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (m[y][x]) escuros++;
      if (x + 1 < n && y + 1 < n && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
    }
  }
  p += Math.floor(Math.abs((escuros * 20) / (n * n) - 10)) * 10;
  return p;
}

/** QR em texto com meios-blocos (2 linhas por caractere), com borda de 2 módulos. Fundo claro. */
export function qrParaTerminal(texto: string): string {
  const m = gerarQr(texto);
  const q = 2;
  const n = m.length + q * 2;
  const escuro = (x: number, y: number) => m[y - q]?.[x - q] === true;
  const linhas: string[] = [];
  for (let y = 0; y < n; y += 2) {
    let l = '';
    for (let x = 0; x < n; x++) {
      const c = escuro(x, y);
      const b = escuro(x, y + 1);
      // Fundo branco, módulos escuros: caractere cheio = branco.
      l += !c && !b ? '█' : !c && b ? '▀' : c && !b ? '▄' : ' ';
    }
    linhas.push(l);
  }
  return linhas.join('\n');
}
