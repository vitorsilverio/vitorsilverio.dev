import { cursoArm, type Curso } from './course';
import { cursoLegislacaoTi } from './cursos/legislacao-ti';

/**
 * Todos os cursos do site, na ordem em que aparecem em /cursos e na home.
 * Curso novo: criar `src/app/data/cursos/<slug>.ts` exportando um `Curso` e
 * acrescentá-lo aqui. Rota, prerender, sitemap, menu e teste de a11y saem daqui.
 */
export const cursos: readonly Curso[] = [cursoArm, cursoLegislacaoTi];

export function cursoPorSlug(slug: string): Curso | undefined {
  return cursos.find((c) => c.slug === slug);
}
