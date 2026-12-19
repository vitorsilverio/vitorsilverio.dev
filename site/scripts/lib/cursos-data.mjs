// Lê os cursos (src/app/data/course.ts e src/app/data/cursos/*.ts) por regex, para os
// scripts de build em .mjs que não importam TypeScript. Cada arquivo é um curso: o
// primeiro `path: '/...'` é a URL da página e as lições publicadas são os pares
// `slug: '...', status: 'published'`. O teste cursos-data.test.ts confere contra o
// registro real (src/app/data/cursos.ts).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const str = (campo) => new RegExp(`${campo}:\\s*'((?:[^'\\\\]|\\\\.)*)'`);
const des = (s) => s?.replace(/\\'/g, "'");

/** Um curso a partir do código-fonte do arquivo. `undefined` se não houver `path`. */
export function parseCurso(src) {
  const path = src.match(/^\s*path:\s*'(\/[^']*)'/m)?.[1];
  if (!path) return undefined;
  return {
    path,
    titulo: des(src.match(str('titulo'))?.[1]),
    resumo: des(src.match(str('resumo'))?.[1]),
    licoesPublicadas: new Set(
      [...src.matchAll(/slug:\s*'([^']+)',\s*status:\s*'published'/g)].map((m) => m[1]),
    ),
  };
}

/** Arquivos de curso do site, na ordem: ARM primeiro, depois cursos/ em ordem alfabética. */
export function arquivosDeCursos(siteRoot) {
  const dir = resolve(siteRoot, 'src/app/data/cursos');
  const outros = existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => f.endsWith('.ts') && !f.endsWith('.spec.ts'))
        .sort()
        .map((f) => resolve(dir, f))
    : [];
  return [resolve(siteRoot, 'src/app/data/course.ts'), ...outros];
}

export function lerCursos(siteRoot) {
  return arquivosDeCursos(siteRoot)
    .map((f) => parseCurso(readFileSync(f, 'utf8')))
    .filter(Boolean);
}
