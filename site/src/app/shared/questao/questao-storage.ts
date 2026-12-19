import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { PLATFORM_ID, Service, inject } from '@angular/core';

/** Chave única no localStorage (versionada: mude o sufixo se o formato mudar). */
export const CHAVE_QUESTOES = 'vs-questoes-v1';
/** Uma resposta guardada some depois de 30 dias. */
export const TTL_MS = 30 * 24 * 60 * 60 * 1000;
/** No máximo 200 respostas; ao passar disso saem as mais antigas. */
export const MAX_ITENS = 200;

interface Item {
  r: string;
  t: number;
}
interface Dados {
  v: 1;
  itens: Record<string, Item>;
}

/**
 * Respostas que o leitor marcou nas questões de prova. Uso funcional, só no navegador dele:
 * nada é enviado a ninguém. Expira (TTL) e tem teto de entradas para não encher o
 * armazenamento. Se o localStorage faltar (modo privado, cota, bloqueado) ou o servidor
 * estiver renderizando, funciona só em memória.
 */
@Service()
export class QuestaoStorage {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly doc = inject(DOCUMENT);
  private memoria: Dados = { v: 1, itens: {} };

  ler(id: string): string | null {
    return this.carregar().itens[id]?.r ?? null;
  }

  gravar(id: string, resposta: string): void {
    const d = this.carregar();
    d.itens[id] = { r: resposta, t: Date.now() };
    this.salvar(d);
  }

  remover(id: string): void {
    const d = this.carregar();
    delete d.itens[id];
    this.salvar(d);
  }

  private storage(): Storage | null {
    if (!this.browser) return null;
    try {
      return this.doc.defaultView?.localStorage ?? null;
    } catch {
      return null;
    }
  }

  /** Lê, descarta JSON inválido e expirados. Sempre devolve dados utilizáveis. */
  private carregar(): Dados {
    let dados: Dados = this.memoria;
    const s = this.storage();
    if (s) {
      let bruto: string | null = null;
      let leu = true;
      try {
        bruto = s.getItem(CHAVE_QUESTOES);
      } catch {
        leu = false; // storage indisponível: mantém o que está em memória
      }
      if (leu) {
        dados = { v: 1, itens: {} };
        try {
          const j = bruto ? (JSON.parse(bruto) as Partial<Dados> | null) : null;
          if (j && j.v === 1 && j.itens && typeof j.itens === 'object' && !Array.isArray(j.itens))
            dados = { v: 1, itens: { ...j.itens } };
        } catch {
          /* JSON corrompido: começa vazio */
        }
      }
    }
    const agora = Date.now();
    for (const [id, it] of Object.entries(dados.itens)) {
      const ok =
        it && typeof it.r === 'string' && typeof it.t === 'number' && agora - it.t <= TTL_MS;
      if (!ok) delete dados.itens[id];
    }
    this.memoria = dados;
    return dados;
  }

  private salvar(d: Dados): void {
    const ids = Object.keys(d.itens);
    if (ids.length > MAX_ITENS) {
      ids
        .sort((a, b) => d.itens[a].t - d.itens[b].t)
        .slice(0, ids.length - MAX_ITENS)
        .forEach((id) => delete d.itens[id]);
    }
    this.memoria = d;
    const s = this.storage();
    if (!s) return;
    try {
      if (Object.keys(d.itens).length) s.setItem(CHAVE_QUESTOES, JSON.stringify(d));
      else s.removeItem(CHAVE_QUESTOES);
    } catch {
      /* cota cheia ou bloqueado: segue em memória */
    }
  }
}
