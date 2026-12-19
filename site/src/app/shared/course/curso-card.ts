import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Curso } from '../../data/course';
import { resumoDaTrilha } from './trilha';

/** Card de um curso com o progresso e os atalhos "Ver o curso" e "Começar pela lição 1". */
@Component({
  selector: 'app-curso-card',
  imports: [RouterLink],
  template: `
    <div class="card curso-card">
      <div class="curso-texto">
        <h2 [id]="tituloId()">{{ curso().titulo }}</h2>
        <p class="muted">{{ curso().resumo }}</p>
        <p class="curso-prog">
          <progress
            class="curso-barra"
            [value]="resumo().publicadas"
            [max]="resumo().total"
            [attr.aria-label]="'Lições publicadas: ' + curso().titulo"
          ></progress>
          <span>{{ resumo().publicadas }} de {{ resumo().total }} lições publicadas</span>
        </p>
      </div>
      <div class="actions">
        <a class="btn btn-primary" [routerLink]="curso().path" [attr.aria-describedby]="tituloId()"
          >Ver o curso</a
        >
        @if (resumo().primeira; as p) {
          <a class="btn btn-ghost" [routerLink]="['/artigos', p.slug]" [attr.aria-describedby]="tituloId()"
            >Começar pela lição 1</a
          >
        }
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .curso-card {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1.25rem 2rem;
      border-left: 4px solid var(--accent);
      background: color-mix(in srgb, var(--accent) 6%, var(--surface));
    }
    .curso-texto {
      flex: 1 1 22rem;
      min-width: 0;
    }
    .curso-texto h2 {
      margin: 0 0 0.4rem;
      font-size: 1.5rem;
    }
    .curso-texto p {
      max-width: 60ch;
    }
    .curso-prog {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem 0.9rem;
      margin: 0.9rem 0 0;
      font-size: 0.95rem;
      font-weight: 600;
    }
    .curso-barra {
      width: min(100%, 14rem);
      height: 0.6rem;
      accent-color: var(--accent);
    }
  `,
})
export class CursoCard {
  readonly curso = input.required<Curso>();
  protected readonly resumo = computed(() => resumoDaTrilha(this.curso()));
  protected readonly tituloId = computed(() => `curso-${this.curso().slug}`);
}
