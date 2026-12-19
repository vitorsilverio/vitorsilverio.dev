import { Component, ElementRef, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { cursoArm, type Curso } from '../../data/course';
import { cursoPorSlug } from '../../data/cursos';
import { resumoDaTrilha } from '../../shared/course/trilha';
import { SeoService } from '../../shared/seo.service';

/** Página de um curso. O slug vem do `data.curso` da rota (ver `cursos` em app.routes.ts). */
@Component({
  imports: [RouterLink],
  selector: 'app-course',
  templateUrl: './course.html',
  styleUrl: './course.css',
})
export class Course {
  private readonly seo = inject(SeoService);
  private readonly host = inject(ElementRef);

  /** Ligado pelo `withComponentInputBinding` ao `data.curso` da rota. */
  readonly curso = input<string>(cursoArm.slug);

  protected readonly c = computed<Curso>(() => cursoPorSlug(this.curso()) ?? cursoArm);
  protected readonly resumo = computed(() => resumoDaTrilha(this.c()));

  constructor() {
    effect(() => {
      const c = this.c();
      this.seo.set({ title: c.tituloCurto, description: c.seoDescricao, url: c.path });

      const host = this.host.nativeElement as HTMLElement;
      this.seo.setJsonLd(
        'ld-course',
        {
          '@context': 'https://schema.org',
          '@type': 'Course',
          name: c.titulo,
          description: c.jsonLdDescricao,
          inLanguage: 'pt-BR',
          isAccessibleForFree: true,
          url: `https://vitorsilverio.dev${c.path}/`,
          about: c.sobre,
          provider: {
            '@type': 'Person',
            name: 'Vítor Silvério',
            url: 'https://vitorsilverio.dev/',
          },
          hasPart: c.modulos.flatMap((mod) =>
            mod.lessons
              .filter((l) => l.status === 'published')
              .map((l) => ({
                '@type': 'LearningResource',
                name: l.title,
                url: `https://vitorsilverio.dev/artigos/${l.slug}/`,
              })),
          ),
        },
        host,
      );
    });
  }
}
