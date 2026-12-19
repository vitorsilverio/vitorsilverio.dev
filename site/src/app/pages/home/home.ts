import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { articles } from '../../data/articles';
import { formatPtDate } from '../../shared/date.util';
import { SeoService } from '../../shared/seo.service';
import { cursos } from '../../data/cursos';
import { CursoCard } from '../../shared/course/curso-card';
import { textoPuro } from '../../shared/prose/prose.util';

@Component({
  imports: [RouterLink, CursoCard],
  selector: 'app-home',
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  private readonly seo = inject(SeoService);
  private readonly allArticles = articles;

  protected readonly recentArticles = computed(() =>
    [...this.allArticles].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3),
  );

  protected readonly formattedDate = (iso: string): string => formatPtDate(iso, 'short');

  protected readonly cursos = cursos;

  /** O card nunca mostra markdown cru, mesmo que o excerpt traga. */
  protected readonly resumoDe = (a: { excerpt: string }): string => textoPuro(a.excerpt);

  constructor() {
    this.seo.set({
      title: 'Início',
      description:
        'Site pessoal de Vítor Silvério: projetos, currículo e artigos sobre ARM, emulação e tecnologia, escritos com ajuda de IA.',
      url: '/',
    });
  }
}
