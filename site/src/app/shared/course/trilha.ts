import type { CourseLesson, CourseModule, Curso } from '../../data/course';
import { cursos as todosOsCursos } from '../../data/cursos';

export interface PosicaoNaTrilha {
  readonly curso: Curso;
  /** Número da lição no curso, a partir de 1. */
  readonly numero: number;
  readonly total: number;
  readonly modulo: CourseModule;
  readonly licao: CourseLesson;
  /** Próxima lição do curso (publicada ou ainda planejada), se houver. */
  readonly proxima?: CourseLesson;
  readonly moduloProxima?: CourseModule;
}

/**
 * Onde um artigo está nos cursos do site. `undefined` para artigos que não são
 * lição publicada de nenhum curso (ex.: Angular, boas-vindas).
 */
export function posicaoNaTrilha(
  slug: string | undefined,
  cursos: readonly Curso[] = todosOsCursos,
): PosicaoNaTrilha | undefined {
  if (!slug) return undefined;
  for (const curso of cursos) {
    const plana = curso.modulos.flatMap((modulo) =>
      modulo.lessons.map((licao) => ({ modulo, licao })),
    );
    const i = plana.findIndex((p) => p.licao.slug === slug && p.licao.status === 'published');
    if (i < 0) continue;
    const prox = plana[i + 1];
    return {
      curso,
      numero: i + 1,
      total: plana.length,
      modulo: plana[i].modulo,
      licao: plana[i].licao,
      proxima: prox?.licao,
      moduloProxima: prox?.modulo,
    };
  }
  return undefined;
}

export interface ResumoDoCurso {
  readonly publicadas: number;
  readonly total: number;
  readonly primeira?: CourseLesson;
  readonly ultima?: CourseLesson;
}

/** Progresso de um curso, para os cards da home, de /cursos e para a página do curso. */
export function resumoDaTrilha(curso: Curso): ResumoDoCurso {
  const todas = curso.modulos.flatMap((m) => m.lessons);
  const publicadas = todas.filter((l) => l.status === 'published');
  return {
    publicadas: publicadas.length,
    total: todas.length,
    primeira: publicadas[0],
    ultima: publicadas[publicadas.length - 1],
  };
}
