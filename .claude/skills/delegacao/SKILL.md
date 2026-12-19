---
name: delegacao
description: Decidir quem executa cada tarefa do vitorsilverio.dev para economizar custo — o agente principal (Opus) só planeja, coordena e decide; o trabalho vai para subagentes Sonnet (julgamento) ou Haiku (mecânico). Use antes de começar qualquer tarefa com mais de um passo, ao criar agente ou skill nova e ao revisar o modelo de um agente.
---

# Delegação por custo

O Vítor pediu (2026-12-19): **Opus é caro e fica só como coordenador e planejador.** Todo trabalho braçal vai para modelos mais baratos. Pesquisa, escrita, código, testes e comandos são delegados sempre que der.

## O agente principal faz só isto

- Entender o pedido, quebrar em tarefas e escolher o agente de cada uma.
- Escrever o briefing de cada subagente: objetivo, arquivos, critério de pronto e o que não fazer.
- Conferir o resultado por amostragem (um diff, um trecho, o resumo dos testes), sem refazer o trabalho.
- Conversar com o Vítor, pedir decisões e gravar o que precisa persistir (memória, dossiês que o olheiro não pode gravar).
- Edição pequena e pontual (uma linha, um texto de memória) pode ficar no principal quando delegar custaria mais que fazer.

## Quem faz o quê

| Tarefa | Agente | Modelo |
|---|---|---|
| Rodar build, testes, `gen:assets`, `novo-artigo --dry-run`, `indexar`; git status/diff; capturas no Edge headless; conferir links; resumir uma página | `operador` | haiku |
| Ler e resumir uma URL | `web-fetch` | (o da ferramenta) |
| Busca ampla por arquivos e convenções no repositório | `Explore` | haiku (passar `model: "haiku"`) |
| Pesquisa de tema, roteiro de curso, editais, fontes, dossiê | `pesquisador-olheiro` | sonnet |
| Escrever e revisar lição/artigo, post de LinkedIn | `redator` | sonnet |
| Componentes Angular, layout, CSS, refatoração do site | `web-designer` | sonnet |
| Scripts em `site/scripts/`, geradores, integrações | `scripter` | sonnet |
| Testes de usabilidade, a11y, responsividade, testes unitários novos | `testador` | sonnet |
| Tarefa que não cabe em nenhum dos acima | `general-purpose` com `model: "sonnet"` (ou `"haiku"` se for mecânica) | sonnet/haiku |

Regra de bolso: **haiku** quando a saída pode ser conferida sem julgamento (passou/falhou, existe/não existe, comando rodado). **sonnet** quando há escrita, código novo, pesquisa ou avaliação. **Opus** nunca como subagente, a não ser que o Vítor peça.

## Como delegar bem

- Briefings e relatórios entre agentes podem ser em **inglês** (gasta menos tokens). O que vai para o Vítor e todo conteúdo publicado (artigos, lições, textos do site) continua em **português**. Ao pedir um texto publicável, deixe claro no briefing que a saída é em pt-BR.

- Um briefing autocontido: o subagente começa do zero. Passe caminhos absolutos, o trecho relevante da decisão do Vítor e o critério de pronto.
- Tarefas independentes em paralelo (vários `Agent` na mesma mensagem); dependentes em sequência.
- Peça relatório curto e verificável (o que mudou, onde, resultado dos testes), não o conteúdo inteiro.
- Depois de mudança de código, encadeie: `web-designer`/`scripter` → `operador` (build + testes) → `testador` só se houver mudança visível ou de interação.
- Agentes ou skills novos: definir `model:` no frontmatter (haiku ou sonnet) e, para trabalho mecânico, `effort: low`.
