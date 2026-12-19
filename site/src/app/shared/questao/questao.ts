import { DOCUMENT } from '@angular/common';
import {
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { QuestaoStorage } from './questao-storage';

interface Opcao {
  valor: string;
  /** Marcador exibido: "(A)" ou "Certo". */
  marcador: string;
  /** Nome falado/escrito no resultado: "(B)" ou "Certo". */
  nome: string;
  html: string;
}

/** Hash curto e estável (djb2) do texto, em base 36. */
function hashCurto(texto: string): string {
  let h = 5381;
  for (let i = 0; i < texto.length; i++) h = ((h << 5) + h + texto.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

let proximoId = 0;

/**
 * Questão de prova no formato da banca. O gerador de artigos (`scripts/lib/questao.mjs`)
 * escreve o enunciado, a lista ordenada de alternativas (uma por linha) e o comentário; este
 * componente só os projeta, desenha a moldura e esconde a resposta num `<details>` nativo
 * (funciona sem JavaScript, no HTML pré-renderizado, com teclado e leitor de tela):
 *
 * ```html
 * <app-questao rotulo="Item 3 · múltipla escolha" tipo="multipla" resposta="E" autoria="propria">
 *   <div class="q-enunciado"><p>Enunciado.</p></div>
 *   <ol class="q-alternativas"><li>soberania</li><li>cidadania</li></ol>
 *   <div class="q-comentario"><p>Comentário.</p></div>
 * </app-questao>
 * ```
 *
 * Em `certo-errado` não há lista projetada: as opções "Certo" e "Errado" vêm do componente.
 *
 * Interatividade: o HTML pré-renderizado traz a lista estática. Depois do boot no navegador
 * (`afterNextRender`) ela é trocada por um grupo de radios nativos com a mesma aparência e a
 * mesma altura (sem salto de layout). Marcar uma opção mostra o resultado em texto, abre o
 * comentário e grava a escolha no localStorage (`QuestaoStorage`, 30 dias).
 */
@Component({
  selector: 'app-questao',
  templateUrl: './questao.html',
  styleUrl: './questao.css',
  host: { 'data-glossario': 'nao' },
})
export class Questao {
  /** Identificação: "Item 3 · múltipla escolha" ou "Cebraspe 2024 · TCE-PR". */
  readonly rotulo = input.required<string>();
  readonly tipo = input<'multipla' | 'certo-errado'>('multipla');
  /** Letra (A–E) ou `certo`/`errado`. */
  readonly resposta = input.required<string>();
  /** Link da questão original (só para questão real). */
  readonly fonte = input<string>('');
  readonly autoria = input<'propria' | ''>('');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly doc = inject(DOCUMENT);
  private readonly storage = inject(QuestaoStorage);
  private readonly detalhes = viewChild<ElementRef<HTMLDetailsElement>>('detalhes');
  private readonly radios = viewChildren<ElementRef<HTMLInputElement>>('radio');

  private readonly n = ++proximoId;
  protected readonly idRotulo = `questao-${this.n}`;
  protected readonly idEnunciado = `questao-enun-${this.n}`;
  protected readonly nomeGrupo = `questao-grupo-${this.n}`;

  /** `true` só depois do boot no navegador: troca a lista estática pelos radios. */
  protected readonly interativo = signal(false);
  private readonly multipla = signal<Opcao[]>([]);
  protected readonly escolha = signal<string | null>(null);
  private id = '';

  protected readonly respostaTexto = computed(() => {
    const r = this.resposta();
    return this.tipo() === 'certo-errado' ? r.charAt(0).toUpperCase() + r.slice(1) : r;
  });

  protected readonly opcoes = computed<Opcao[]>(() =>
    this.tipo() === 'certo-errado'
      ? [
          { valor: 'certo', marcador: 'Certo', nome: 'Certo', html: '' },
          { valor: 'errado', marcador: 'Errado', nome: 'Errado', html: '' },
        ]
      : this.multipla(),
  );

  private nomeDe(valor: string): string {
    return (
      this.opcoes().find((o) => o.valor === valor)?.nome ??
      (this.tipo() === 'multipla' ? `(${valor})` : valor)
    );
  }

  /** Texto do resultado, anunciado pelo leitor de tela (`role="status"`). */
  protected readonly resultado = computed(() => {
    const e = this.escolha();
    if (!e) return '';
    const certa = this.resposta().toLowerCase();
    const marcou = `Você marcou ${this.nomeDe(e)}`;
    return e.toLowerCase() === certa.toLowerCase()
      ? `${marcou}: certo.`
      : `${marcou}: errado. Resposta: ${this.nomeDe(this.tipo() === 'multipla' ? this.resposta().toUpperCase() : certa)}.`;
  });

  constructor() {
    afterNextRender(() => {
      const el = this.host.nativeElement;
      if (this.tipo() === 'multipla') {
        const itens = [...el.querySelectorAll<HTMLElement>('.q-alternativas > li')];
        this.multipla.set(
          itens.map((li, i) => {
            const letra = String.fromCharCode(65 + i);
            return { valor: letra, marcador: `(${letra})`, nome: `(${letra})`, html: li.innerHTML };
          }),
        );
        if (!itens.length) return; // sem alternativas legíveis: fica a lista estática
      }
      // Id estável entre builds: página + hash do enunciado e da resposta (ver CLAUDE.md).
      const enun = el.querySelector('.q-enunciado')?.textContent ?? '';
      const pagina = (this.doc.location?.pathname ?? '').replace(/\/+$/, '');
      this.id = `${pagina}#${hashCurto(`${enun.replace(/\s+/g, ' ').trim()}|${this.resposta()}`)}`;
      const salva = this.storage.ler(this.id);
      if (salva && this.opcoes().some((o) => o.valor === salva)) this.escolha.set(salva);
      this.interativo.set(true);
    });
  }

  protected escolher(valor: string): void {
    this.escolha.set(valor);
    this.storage.gravar(this.id, valor);
    const d = this.detalhes()?.nativeElement;
    if (d) d.open = true;
  }

  protected refazer(): void {
    this.escolha.set(null);
    this.storage.remover(this.id);
    const d = this.detalhes()?.nativeElement;
    if (d) d.open = false;
    this.radios()[0]?.nativeElement.focus();
  }

  /** Estado visual de cada opção depois de marcar: texto + ícone, nunca só cor. */
  protected selo(valor: string): string {
    const e = this.escolha();
    if (!e) return '';
    const certa = valor.toLowerCase() === this.resposta().toLowerCase();
    const marcada = valor === e;
    if (marcada && certa) return '✓ Sua resposta, correta';
    if (marcada) return '✗ Sua resposta, errada';
    return certa ? '✓ Resposta correta' : '';
  }
}
