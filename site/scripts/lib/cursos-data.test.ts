import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { lerCursos, parseCurso } from './cursos-data.mjs';
import { cursos } from '../../src/app/data/cursos';
import { rotasDePrerender } from '../gen-prerender.mjs';

const SITE_ROOT = resolve(import.meta.dirname, '../..');

describe('cursos-data', () => {
  it('lê path, título e lições publicadas', () => {
    const c = parseCurso(`export const x = {
  slug: 'x',
  path: '/cursos/x',
  titulo: 'Curso d\\'x',
  resumo:
    'Resumo.',
  modulos: [{ lessons: [
    { code: 'M0.1', title: 'A', slug: 'a', status: 'published', blurb: '' },
    { code: 'M0.2', title: 'B', slug: 'b', status: 'planned', blurb: '' },
  ] }],
};`);
    expect(c?.path).toBe('/cursos/x');
    expect(c?.titulo).toBe("Curso d'x");
    expect(c?.resumo).toBe('Resumo.');
    expect([...(c?.licoesPublicadas ?? [])]).toEqual(['a']);
  });

  it('ignora arquivo sem path', () => {
    expect(parseCurso("export const a = 1;")).toBeUndefined();
  });

  it('bate com o registro real de cursos', () => {
    const lidos = lerCursos(SITE_ROOT);
    expect(lidos.map((c) => c.path).sort()).toEqual(cursos.map((c) => c.path).sort());
    for (const curso of cursos) {
      const lido = lidos.find((c) => c.path === curso.path);
      const publicadas = curso.modulos
        .flatMap((m) => m.lessons)
        .filter((l) => l.status === 'published')
        .map((l) => l.slug);
      expect([...(lido?.licoesPublicadas ?? [])].sort()).toEqual(publicadas.sort());
      expect(lido?.titulo).toBe(curso.titulo);
    }
  });

  it('toda página de curso e /cursos entram no prerender', () => {
    const rotas = rotasDePrerender([]);
    expect(rotas).toContain('/cursos');
    for (const c of cursos) expect(rotas).toContain(c.path);
  });
});
