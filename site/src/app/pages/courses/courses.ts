import { Component, inject } from '@angular/core';
import { cursos } from '../../data/cursos';
import { CursoCard } from '../../shared/course/curso-card';
import { SeoService } from '../../shared/seo.service';

/** Índice dos cursos do site (/cursos). */
@Component({
  selector: 'app-courses',
  imports: [CursoCard],
  template: `
    <section class="page">
      <div class="container">
        <header class="page-header">
          <h1 tabindex="-1">Cursos</h1>
          <p>
            Trilhas de estudo sobre o que eu estou aprendendo, uma lição por vez. Cada lição é um
            artigo que pode ser lido sozinho, com exemplos, glossário e referências.
          </p>
        </header>
        <ul class="lista">
          @for (c of cursos; track c.slug) {
            <li><app-curso-card [curso]="c" /></li>
          }
        </ul>
      </div>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }
    .lista {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 1.25rem;
    }
  `,
})
export class Courses {
  protected readonly cursos = cursos;

  constructor() {
    inject(SeoService).set({
      title: 'Cursos',
      description:
        'Cursos de Vítor Silvério: trilhas de estudo com lições independentes, exemplos e referências conferidas.',
      url: '/cursos',
    });
  }
}
