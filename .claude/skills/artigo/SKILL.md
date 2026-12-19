---
name: artigo
description: Escrever, revisar ou publicar um artigo do blog vitorsilverio.dev (inclusive os da trilha ARM em site/proximos-artigos/). Use sempre que for criar um artigo, pegar um rascunho da fila, publicar o "artigo do dia" ou revisar um artigo já existente. Garante que todo artigo seja didático, escrito de forma livre e sem autojustificativa, lido de forma independente, com introdução, problema, solução, pontos de atenção, conclusão, glossário e fontes verificadas.
---

# Artigo do blog

Alvo: `$ARGUMENTS` (slug ou caminho do `.md`). Se vier vazio e o pedido for "o artigo do dia", pegue o próximo item não publicado de `DOCS/curso-arm/FILA-SUGERIDA.md`.

## Princípio

**Todo artigo se sustenta sozinho.** Muita gente chega a um artigo por busca ou por um link compartilhado, sem ter lido os anteriores. Essa pessoa precisa entender o texto do começo ao fim sem abrir outra página. Links para outros artigos servem para quem **se interessar** em aprofundar. Nunca podem ser **pré-requisito**. Se um trecho só faz sentido para quem leu o artigo anterior, o leitor se perde e vai embora.

Teste prático: leia o artigo fingindo ter caído nele pelo Google. Toda vez que você precisaria clicar num link para entender a frase, o texto está falhando. Corrija explicando ali mesmo, em uma ou duas frases, e mantenha o link como "para saber mais".

**Voz: primeira pessoa, como o autor.** O blog é do Vítor e ele revisa e publica tudo o que é escrito, então o texto fala por ele: "meus projetos", "compilei", "conferi no arm-box". Nunca "o autor deste blog", "o autor" ou "do autor do blog". Instruções ao leitor continuam em "você". Transcrições literais (respostas de um modelo, saídas de ferramenta) ficam como estão.

**Lição de curso não reapresenta o autor.** Quem é o Vítor ("sou desenvolvedor e estou estudando para concursos") aparece uma vez só, na descrição do curso e na lição 1. Da lição 2 em diante a introdução começa direto pelo assunto (o que veio da lição anterior e a pergunta desta).

**Lição de curso para quem não tem a base.** Todo termo técnico é explicado curto, em linguagem comum, no ponto em que aparece (em Legislação: Casa, turno, quórum, maioria simples e absoluta, sanção, veto, promulgação, Mesa). Sem seção de vocabulário no início: isso deixa a lição densa. A complexidade sobe um degrau por vez e a revisão para leigo não infla o texto. **Comparações com TI são o recurso preferido do Vítor** (desenvolvedor): mantenha-as e deixe a correspondência explícita, parte por parte, quando não for óbvia; não as troque por exemplo do dia a dia. O que a prova não aprofunda passa por cima, em uma ou duas frases, dizendo que é assim que ela cobra.

**Bastidor da pesquisa não entra no texto.** Frases como "não consegui abrir a fonte", "uma busca que fiz indica", "deixei de fora X porque não achei a fonte primária" ou "a data vem do índice do blog" são relatório para o autor, não conteúdo para o leitor: vão no relatório final. No artigo, o que não foi confirmado simplesmente não aparece, e a referência leva só o dado conferido. Transparência que serve ao leitor continua valendo ("segundo o próprio autor", "versões conflitantes", "sem confirmação da empresa").

**Outro artigo se cita pelo título, com link.** Nunca por apelido interno da rotina ("especial de domingo", "lição de sábado") nem por data relativa ("no domingo", "na semana passada", "o último artigo"): quem ler no futuro, isolado, não sabe que domingo foi. Escreva o título como texto do link, `[Título do artigo](/artigos/<slug>)`, em toda menção, inclusive no "Para ir além". A rotina de publicação é estratégia interna e não aparece no blog.

Isso vale **mesmo quando já existe um rascunho pronto**. Rascunhos da fila foram escritos em sequência e costumam supor contexto dos anteriores. Sempre revise contra o tom e a estrutura abaixo antes de publicar.

## Tom e didática

O artigo é uma aula, não uma defesa. Escreva como o Vítor explicaria a um colega: afirma, mostra, segue em frente. Quem ensina não pede licença a cada parágrafo.

- **Sem autojustificativa.** Não abra seção explicando por que ela existe, nem feche parágrafo reafirmando o que acabou de dizer. Corte "vale notar", "é importante destacar", "com o cuidado de", "não afirmo que", "antes de seguir, convém" e afins. Ressalva real entra **uma vez**, curta, onde pertence.
- **Didático.** Do concreto para o abstrato: primeiro o problema e um exemplo, depois o conceito e o nome técnico. Frases curtas. Uma ideia por parágrafo. Repetição só de propósito, nos pontos de atenção.
- **Criatividade para fixar.** Alguns temas grudam na memória só com um recurso a mais. Use quando ajudar, não por obrigação: analogia do dia a dia, mnemônico, uma história curta, comparação lado a lado, um "e se...?", um mini-desafio com a resposta logo abaixo, a pegadinha clássica de prova. Em curso para concurso, mostre o item como a banca cobra (certo/errado ou múltipla escolha) e o raciocínio para acertar.

## Estrutura sugerida

Este é um caminho que serve para a maioria dos temas, **não uma forma obrigatória**. Os títulos podem mudar, seções podem se fundir, e um tema que pede outro formato (estudo de caso, linha do tempo, comparação) pode seguir outro roteiro. O que não pode faltar é: introdução, conclusão, glossário e fontes.

1. **Introdução** (parágrafos antes do primeiro `##`, sem título). Curta. Situa quem chegou pela busca: o que é cada ferramenta, lei ou projeto citado, em uma frase, e o que a pessoa vai entender ou fazer até o fim. Pré-requisitos concretos (versões, arquivos, conhecimento prévio) entram aqui quando existirem. Não abra direto em detalhe técnico.
2. **O problema ou desafio** que originou o tema: a situação real em que isso aparece, a dor, a pergunta da prova, o bug. É o que dá motivo para o leitor continuar.
3. **Como resolver**: várias seções `##`, uma para cada peça necessária (componente, conceito, artigo de lei, etapa, ferramenta), indo do mais simples ao mais detalhado. Defina cada termo na primeira vez que aparece. Siglas por extenso na primeira menção. **Exemplos** quando o tema pede: código completo e executável, circuito, questão real, com link para o arquivo quando houver (`/curso-arm/exemplos/...` na trilha ARM, `/exemplos/<slug>/...` nos demais) e a **saída real**, explicada.
4. **Pontos de atenção**: o que lembrar ou decorar. Lista curta e direta: armadilhas, números e prazos, exceções, confusões comuns. Num curso para concurso, é a "cola" da lição.
5. **Conclusão** (`## Conclusão`): o que o leitor aprendeu e onde isso se aplica, em 1–2 parágrafos ou bullets. Fecha o raciocínio por conta própria, nunca só "no próximo artigo...". Depois, um "Para ir além" com links **opcionais**.
6. **Glossário** (`## Glossário`): tabela `| Termo | O que é |` com todo termo técnico, classe, sigla ou instituto jurídico usado no texto. Cada definição se entende sem ler o resto do artigo.
7. **Fontes** (`## Referências`), depois do "Para ir além": as fontes que sustentam o que o artigo afirma. São elas que dão credibilidade ao texto. Lista com marcadores, uma fonte por item, no formato *Autor/Organização — Título (edição/versão, ano), seção quando houver*, com link quando existir. Tipos, por ordem de preferência:
   - **documentação primária**: manuais de referência da Arm (ex.: *ARM Architecture Reference Manual ARMv7-A and ARMv7-R edition*, DDI 0406C; *ARMv7-M*, DDI 0403; *Armv8-A*, DDI 0487; *Procedure Call Standard*, AAPCS), manuais do GNU `as`/`ld`/GDB, especificação da JVM, docs oficiais de Angular/Java;
   - **código-fonte** dos projetos citados (`arm-jitter`, `arm-box`, emuladores) apontando arquivo ou classe;
   - **livros** (autor, título, edição, editora, ano; ISBN quando souber com certeza);
   - **referências técnicas reconhecidas da comunidade** (ex.: GBATEK para GBA/NDS, 3dbrew para 3DS).
   Regras: cite a **seção específica** do manual sempre que o artigo afirma algo dele (layout do `CPSR`, vetor de exceção, codificação de instrução). **Nunca invente** URL, número de seção, ISBN ou edição: confira cada link com WebFetch antes de publicar e, se não conseguir confirmar um detalhe, cite sem o detalhe. Links internos do blog **não** contam como referência (eles vão no "Para ir além").

Quando o artigo tiver comandos de shell, acrescente **Comandos** (`## Comandos`): tabela `| Comando | O que faz |` com todos eles, incluindo variações por SO. Em lição de curso, termine com o rodapé (`*Curso: ... · Módulo X, lição Y.*`).

**Fórmulas.** Quando uma fórmula é essencial ao entendimento (a relação que o artigo inteiro usa, a conta que justifica uma conclusão), não a deixe só em `código` no meio da frase: use a cerca `formula` (LaTeX, `---`, legenda `símbolo: significado`, `---`, parágrafo com o raciocínio; formato em `site/CLAUDE.md`). O gerador converte em MathML e importa `Formula`. A explicação abaixo é obrigatória no espírito: diga o que cada símbolo é e por que a fórmula vale. Notação trivial (`n - 1`, uma potência citada de passagem) continua inline. Poucas por artigo, nunca em sequência, sempre depois do parágrafo que a introduz.

**Inglês no texto.** Todo trecho em inglês fica marcado com `lang="en"` (WCAG 3.1.2). Se o leitor precisa entender o que diz (citação, fala, trecho de fonte), escreva `:en[original]{tradução}`: o original ganha ícone de tradução e a **sua tradução, em primeira pessoa**, abre num balão. Inglês que não precisa de tradução (título de referência, citação curta) é só `:en[texto]`. **Não marque** nomes próprios e de produto (Photoshop, Claude, GitHub), termos técnicos consagrados no português (exploit, commit, SaaS) nem código (`code`/`pre`). Sintaxe completa em `site/CLAUDE.md`.

**Artigos de segurança.** O limite do texto (defensivo, sem prova de conceito nem passos para reproduzir) é dito **uma vez, na introdução**, em uma frase. Não repita isso pelas seções: nada de "não vou descrever como isso se encadeia", "nada aqui envia dado malicioso" ou títulos com "(nível conceitual)". O artigo simplesmente não traz o exploit, sem anunciar. Repetir soa como provocação ("não vou fazer... mas se pedir direitinho eu faço"). Laboratórios rodam em contêiner Docker com tag explícita, nunca com dados da máquina do autor.

**Linhas do tempo.** Para sequência de eventos datados (lançamentos, versões, incidentes) use a cerca `linha-do-tempo` (`data | título | descrição | link`, uma linha por evento, em ordem cronológica; data `AAAA`, `AAAA-MM` ou `AAAA-MM-DD`; formato em `site/CLAUDE.md`). Cada evento com fonte verificada; o gerador importa `LinhaDoTempo`.

**Questões de treino.** Nas lições de curso, toda questão de prática usa a cerca `questao` (nunca alternativas num parágrafo `(A) …; (B) …` nem a resposta logo abaixo do enunciado): uma alternativa por linha, resposta e comentário atrás de "Ver resposta"; `autoria: propria` para item escrito por nós, `fonte:` só para questão real (formato em `site/CLAUDE.md`).

**Gráficos.** Quando a **forma** dos números importa (tendência, comparação entre versões ou testes, composição de um total) use a cerca `grafico` (tipos `barras`, `barras-empilhadas`, `linhas`; metadados `resumo:` (obrigatório: diga o que o gráfico mostra, em uma ou duas frases), `unidade:`, `eixo-x:`, `eixo-y:`, `fonte:`, depois `---` e a tabela `Categoria | Série 1 | Série 2`; formato em `site/CLAUDE.md`). Para poucos valores, prefira uma tabela. Só dados reais e verificados, com a fonte; até 6 séries; introduza o gráfico no texto e comente o que ele mostra, sem repetir todos os valores. O gerador importa `Grafico` e o leitor ganha a tabela equivalente, legenda interativa, zoom e dica por teclado, mouse e toque.

**Notas e glossário inline.** No rascunho use a cerca `nota` (Markdown inline; o gerador numera e importa `Nota`; `<app-nota n="N">` só se escreve à mão em post publicado — ver `site/CLAUDE.md`). Quando usar: ressalva, curiosidade ou diferença entre arquiteturas — **nunca** algo essencial ao entendimento (quem pular a nota não pode perder nada). Fatos verificados como em qualquer outro trecho. No máximo ~3 por artigo. Posicione **depois** do parágrafo ou da lista a que se refere, nunca entre um ":" e a lista que ele introduz. A tabela do Glossário também alimenta o glossário inline automático: confira na prévia quais termos foram marcados e use `data-glossario="nao"`/`"sim"` na linha da tabela se algum não fizer sentido. O teto de termos marcados cresce com o tamanho do artigo (no mínimo 8, mais uma vaga a cada 500 palavras), um cabeçalho `Nome (Sigla)` marca as duas formas, e um termo já marcado é marcado de novo quando volta 2500 palavras depois (até 1 por seção e 6 por artigo). Essa marcação é apoio, não substitui o texto: num artigo longo, quando um termo volta muito depois da primeira vez, reescreva o nome por extenso (ou a sigla com o nome) ali, sem contar com o balão.

**Tabelas em tela estreita.** O gerador marca toda tabela para virar lista de definição ("nome da coluna: valor" por linha) quando o contêiner tem menos de 40rem; o HTML segue sendo `<table>` (só apresentação, com roles ARIA e `data-label` vindos do cabeçalho). Escreva tabelas normalmente, com cabeçalho de uma linha e sem células mescladas. Se a tabela perde sentido como lista (matriz numérica, comparação lado a lado de muitas colunas), use `Tabela (matriz): legenda` na linha acima dela: ela fica como tabela com rolagem. Em post publicado, `class="tabela-matriz"` no `<table>` faz o mesmo. Detalhes em `site/CLAUDE.md`.

## Checklist de revisão (rode em todo artigo, rascunho ou não)

- [ ] Introdução curta situa quem chegou pela busca. O problema aparece antes da solução.
- [ ] Nenhuma autojustificativa: nenhum parágrafo existe só para explicar ou defender o próprio texto. Ressalvas aparecem uma vez.
- [ ] Pontos de atenção (ou equivalente) dizem o que lembrar.
- [ ] Nenhuma frase depende de um link para fazer sentido ("como vimos no artigo X" sem explicar = falha).
- [ ] Links internos apontam para `/artigos/<slug>` **publicados**. Rascunhos usam `/curso-arm` como placeholder: troque pelo artigo real se ele já existir em `site/src/app/data/articles.ts`. Se não existir, reescreva para não depender dele.
- [ ] Glossário cobre todo termo técnico do texto. Comandos cobre todo comando.
- [ ] Conclusão existe e se sustenta sozinha.
- [ ] Seção de Referências existe. Toda afirmação técnica não óbvia tem fonte. Todo link foi aberto e confere. Nenhum dado bibliográfico foi inventado.
- [ ] **Todo código foi verificado de verdade**, não só lido:
  - Assembly ARM: montar/ligar com o toolchain (devkitARM/devkitA64, fora do PATH, ver memória `arm-toolchain-paths`) e, se o artigo mostra saída, rodar no `armbox`.
  - Java contra o `arm-jitter`: compilar **cada trecho**, não só o arquivo de exemplo, com o `javac` da JBR 25 (`/c/Users/user/.jdks/jbr-25.0.3/bin`; o `java` do PATH é GraalVM 17) contra `~/.m2/repository/dev/vitorsilverio/arm-jitter/<v>/arm-jitter-<v>.jar` (**não** o `-javadoc.jar`). Confira assinaturas com `javap`. Rascunhos já citaram sobrecargas inexistentes e nomes de parâmetro errados.
  - Saídas mostradas no artigo = saída real da execução. O código mostrado no artigo e o arquivo para download devem produzir a mesma saída (inclusive formatação).
- [ ] **Reading time realista:** conte as palavras do `.md` inteiro (código e tabelas inclusos) e divida por **250**; acima de 15 min, arredonde para cima em múltiplos de 5. Artigo técnico se lê devagar — em 2026-10-22 o Vítor levou ~30 min num artigo de ~7,6 mil palavras marcado como 20.
- [ ] Comando seguido da saída (sessão de terminal, com `$ ` no início da linha do comando) usa a cerca ```` ```console ```` (Prism `shell-session`: comando colorido, saída neutra), não `text`. `text` fica para saída pura, sem comando.
- [ ] Toda linguagem usada em bloco de código tem gramática carregada em `site/scripts/lib/highlight.mjs` (`loadLanguages` + `LANG_ALIAS`); senão o bloco sai sem destaque, sem erro nenhum.
- [ ] Linguagem de bloco de código nova no site (primeira vez com `xml`, `yaml`...)? Abra no navegador nos **dois temas** e confira se nenhum CSS global colide com as classes de token do Prism (ex.: `.tag` × `token tag`).

## Imagens (capturas de tela, diagramas)

- **Onde ficam:** até publicar, em `site/proximos-artigos/<slug>-exemplos/img/` (ignorada pelo git). Na publicação, mova para `site/public/assets/artigos/<slug>/` e cite no `.md` o caminho final `/assets/artigos/<slug>/<arquivo>`.
- **Sintaxe:** bloco ` ```figura ` com uma linha por imagem, `src | alt | largura x altura | legenda` (detalhes em `site/CLAUDE.md`). Dimensões vazias são lidas do arquivo. `![alt](src)` só converte se o arquivo for achado; o gerador avisa quando não.
- **Alt descritivo:** diz o que a imagem *mostra e comprova* ("Janela do Ghidra com `main` desmontada e o desvio em destaque"), não "captura de tela". `alt` vazio só para imagem puramente decorativa.
- **Nada essencial só na imagem:** o texto precisa carregar a informação (valores, endereços, nomes de menu); a imagem confirma. Código e saída de terminal continuam em bloco de código, não em print.
- **Peso e formato:** PNG para captura de tela, WebP (ou JPEG) para foto; largura entre 1400 e 1600 px (a coluna tem 45rem, o dobro cobre tela retina), sem passar de ~300 KB cada quando der. Recorte só o que importa. Legenda curta; o clique abre o original.
- **Confidencialidade:** capturas de artigo não publicado não entram no git antes do dia (ver abaixo); confira também que não aparecem nome de usuário, caminhos pessoais ou chaves.

## Confidencialidade antes de publicar

O repositório é **público**. Até o dia da publicação, nada do artigo pode entrar no git: rascunho, exemplos, binários e capturas. O rascunho fica em `site/proximos-artigos/<slug>.md`, e os exemplos de um artigo novo ficam em `site/proximos-artigos/<slug>-exemplos/`; as duas pastas são ignoradas pelo git. Na publicação, os exemplos vão para `DOCS/curso-arm/exemplos/` (trilha ARM) ou `DOCS/exemplos/<slug>/` (qualquer outro artigo), e o espelho em `site/public/` é feito pelo `gen:assets`.

## Publicação

O fluxo detalhado (e os 4 pontos de wiring) está em `site/CLAUDE.md`. Resumo:

1. Aplique as correções da revisão no `.md` em `site/proximos-artigos/<slug>.md` **antes** de gerar.
2. `node scripts/new-article.mjs --from proximos-artigos/<slug>.md --dry-run` (a partir de `site/`). **Nunca rode sem `--dry-run` antes do dia de publicar**: gerar = publicar.
3. Rode sem `--dry-run`. Confira se `date` em `articles.ts` é a data de hoje.
4. Trilha ARM: lição `status: 'published'` em `src/app/data/course.ts` e item marcado `✅ <data>` / **publicado** em `DOCS/curso-arm/FILA-SUGERIDA.md`.
5. `npm run build` e `npm run test -- --watch=false` (em `site/`).
6. Ofereça `npx ng serve` para o usuário pré-visualizar. Commit só quando o usuário pedir, no padrão `Artigo: <título>`.

## Artigos já publicados: nunca regenerar

Depois de publicado, **o componente `src/app/pages/article-detail/posts/<slug>.ts` é a fonte da verdade**. Não apague nem regenere o post a partir do `.md`: o HTML publicado pode ter correções feitas à mão que não estão no Markdown, e a regeneração conflita com os componentes `app-bit-field`/`app-objdump` já montados. Para revisar ou corrigir um artigo publicado:

- edite o `.ts` direto, preservando o que está correto (componentes, tabelas, imports, correções antigas) e seguindo o padrão de HTML do próprio arquivo;
- dentro da template string: escape `` ` `` e `${`; no HTML, `&#123;`/`&#125;` para chaves e `&#64;` para `@`. Atenção: `&#123;&#123;` colado o Angular lê como interpolação e quebra o template; para exibir `{{ x }}` use `&#123;<!-- -->&#123; x &#125;<!-- -->&#125;`;
- `routerLink` exige `imports: [RouterLink]` no componente; sem ele o link sai sem `href` no HTML pré-renderizado (link morto);
- blocos de código novos entram como `<pre><code class="language-XX">` em texto puro e recebem o realce com `node scripts/highlight-posts.mjs` (idempotente; percorre todos os posts, então rode uma vez só, sem outro agente editando posts ao mesmo tempo);
- `readingTime`/`excerpt` mudam em `src/app/data/articles.ts`, à mão;
- revisão de conteúdo de verdade (fato corrigido, seção nova): preencha `updated: 'YYYY-MM-DD'` na entrada em `articles.ts`. O site mostra "Atualizado em ..." e usa a data em `dateModified` (JSON-LD) e no `lastmod` do sitemap. Não use em correção de typo;
- valide com `npm run build` e `npm run test -- --watch=false`.

O `.md` em `proximos-artigos/` só vale até a publicação; se for atualizado depois, é apenas registro.
