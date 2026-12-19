import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Nota } from '../../../shared/nota/nota';
import { Grafico } from '../../../shared/grafico/grafico';

@Component({
  imports: [RouterLink, Nota, Grafico],
  selector: 'app-article-pdfsift-markdown-para-agentes-vibe-coding',
  template: `
<p>Quando um agente de IA precisa ler um PDF, o caminho comum é rodar o <code>pdftotext</code>. O resultado é texto corrido: o título vira uma linha qualquer, a tabela sai em pedaços e as páginas só se distinguem por um caractere invisível. O agente então faz malabarismo com <code>grep</code>, <code>sed</code> e <code>awk</code> para reconstruir o que o PDF já mostrava de graça a quem o abre num leitor.</p>
<p>Criei o <strong>pdfsift</strong> para resolver isso: uma ferramenta de linha de comando que converte PDF em Markdown estruturado, na ordem de leitura, usando só heurísticas sobre o que o próprio arquivo contém. O projeto foi todo feito por vibe coding: eu projetei e dirigi o pdfsift (defini o problema, os princípios, as decisões e o que medir, e testei com PDFs reais) e o Claude Code, o agente de programação da Anthropic, escreveu o código. A ferramenta em si não executa nenhum modelo de IA, não faz OCR e não usa a rede.</p>
<p>Uma ferramenta assim só se justifica se o agente que a usa ficar melhor. Por isso fixei um critério de aprovação logo no começo: <strong>um agente com o pdfsift tem de ser mais certeiro e mais barato (em tokens) que o fluxo padrão dele, o <code>pdftotext</code> com <code>grep</code>, tanto nas perguntas armadilha quanto nas perguntas comuns.</strong> Neste artigo você vai ver o problema com exemplos reais, a ideia por trás do pdfsift, o que a saída mede em estrutura, o experimento com agentes e o que ele mostrou até agora (os resultados são parciais, e digo por quê), e como instalar e usar.</p>
<p><strong>O que você precisa:</strong> um terminal e Node.js (para o <code>npx</code>) ou Python (para o <code>uvx</code>). Não precisa saber Rust. As saídas foram geradas em 10 de dezembro de 2026, com um binário compilado do código da versão 1.2.0 do pdfsift (a versão atual, no momento da publicação, é a 1.3.0, que não muda nenhuma saída mostrada aqui), em Windows 11, comparado ao <code>pdftotext</code> 4.00 (Xpdf), sobre PDFs públicos (cada um com a licença indicada nas Referências). Os arquivos e o script que reproduz as saídas estão na <a href="https://github.com/vitorsilverio/vitorsilverio.dev/tree/main/DOCS/exemplos/pdfsift-markdown-para-agentes-vibe-coding" target="_blank" rel="noopener">pasta de exemplos no GitHub</a>.</p>
<h2>O problema</h2>
<p>Um PDF não tem parágrafos, títulos nem tabelas. Ele descreve onde desenhar cada glifo na página. A ordem em que os glifos aparecem no arquivo não é a ordem de leitura, espaços entre palavras muitas vezes nem existem como caractere e o hífen de fim de linha é um caractere como outro qualquer. Quem extrai texto precisa reconstruir a estrutura.</p>
<p>O <code>pdftotext</code> extrai o texto, mas não reconstrói. Dois casos reais, com PDFs públicos:</p>
<p><strong>Uma célula numa tabela larga.</strong> O relatório <em>Income in the United States: 2022</em>, do Census (62 páginas), tem tabelas de 19 colunas. Pergunta: qual o índice de Gini de 1996, na página 40? Com <code>pdftotext -layout</code>, a linha vem inteira, mas sem os nomes das colunas; o agente precisa contar até a 14ª posição:</p>
<pre><code class="language-console"><span class="token command"><span class="token shell-symbol important">$</span> <span class="token bash language-bash">pdftotext <span class="token parameter variable">-layout</span> <span class="token parameter variable">-f</span> <span class="token number">40</span> <span class="token parameter variable">-l</span> <span class="token number">40</span> p60-279.pdf - <span class="token operator">|</span> <span class="token function">grep</span> <span class="token string">"^1996"</span></span></span>
<span class="token output">1996.  .  .  .  . 15,100 37,060 62,340 96,480 202,900 353,500    3.6  9.0 15.1 23.3 49.0 21.4 0.455                0.464 0.389 0.093 0.179 0.266</span></code></pre>
<p>Sem o <code>-layout</code>, é pior: a linha do ano traz só os seis primeiros números (<code>1996.  .  .  .  . 15,100 37,060 62,340 96,480 202,900 353,500</code>), e o <code>0.455</code> aparece depois, em outra linha, sem rótulo, junto de outros valores. Esse tipo de desalinhamento foi o que enganou os modelos nas rodadas do experimento, mais adiante.</p>
<p><strong>Uma linha de tabela partida.</strong> Num artigo do Zenodo sobre arborização urbana (31 páginas, uma tabela de 143 linhas), o <code>pdftotext -layout</code> parte uma linha em duas e cola a primeira metade à linha de cima:</p>
<pre><code class="language-console"><span class="token command"><span class="token shell-symbol important">$</span> <span class="token bash language-bash">pdftotext <span class="token parameter variable">-layout</span> arborizacao.pdf - <span class="token operator">|</span> <span class="token function">grep</span> <span class="token parameter variable">-A1</span> <span class="token string">"^Dypsis decaryi"</span></span></span>
<span class="token output">Dypsis decaryi
                         Palmeira-triângulo  31  1,33%  E</span></code></pre>
<p>Nenhum desses passos é difícil. O problema é que o agente descobre cada obstáculo por tentativa e erro, a cada documento, e cada tentativa custa uma volta do modelo e tokens.</p>
<h2>A solução</h2>
<p>O pdfsift entrega, de saída, o que o agente tentava reconstruir. A estrutura vem como Markdown, e as marcas do Markdown carregam significado: <code>#</code> para títulos (com o nível certo), <code>-</code> e numeração para listas, tabelas GFM (<em>GitHub Flavored Markdown</em>) com <code>|</code>, <code>**negrito**</code>, links, notas de rodapé e comentários <code>&lt;!-- page: N --&gt;</code> que dizem onde cada página começa. Cabeçalhos, rodapés, números de página e hifens de fim de linha somem.</p>
<p>A linha da tabela de arborização, no pdfsift, é uma só:</p>
<pre><code class="language-text">| *Dypsis decaryi* | Palmeira-triângulo | 31 | 1,33% | E |</code></pre>
<p>E num PDF de duas colunas gerado pelo Chrome, o <code>pdftotext -layout</code> deixa as colunas lado a lado na mesma linha, enquanto o pdfsift lê a primeira coluna inteira e depois a segunda:</p>
<pre><code class="language-console"><span class="token command"><span class="token shell-symbol important">$</span> <span class="token bash language-bash">pdfsift colunas.pdf --no-images</span></span>
<span class="token output">&lt;!-- pdfsift: source=colunas.pdf pages=1-3/3 -->
&lt;!-- page: 1 -->
</span><span class="token command"><span class="token shell-symbol important">#</span> <span class="token bash language-bash">Colunas Estreitas, Hifenização e Ligaduras</span></span>

<span class="token output">Projeto pdfsift

Resumo

Este documento é composto em duas colunas estreitas para forçar a hifenização no fim das linhas […]

</span><span class="token command"><span class="token shell-symbol important">#</span> <span class="token bash language-bash">Introdução</span></span>

<span class="token output">A extração de texto de um arquivo PDF parece simples até o primeiro documento em duas colunas. […]</span></code></pre>
<p>(Cortei trechos com <code>[…]</code>; o texto está em português porque é o idioma do PDF de teste.) Para chegar nisso, o pdfsift usa o <strong>PDFium</strong>, a biblioteca de PDF do Chrome, para ler glifos, fontes, imagens e links, e aplica heurísticas em etapas: agrupar glifos em linhas e blocos, detectar colunas, remover o que se repete em cada página, classificar blocos (título, parágrafo, lista, tabela, código, legenda) e montar a hierarquia. Usa o melhor sinal disponível: as marcações estruturais do PDF, quando existem, depois o índice do documento e, por último, tipografia e geometria. Quando uma tabela é ambígua, entrega o texto disposto por posição num bloco de código em vez de inventar uma grade; uma página escaneada vira imagem, com aviso.</p>
<p>Não é perfeito. É uma aproximação bem mais próxima do documento do que o texto corrido, e muito do trabalho foi medir onde ela falha.</p>
<h2>O que a saída mede</h2>
<p>Dois testes versionados no repositório (<code>evals/</code>) comparam a saída do pdfsift com a do <code>pdftotext</code> (padrão e <code>-layout</code>). São comparações textuais, sem modelo: não medem o que um agente responde, medem se a estrutura está na saída. Reexecutei os dois com a versão 1.2.0.</p>
<p><strong>Respondibilidade.</strong> São 14 perguntas que dependem da estrutura (o 3º item de uma lista, a célula de uma linha de tabela, o título isolado de uma seção) sobre 18 PDFs, 44 pares pergunta × PDF. A resposta está &quot;intacta&quot; quando aparece numa linha, com as células da linha da tabela juntas e em ordem, o marcador da lista, o título sozinho e o contexto na ordem certa. O corpus é o mesmo em que ajustei as heurísticas, então 100% é um teto, não uma média.</p>
<app-grafico
  tipo="barras-empilhadas"
  titulo="Respostas por ferramenta (44 pares pergunta × PDF)"
  resumo="O pdfsift entrega a resposta intacta nos 44 pares; o pdftotext padrão em 10 e o pdftotext -layout em 19, e os dois deixam o resto partido ou ausente."
  unidade="pares"
  eixoX="Ferramenta"
  eixoY="Pares pergunta × PDF"
  fonte="evals/answerability.py (pdfsift 1.2.0, pdftotext 4.00), reexecutado em 2026-12-10"
  dados="&#123;&quot;categorias&quot;:[&quot;pdfsift&quot;,&quot;pdftotext&quot;,&quot;pdftotext -layout&quot;],&quot;series&quot;:[&#123;&quot;nome&quot;:&quot;Intacta&quot;,&quot;valores&quot;:[44,10,19]&#125;,&#123;&quot;nome&quot;:&quot;Partida&quot;,&quot;valores&quot;:[0,31,17]&#125;,&#123;&quot;nome&quot;:&quot;Ausente&quot;,&quot;valores&quot;:[0,3,8]&#125;],&quot;colunaCategoria&quot;:&quot;Ferramenta&quot;&#125;"
/>
<p><strong>PDFs reais de terceiros.</strong> Catorze documentos com licença livre (382 páginas: formulários e instruções do IRS, relatórios do Census e do Federal Reserve, uma lei federal americana, o guia do NOAA, artigos do PLOS e do Zenodo, apresentações), contra gabaritos pequenos escritos à mão:</p>
<div class="scroll-x" tabindex="0" role="group" aria-label="Tabela: O que a saída mede (rolável)">
  <table class="tabela-lista" role="table">
    <thead role="rowgroup">
      <tr role="row"><th scope="col" role="columnheader"><span class="visually-hidden">Medida</span></th><th scope="col" role="columnheader">pdfsift</th><th scope="col" role="columnheader"><code>pdftotext</code></th><th scope="col" role="columnheader"><code>pdftotext -layout</code></th></tr>
    </thead>
    <tbody role="rowgroup">
      <tr role="row"><th scope="row" role="rowheader">Parágrafos inteiros (de 37)</th><td role="cell" data-label="pdfsift"><strong>35</strong></td><td role="cell" data-label="pdftotext">22</td><td role="cell" data-label="pdftotext -layout">19</td></tr>
      <tr role="row"><th scope="row" role="rowheader">Títulos achados (de 70)</th><td role="cell" data-label="pdfsift"><strong>67</strong> (5 falsos)</td><td role="cell" data-label="pdftotext">56</td><td role="cell" data-label="pdftotext -layout">48</td></tr>
      <tr role="row"><th scope="row" role="rowheader">Linhas de tabela certas (de 34)</th><td role="cell" data-label="pdfsift"><strong>30</strong></td><td role="cell" data-label="pdftotext">8</td><td role="cell" data-label="pdftotext -layout">25</td></tr>
      <tr role="row"><th scope="row" role="rowheader">Cabeçalhos e rodapés que sobraram</th><td role="cell" data-label="pdfsift"><strong>50</strong></td><td role="cell" data-label="pdftotext">150</td><td role="cell" data-label="pdftotext -layout">150</td></tr>
      <tr role="row"><th scope="row" role="rowheader">Tamanho da saída (caracteres)</th><td role="cell" data-label="pdfsift">1,38 M</td><td role="cell" data-label="pdftotext"><strong>1,16 M</strong></td><td role="cell" data-label="pdftotext -layout">1,89 M</td></tr>
    </tbody>
  </table>
</div>
<p>O pdfsift acerta mais estrutura e remove o ruído, mas a saída dele é cerca de 20% maior que a do <code>pdftotext</code> simples neste conjunto, o que pesa em tokens. Quase toda a diferença vem de três documentos de tabelas largas: o relatório do Census (336 mil caracteres contra 274 mil), a publicação <em>Economic Indicators</em> (365 mil contra 211 mil) e o relatório ACS (46 mil contra 33 mil). Tabela larga ainda é o ponto em que o pdfsift custa mais que o texto corrido, e é por isso que o <code>find</code>, descrito a seguir, importa.</p>
<h2>O experimento com agentes</h2>
<p>Medir a saída não responde à pergunta que importa: um agente, com a ferramenta na mão, fica melhor? Montei um experimento para responder, e ele não é um benchmark fixo. <strong>O pdfsift mudou entre uma rodada e outra, de propósito</strong>: cada rodada mostrou uma falha, eu corrigi, e a rodada seguinte media o resultado. O registro completo, rodada por rodada (com o que não deu certo), está em <code>evals/agents/diario.md</code> no repositório.</p>
<p><strong>Método.</strong> Cada pergunta tem um gabarito conferido na imagem da página, e o corretor é um script, sem juiz de LLM (número com tolerância, trecho ou expressão regular). Cada pergunta roda em duas condições, com o mesmo PDF e a mesma pergunta:</p>
<ul>
<li><strong>C (padrão):</strong> o agente tem só as ferramentas de sempre (<code>pdftotext</code>, <code>grep</code> e afins) e nenhuma menção ao pdfsift.</li>
<li><strong>S (pdfsift):</strong> o mesmo, mais o pdfsift instalado e o trecho de instruções que o repositório fornece para colar no <code>AGENTS.md</code> (o arquivo de instruções do projeto que o agente lê). Nada é proibido: o agente escolhe o que usar.</li>
</ul>
<p>Um par é uma tarefa nas duas condições. O custo é o total de tokens que o harness (o programa que executa o agente) reporta, entrada e saída, e inclui o contexto fixo dele, que dilui as diferenças. Nas primeiras rodadas usei subagentes Claude Haiku; nas últimas, <strong>modelos gratuitos</strong> (do OpenCode e do OpenRouter) dentro de uma caixa de areia do OpenCode (uma pasta por condição, só leitura, com os programas liberados um a um), para ver o que acontece com modelos que desconfiam menos do que o Haiku. Dois tipos de pergunta: <strong>armadilhas</strong>, escolhidas porque o <code>pdftotext</code> devolve o valor da linha ou da coluna vizinha (como o Gini acima), e <strong>perguntas comuns</strong> (o título de uma seção, uma nota de rodapé, uma célula de tabela sem armadilha).</p>
<h3>O que cada rodada mostrou</h3>
<div class="scroll-x" tabindex="0" role="group" aria-label="Tabela: O que cada rodada mostrou (rolável)">
  <table class="tabela-lista" role="table">
    <thead role="rowgroup">
      <tr role="row"><th scope="col" role="columnheader">Rodada (versão)</th><th scope="col" role="columnheader">Modelo</th><th scope="col" role="columnheader">Tarefas</th><th scope="col" role="columnheader">Acertos C → S</th><th scope="col" role="columnheader">Custo de S contra C</th></tr>
    </thead>
    <tbody role="rowgroup">
      <tr role="row"><th scope="row" role="rowheader" data-label="Rodada (versão)">1 (1.0.0)</th><td role="cell" data-label="Modelo">Haiku</td><td role="cell" data-label="Tarefas">29, ferramenta imposta</td><td role="cell" data-label="Acertos C → S">83/87 → 83/87</td><td role="cell" data-label="Custo de S contra C">S <strong>gastou mais</strong></td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Rodada (versão)">2 (1.0.0 + 1.1 em preparo)</th><td role="cell" data-label="Modelo">Haiku</td><td role="cell" data-label="Tarefas">20 fáceis</td><td role="cell" data-label="Acertos C → S">19 → 20</td><td role="cell" data-label="Custo de S contra C">−0,8% na média</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Rodada (versão)">3 (1.0.0 + 1.1 em preparo)</th><td role="cell" data-label="Modelo">Haiku</td><td role="cell" data-label="Tarefas">20 difíceis</td><td role="cell" data-label="Acertos C → S">20 → 20</td><td role="cell" data-label="Custo de S contra C">−3,9% na média, −46% de chamadas</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Rodada (versão)">4 (1.1.0 em preparo)</th><td role="cell" data-label="Modelo">Haiku</td><td role="cell" data-label="Tarefas">12 armadilhas</td><td role="cell" data-label="Acertos C → S">12 → 12</td><td role="cell" data-label="Custo de S contra C">−8,2% na média, −54% de chamadas</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Rodada (versão)">5c (1.1.2)</th><td role="cell" data-label="Modelo">Nemotron 3 Ultra</td><td role="cell" data-label="Tarefas">5 armadilhas</td><td role="cell" data-label="Acertos C → S">2 → 5</td><td role="cell" data-label="Custo de S contra C">−60%</td></tr>
    </tbody>
  </table>
</div>
<p>A rodada 1 foi um fracasso útil: com o pdfsift como única ferramenta permitida, os agentes empataram no acerto e gastaram mais tokens. As causas estavam na saída (tabelas marcadas do Census repetiam a legenda e as notas em todas as células; linhas longas deixavam o <code>grep</code> caro) e no uso (o agente lia o documento inteiro em vez de procurar). Dali saíram o <code>find</code> e o corte das legendas repetidas nas tabelas. Nas rodadas com o Haiku, o ganho de custo vem das tabelas grandes e das perguntas de página de título, e o acerto empata porque o Haiku <strong>desconfia</strong> do <code>pdftotext</code> embaralhado e paga para se recuperar (renderiza a página como imagem, por exemplo). A armadilha vira custo, não erro. Foi com um modelo gratuito que o erro apareceu: na rodada 5c, o fluxo padrão errou 3 das 5 armadilhas sem desconfiar de nenhuma (valores da célula vizinha), e com o pdfsift o modelo acertou as 5.</p>
<p>Uma lição da rodada 5: uma correção de estrutura (uma lista do formulário 1040-ES virar tabela) encareceu uma pergunta vizinha, porque o <code>find</code> passou a devolver duas tabelas parecidas. Foi corrigido (a tabela sem legenda passou a levar como legenda a frase de dois-pontos que a antecede), mas a lição é que o experimento precisa ser repetido depois de cada correção, não só nas perguntas que a motivaram.</p>
<h3>Rodada 6: quatro modelos gratuitos (parcial)</h3>
<p>A rodada 6 juntou as 12 armadilhas e as 20 perguntas comuns, com quatro modelos gratuitos de três famílias: DeepSeek V4.1 Flash, MiMo V2.6 Flash e Nemotron 3.5 Super (os três do OpenCode) e Nemotron 3 Ultra (OpenRouter), todos com o binário da versão 1.1.2. <strong>Ela é parcial</strong>: as cotas gratuitas acabam antes de todas as tarefas rodarem, e cada uma só renova uma vez por dia. Fechei a conta em 11 de dezembro de 2026, e só entram nela os pares completos (C e S da mesma tarefa, sem erro de execução). O DeepSeek completou as 32 tarefas; nos outros três modelos, faltam tarefas. As que rodarem depois vão para o diário, não para este artigo.</p>
<div class="scroll-x" tabindex="0" role="group" aria-label="Tabela: Rodada 6: quatro modelos gratuitos (parcial) (rolável)">
  <table class="tabela-lista" role="table">
    <thead role="rowgroup">
      <tr role="row"><th scope="col" role="columnheader">Modelo</th><th scope="col" role="columnheader">Conjunto</th><th scope="col" role="columnheader">Pares</th><th scope="col" role="columnheader">C certas</th><th scope="col" role="columnheader">S certas</th><th scope="col" role="columnheader">Tokens médios C</th><th scope="col" role="columnheader">Tokens médios S</th></tr>
    </thead>
    <tbody role="rowgroup">
      <tr role="row"><th scope="row" role="rowheader" data-label="Modelo">Nemotron 3 Ultra</th><td role="cell" data-label="Conjunto">armadilhas</td><td role="cell" data-label="Pares">9</td><td role="cell" data-label="C certas">5</td><td role="cell" data-label="S certas">9</td><td role="cell" data-label="Tokens médios C">60.721</td><td role="cell" data-label="Tokens médios S">20.053</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Modelo">Nemotron 3 Ultra</th><td role="cell" data-label="Conjunto">comuns</td><td role="cell" data-label="Pares">3</td><td role="cell" data-label="C certas">3</td><td role="cell" data-label="S certas">3</td><td role="cell" data-label="Tokens médios C">83.215</td><td role="cell" data-label="Tokens médios S">14.568</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Modelo">DeepSeek V4.1 Flash</th><td role="cell" data-label="Conjunto">armadilhas</td><td role="cell" data-label="Pares">12</td><td role="cell" data-label="C certas">11</td><td role="cell" data-label="S certas">12</td><td role="cell" data-label="Tokens médios C">63.315</td><td role="cell" data-label="Tokens médios S">19.073</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Modelo">DeepSeek V4.1 Flash</th><td role="cell" data-label="Conjunto">comuns</td><td role="cell" data-label="Pares">20</td><td role="cell" data-label="C certas">20</td><td role="cell" data-label="S certas">20</td><td role="cell" data-label="Tokens médios C">39.208</td><td role="cell" data-label="Tokens médios S">15.793</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Modelo">MiMo V2.6 Flash</th><td role="cell" data-label="Conjunto">armadilhas</td><td role="cell" data-label="Pares">2</td><td role="cell" data-label="C certas">2</td><td role="cell" data-label="S certas">2</td><td role="cell" data-label="Tokens médios C">110.699</td><td role="cell" data-label="Tokens médios S">19.077</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Modelo">MiMo V2.6 Flash</th><td role="cell" data-label="Conjunto">comuns</td><td role="cell" data-label="Pares">2</td><td role="cell" data-label="C certas">2</td><td role="cell" data-label="S certas">2</td><td role="cell" data-label="Tokens médios C">62.289</td><td role="cell" data-label="Tokens médios S">11.706</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Modelo">Nemotron 3.5 Super</th><td role="cell" data-label="Conjunto">armadilhas</td><td role="cell" data-label="Pares">11</td><td role="cell" data-label="C certas">10</td><td role="cell" data-label="S certas">10</td><td role="cell" data-label="Tokens médios C">92.049</td><td role="cell" data-label="Tokens médios S">57.011</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Modelo">Nemotron 3.5 Super</th><td role="cell" data-label="Conjunto">comuns</td><td role="cell" data-label="Pares">2</td><td role="cell" data-label="C certas">2</td><td role="cell" data-label="S certas">2</td><td role="cell" data-label="Tokens médios C">70.854</td><td role="cell" data-label="Tokens médios S">57.708</td></tr>
    </tbody>
  </table>
</div>
<p>Somando os pares: nas <strong>armadilhas</strong> (34 pares), o fluxo padrão acertou 28 e o pdfsift 33, com 58% menos tokens no total e o pdfsift mais barato em 29 dos 34 pares. Nas <strong>perguntas comuns</strong> (27 pares), o acerto empatou (27 contra 27), com 62% menos tokens no total e o pdfsift mais barato em 26 dos 27. Os erros do fluxo padrão nas armadilhas foram todos do mesmo tipo: o valor da linha ou da coluna vizinha, respondido sem desconfiança (o Nemotron 3 Ultra caiu em 4 das 9).</p>
<app-grafico
  tipo="barras"
  titulo="Tokens médios por par na rodada 6 (C: padrão, S: pdfsift)"
  resumo="Em todos os grupos de modelo e conjunto o pdfsift (S) gastou menos tokens em média que o fluxo padrão (C); a diferença é grande no DeepSeek, no MiMo e no Nemotron 3 Ultra e menor no Nemotron 3.5 Super."
  unidade="tokens"
  eixoX="Modelo e conjunto"
  eixoY="Tokens médios por par"
  fonte="evals/agents/diario.md, rodada 6, só pares completos até 2026-12-11 (resultado parcial, binário 1.1.2)"
  dados="&#123;&quot;categorias&quot;:[&quot;Nemotron 3 Ultra, armadilhas (9)&quot;,&quot;Nemotron 3 Ultra, comuns (3)&quot;,&quot;DeepSeek, armadilhas (12)&quot;,&quot;DeepSeek, comuns (20)&quot;,&quot;MiMo, armadilhas (2)&quot;,&quot;MiMo, comuns (2)&quot;,&quot;Nemotron 3.5, armadilhas (11)&quot;,&quot;Nemotron 3.5, comuns (2)&quot;],&quot;series&quot;:[&#123;&quot;nome&quot;:&quot;C (padrão)&quot;,&quot;valores&quot;:[60721,83215,63315,39208,110699,62289,92049,70854]&#125;,&#123;&quot;nome&quot;:&quot;S (pdfsift)&quot;,&quot;valores&quot;:[20053,14568,19073,15793,19077,11706,57011,57708]&#125;],&quot;colunaCategoria&quot;:&quot;Modelo e conjunto&quot;&#125;"
/>
<p>O gráfico mostra a direção, não uma estatística: os grupos têm de 2 a 20 pares, e o número entre parênteses é o de pares de cada um. Os seis pares em que o pdfsift custou mais explicam bem onde ainda perde:</p>
<ul>
<li><strong>Número impresso da página</strong> (DeepSeek, folio da Tabela 8 do relatório do Federal Reserve: 54 mil contra 36 mil tokens). O pdfsift remove o rodapé, e o agente teve de abrir as páginas e rodar o <code>pdftotext</code> para achar o número impresso. Isso virou funcionalidade na 1.2.0, descrita a seguir, e foi medido de novo com a 1.3.0 (abaixo).</li>
<li><strong>Tabela larga</strong> (DeepSeek, um valor da tabela de renda do Census: 32 mil contra 26 mil, os dois certos). É a limitação de tamanho que aparece nas medições de saída.</li>
<li><strong>Quatro do Nemotron 3.5</strong>, que explora muito antes de responder (<code>info</code>, a página inteira) e, em dois desses pares, teve chamadas bloqueadas pela caixa de areia.</li>
</ul>
<p><strong>A 1.3.0 no par do número impresso.</strong> Rodei de novo, com o DeepSeek e o binário 1.3.0, as duas armadilhas de página do relatório do Federal Reserve. No folio da Tabela 8, o pdfsift caiu de 54 mil para 19 mil tokens, em duas chamadas: o <code>find</code> devolveu <code>p.25 (printed 23)</code>, e o agente respondeu sem abrir o rodapé. O fluxo padrão acertou de novo, com 68 mil tokens (contra 36 mil na rodada 6). Na pergunta da página do arquivo onde está a Tabela 5, foram 19 mil contra 54 mil, os dois certos. É um par por tarefa, e a variação do fluxo padrão (36 mil e 68 mil na mesma pergunta) mostra quanto um par só pesa pouco.</p>
<app-nota n="1">O Nemotron 3.5 costuma passar um diretório de trabalho inventado (<code>/scratchpad/...</code>, <code>/workspace</code>) nas chamadas de shell, e o OpenCode nega a chamada como diretório externo. Isso bloqueou o pdfsift (não o <code>pdftotext</code>) em três tarefas. É um artefato do ambiente de teste, não um resultado do pdfsift: os números do Nemotron 3.5 subestimam a ferramenta. Não mudei a regra no meio da rodada, para não misturar protocolos.</app-nota>
<h3>O que isso prova, e o que não prova</h3>
<ul>
<li><strong>O critério ainda não foi demonstrado com rigor.</strong> Os grupos são pequenos (2 a 20 pares), cada par rodou uma vez, e a variação de um mesmo agente entre execuções é da ordem de 1 a 2 mil tokens.</li>
<li><strong>Só modelos gratuitos na rodada 6</strong>, de quatro modelos, e os tokens do OpenCode incluem a leitura de cache, então não se comparam diretamente com os do Haiku. Com o Haiku, que desconfia do <code>pdftotext</code>, o acerto empatou; o ganho de acerto aparece nos modelos mais fracos.</li>
<li><strong>As cotas interromperam a rodada.</strong> Só o DeepSeek completou as 32 tarefas; nos outros três modelos faltam tarefas, que continuam rodando e vão para o diário. Uma execução sem resposta conta como erro do modelo e não é repetida, porque repetir até sair resposta seria escolher o resultado.</li>
<li><strong>Os dois lados do experimento são meus:</strong> eu escrevi as tarefas e o pdfsift, e escolhi as armadilhas para enganar o <code>pdftotext</code>. Por isso as perguntas comuns existem: o pdfsift não pode perder nelas.</li>
<li><strong>O experimento teve defeitos que corrigi no caminho</strong>, e eles estão no diário: uma execução que rodou fora da caixa de areia, arquivos que sobravam de uma execução para a seguinte (agora a caixa é limpa a cada execução), um tempo limite que não funcionava no Windows e respostas emendadas que o corretor contava como vazias.</li>
<li><strong>A rodada 6 inteira usou o binário 1.1.2</strong>, para não misturar versões dentro dela. A 1.3.0 só foi medida nas duas tarefas de página, com um modelo.</li>
</ul>
<h2>Recursos para agentes</h2>
<ul>
<li><strong><code>find</code>: onde está o fato.</strong>&ngsp;<code>pdfsift find arquivo.pdf termo...</code> responde &quot;onde está X&quot; sem ler o documento: cada resultado traz a página, o caminho da seção e a menor unidade útil (a frase, o item de lista ou, numa tabela, a legenda, o cabeçalho e a linha achada). Ignora maiúsculas e acentos, e vários termos valem como &quot;ou&quot;. Em tabela larga, mostra só a coluna do rótulo e a coluna citada. A mesma pergunta do Gini:</li>
</ul>
<pre><code class="language-console"><span class="token command"><span class="token shell-symbol important">$</span> <span class="token bash language-bash">pdfsift <span class="token function">find</span> p60-279.pdf Gini <span class="token number">1996</span> <span class="token parameter variable">--pages</span> <span class="token number">40</span></span></span>
<span class="token output">p.40 (printed 34) · Table A-4b. Selected Measures of Household Income Dispersion: 1967 to 2022—Con.
| Year | Gini index of income inequality |
| --- | --- |
| 1996 | 0.455 |
(columns shown: 2 of 19)
1 hit (showing 1); if a hit is not enough, read its page: pdfsift p60-279.pdf --pages 40</span></code></pre>
<p>  O agente recebe o valor e o nome da coluna em seis linhas, em vez de contar 14 posições.</p>
<ul>
<li><strong>Número impresso da página (1.2.0).</strong> Repare em <code>p.40 (printed 34)</code>: a página 40 do arquivo é a 34 impressa no rodapé. O <code>find</code> mostra o número impresso quando ele difere da posição no arquivo (o <code>--json</code> traz <code>printed_page</code>). Ele vem dos rótulos de página do PDF (<code>/PageLabels</code>) ou, se não houver, de um numeral sozinho no cabeçalho ou no rodapé. Antes, quem recebesse a pergunta &quot;o que diz a página 23?&quot; precisava reler a página com outra ferramenta para descobrir o número impresso.</li>
<li><strong>Tabela que continua na página seguinte</strong> sai em um pedaço por página, inclusive a que sai como bloco de texto por posição (desde a 1.3.0), cada um depois do marcador da sua página, para a citação de página ficar certa. Quando o PDF não repete o cabeçalho, a primeira linha do pedaço faz as vezes de cabeçalho, como se a página fosse convertida sozinha. Na tabela de arborização:</li>
</ul>
<pre><code class="language-text">| *Bougainvillea glabra* | Bougainville | 6 | 0,26% | E |

&lt;!-- page: 7 --&gt;
| *Dracaena spp.* | Drassena | 6 | 0,26% | E |
|---|---|---|---|---|
| *Paubrasilia echinata* | Pau-brasil | 6 | 0,26% | N |</code></pre>
<p>  Aqui <code>Dracaena spp.</code> virou &quot;cabeçalho&quot; da página 7, porque o PDF não repete o cabeçalho; é uma limitação conhecida desse formato.</p>
<ul>
<li><strong><code>info</code>, <code>toc</code> e <code>--pages</code>.</strong>&ngsp;<code>info</code> diz o tamanho em tokens antes de ler (o relatório do Census tem <code>~84.1k tokens</code>) e sugere o próximo comando; <code>toc</code> lista as seções com as páginas; <code>--pages</code> converte só o que interessa.</li>
<li><strong>Instruções prontas.</strong> O trecho para o <code>AGENTS.md</code> e a Agent Skill da pasta <code>integrations/</code> ensinam o caminho barato: <code>find</code> primeiro, responder e parar se o resultado já traz a resposta, abrir só a página do resultado quando não traz.</li>
</ul>
<h2>Como usar</h2>
<p>O pdfsift vem como binário único, com o PDFium junto:</p>
<div class="scroll-x" tabindex="0" role="group" aria-label="Tabela: Como usar (rolável)">
  <table class="tabela-lista" role="table">
    <thead role="rowgroup">
      <tr role="row"><th scope="col" role="columnheader">Canal</th><th scope="col" role="columnheader">Comando</th></tr>
    </thead>
    <tbody role="rowgroup">
      <tr role="row"><th scope="row" role="rowheader" data-label="Canal">npm, sem instalar</th><td role="cell" data-label="Comando"><code>npx @vitorsilverio/pdfsift arquivo.pdf</code></td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Canal">npm, global</th><td role="cell" data-label="Comando"><code>npm install -g @vitorsilverio/pdfsift</code></td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Canal">PyPI, sem instalar</th><td role="cell" data-label="Comando"><code>uvx pdfsift arquivo.pdf</code> ou <code>pipx run pdfsift arquivo.pdf</code></td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Canal">PyPI, global</th><td role="cell" data-label="Comando"><code>uv tool install pdfsift</code> ou <code>pipx install pdfsift</code></td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Canal">Homebrew</th><td role="cell" data-label="Comando"><code>brew install vitorsilverio/tap/pdfsift</code></td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Canal">Scripts</th><td role="cell" data-label="Comando"><code>install.sh</code> (Linux, macOS) e <code>install.ps1</code> (Windows), nas releases do GitHub</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Canal">Cargo</th><td role="cell" data-label="Comando"><code>cargo install pdfsift</code> (o PDFium vem à parte)</td></tr>
    </tbody>
  </table>
</div>
<p>O fluxo para documentos grandes tem três passos: <code>info</code> mostra páginas, se há páginas escaneadas e o tamanho estimado em tokens; <code>toc</code> lista as seções com as páginas; <code>--pages</code> converte só o que interessa.</p>
<pre><code class="language-console"><span class="token command"><span class="token shell-symbol important">$</span> <span class="token bash language-bash">pdfsift info colunas.pdf</span></span>
<span class="token output">file: colunas.pdf
pages: 3
pdf version: 1.4
title: Colunas Estreitas, Hifenização e Ligaduras
encrypted: no
tagged: yes
outline: none
page size: 420 x 595 pt (A5)
text: 3/3 pages
images: 0
markdown: ~1.7k tokens (6869 chars); largest page: 2 (~672 tokens)
next: pdfsift colunas.pdf</span></code></pre>
<p>(Omiti as linhas <code>creator</code>, <code>producer</code>, <code>created</code> e <code>modified</code>.)</p>
<pre><code class="language-console"><span class="token command"><span class="token shell-symbol important">$</span> <span class="token bash language-bash">pdfsift toc fw9.pdf</span></span>
<span class="token output">&lt;!-- toc from headings; 6 pages -->
- Request for Taxpayer Identification Number and Certification (pp. 1-6)
  - Part I Taxpayer Identification Number (TIN) (p. 1)
  - Part II Certification (p. 1)
  - General Instructions (pp. 1-3)
    - Backup Withholding (pp. 2-3)
[…]</span></code></pre>
<p>(Omiti linhas do <code>toc</code>.) Outros recursos:</p>
<ul>
<li><strong>Imagens</strong> são gravadas como arquivos e referenciadas no Markdown como <code>![legenda](caminho)</code>; JPEG é copiado sem recodificar. <code>--no-images</code> desliga.</li>
<li><strong><code>--json</code></strong> devolve o mesmo conteúdo como itens com a página de cada um, num esquema versionado (<code>&quot;schema&quot;: 1</code>).</li>
<li><strong>Códigos de saída</strong> estáveis (0 sucesso, 1 arquivo ilegível, 2 argumentos inválidos, 3 PDF com senha, 4 sem texto) e mensagens de erro que dizem o que fazer. Por exemplo, <code>pdfsift fw9.pdf --pages 99</code> termina com <code>error: fw9.pdf: --pages asks for page 99, but it has 6 pages; choose pages within 1-6</code> e código 2.</li>
<li><strong>Servidor MCP</strong> (<em>Model Context Protocol</em>, protocolo para agentes chamarem ferramentas) com quatro ferramentas: <code>pdf_info</code>, <code>pdf_toc</code>, <code>pdf_search</code> (o <code>find</code>) e <code>pdf_to_markdown</code>. No Claude Code: <code>claude mcp add pdfsift -- npx -y @vitorsilverio/pdfsift mcp</code>. Conferi o <code>initialize</code>, a lista das quatro ferramentas e uma chamada de <code>pdf_toc</code> falando JSON-RPC direto com o servidor.</li>
<li>A saída é <strong>determinística</strong>: o mesmo PDF dá o mesmo Markdown, verificado na integração contínua em Linux, macOS e Windows. Licença MIT ou Apache-2.0.</li>
</ul>
<h2>Limitações</h2>
<ul>
<li>O experimento com agentes é parcial e usa modelos gratuitos, com poucos pares por grupo (veja acima). Não demonstra o critério com rigor estatístico.</li>
<li>Tabelas muito largas ainda incham a saída (Census, <em>Economic Indicators</em>), embora o <code>find</code> as reduza a duas colunas.</li>
<li>Tabelas com células mescladas, em PDF sem tags (LaTeX, LibreOffice), saem como bloco de código com o texto por posição.</li>
<li>Algumas tabelas de formulário, como a &quot;SE/ENTÃO&quot; do W-9, perdem a relação linha a linha.</li>
<li>O <code>toc</code> depende do que o PDF permite detectar: em documentos sem índice, alguns parágrafos viram &quot;títulos&quot; (5 falsos em 70 no teste de terceiros).</li>
<li>O número impresso da página só aparece quando o PDF tem rótulos de página ou um numeral isolado no cabeçalho ou rodapé.</li>
<li>Não faz OCR: página escaneada sai como imagem, com aviso. Figura vetorial sem nenhum texto não é renderizada.</li>
<li>Binários para Linux (x86_64, aarch64), macOS (x86_64, arm64) e Windows (x86_64, arm64); não há build para musl/Alpine. Só rodei os exemplos no Windows x64.</li>
</ul>
<h2>Glossário</h2>
<div class="scroll-x" tabindex="0" role="group" aria-label="Tabela: Glossário (rolável)">
  <table class="tabela-lista" role="table">
    <thead role="rowgroup">
      <tr role="row"><th scope="col" role="columnheader">Termo</th><th scope="col" role="columnheader">O que é</th></tr>
    </thead>
    <tbody role="rowgroup">
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">pdfsift</th><td role="cell" data-label="O que é">Ferramenta de linha de comando que converte PDF em Markdown estruturado, só com heurísticas (sem modelo de IA, sem OCR, sem rede).</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Vibe coding</th><td role="cell" data-label="O que é">Programar descrevendo o que se quer a um modelo de IA e aceitando o código que ele gera. No pdfsift, eu dirigi o projeto e o Claude Code escreveu o código.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Claude Code</th><td role="cell" data-label="O que é">Agente de programação da Anthropic, que escreve código, roda comandos e testes e faz commits.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Agente (de IA)</th><td role="cell" data-label="O que é">Programa em que um modelo de linguagem decide quais ferramentas chamar (shell, busca, leitura de arquivo) para cumprir uma tarefa.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">PDFium</th><td role="cell" data-label="O que é">Biblioteca de PDF de código aberto usada pelo Chrome; o pdfsift a usa para ler glifos, fontes, imagens e links.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Glifo</th><td role="cell" data-label="O que é">Desenho de um caractere numa fonte; o PDF guarda glifos posicionados, não texto estruturado.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo"><code>pdftotext</code></th><td role="cell" data-label="O que é">Ferramenta de linha de comando que extrai texto de PDF; aqui, a versão 4.00 da família Xpdf.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo"><code>pdftotext -layout</code></th><td role="cell" data-label="O que é">Modo do <code>pdftotext</code> que preserva a posição horizontal; deixa colunas lado a lado na mesma linha.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Markdown / GFM</th><td role="cell" data-label="O que é">Formato de texto com marcações simples (<code>#</code> para título, <code>-</code> para lista); GFM (<em>GitHub Flavored Markdown</em>) acrescenta tabelas com \`</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">MCP (Model Context Protocol)</th><td role="cell" data-label="O que é">Protocolo aberto pelo qual agentes de IA chamam ferramentas externas.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo"><code>find</code></th><td role="cell" data-label="O que é">Subcomando do pdfsift (no MCP, <code>pdf_search</code>) que acha um termo e devolve página, seção e a frase ou linha de tabela, sem ler o documento todo.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Número impresso (folio)</th><td role="cell" data-label="O que é">Número de página impresso na própria página, que pode diferir da posição dela no arquivo (a capa e o sumário contam na posição, não no folio).</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Token</th><td role="cell" data-label="O que é">Unidade de texto que um modelo lê e cobra.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Heurística</th><td role="cell" data-label="O que é">Regra prática, explicável, que resolve bem a maioria dos casos sem garantia para todos.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">OCR</th><td role="cell" data-label="O que é">Reconhecimento óptico de caracteres: transforma imagem de texto em texto.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Agent Skill</th><td role="cell" data-label="O que é">Pasta com instruções (<code>SKILL.md</code>) que ensina um agente a usar uma ferramenta.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo"><code>AGENTS.md</code></th><td role="cell" data-label="O que é">Arquivo de instruções do projeto que agentes de programação carregam automaticamente.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Condição C / S</th><td role="cell" data-label="O que é">Neste experimento, C é o agente com o fluxo padrão (<code>pdftotext</code>, <code>grep</code>) e S é o mesmo agente com o pdfsift e o trecho de instruções.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Armadilha</th><td role="cell" data-label="O que é">Pergunta escolhida porque o <code>pdftotext</code> devolve o valor da linha ou da coluna vizinha, ou perde o rótulo.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">OpenCode</th><td role="cell" data-label="O que é">Agente de programação de código aberto, usado aqui para rodar modelos gratuitos numa caixa de areia.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Harness</th><td role="cell" data-label="O que é">Programa que executa o agente, chama as ferramentas e reporta os tokens gastos.</td></tr>
    </tbody>
  </table>
</div>
<h2>Comandos</h2>
<div class="scroll-x" tabindex="0" role="group" aria-label="Tabela: Comandos (rolável)">
  <table class="tabela-lista" role="table">
    <thead role="rowgroup">
      <tr role="row"><th scope="col" role="columnheader">Comando</th><th scope="col" role="columnheader">O que faz</th></tr>
    </thead>
    <tbody role="rowgroup">
      <tr role="row"><th scope="row" role="rowheader" data-label="Comando"><code>npx @vitorsilverio/pdfsift arquivo.pdf</code></th><td role="cell" data-label="O que faz">Converte o PDF sem instalar.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Comando"><code>npm install -g @vitorsilverio/pdfsift</code></th><td role="cell" data-label="O que faz">Instala o <code>pdfsift</code> globalmente pelo npm.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Comando"><code>uvx pdfsift arquivo.pdf</code> / <code>pipx run pdfsift arquivo.pdf</code></th><td role="cell" data-label="O que faz">Converte sem instalar, pelo PyPI.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Comando"><code>uv tool install pdfsift</code> / <code>pipx install pdfsift</code></th><td role="cell" data-label="O que faz">Instala pelo PyPI.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Comando"><code>brew install vitorsilverio/tap/pdfsift</code></th><td role="cell" data-label="O que faz">Instala pelo Homebrew.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Comando"><code>cargo install pdfsift</code></th><td role="cell" data-label="O que faz">Compila do crates.io (o PDFium é obtido à parte).</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Comando"><code>pdfsift arquivo.pdf</code></th><td role="cell" data-label="O que faz">Imprime o Markdown na saída padrão.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Comando"><code>pdfsift arquivo.pdf --no-images</code></th><td role="cell" data-label="O que faz">Converte sem gravar imagens.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Comando"><code>pdfsift arquivo.pdf --pages 4-7</code></th><td role="cell" data-label="O que faz">Converte só as páginas indicadas (<code>&quot;3&quot;</code>, <code>&quot;2-4&quot;</code>, <code>&quot;1,5-7&quot;</code>).</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Comando"><code>pdfsift arquivo.pdf --json</code></th><td role="cell" data-label="O que faz">Mesmo conteúdo como itens JSON.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Comando"><code>pdfsift info arquivo.pdf</code></th><td role="cell" data-label="O que faz">Páginas, texto, digitalização, tags, tamanho em tokens e próximo comando.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Comando"><code>pdfsift toc arquivo.pdf</code></th><td role="cell" data-label="O que faz">Sumário com as páginas de cada seção.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Comando"><code>pdfsift find arquivo.pdf termo...</code></th><td role="cell" data-label="O que faz">Onde o termo aparece: página (com o número impresso, se diferir), seção e a frase ou linha de tabela.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Comando"><code>pdfsift find arquivo.pdf termo --pages 40</code></th><td role="cell" data-label="O que faz">Limita os resultados às páginas indicadas.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Comando"><code>pdfsift mcp</code></th><td role="cell" data-label="O que faz">Inicia o servidor MCP por entrada e saída padrão.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Comando"><code>claude mcp add pdfsift -- npx -y @vitorsilverio/pdfsift mcp</code></th><td role="cell" data-label="O que faz">Registra o servidor MCP no Claude Code.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Comando"><code>pdftotext -layout arquivo.pdf -</code></th><td role="cell" data-label="O que faz">Extrai o texto preservando a posição horizontal (a linha de base da comparação).</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Comando"><code>pdftotext -layout -f 40 -l 40 arquivo.pdf - | grep &quot;^1996&quot;</code></th><td role="cell" data-label="O que faz">Extrai só a página 40 e filtra as linhas que começam com 1996.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Comando"><code>python -I evals/answerability.py</code> / <code>python -I evals/third_party.py</code></th><td role="cell" data-label="O que faz">Rodam os testes de respondibilidade e de PDFs de terceiros do repositório.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Comando"><code>python -I evals/agents/opencode_sandbox.py run --out DIR --model M TAREFAS...</code></th><td role="cell" data-label="O que faz">Roda o experimento com agentes na caixa de areia do OpenCode (precisa do OpenCode e de cota do modelo).</td></tr>
    </tbody>
  </table>
</div>
<h2>Conclusão</h2>
<p>O pdfsift converte PDF em Markdown estruturado, para que um agente receba títulos, listas, tabelas e páginas em vez de texto corrido e não precise improvisar comandos para reconstruir a estrutura; o <code>find</code> leva o agente direto à página e à linha da tabela. Usa o PDFium e heurísticas, é offline e determinístico, e foi todo escrito pelo Claude Code sob a minha direção. Nas medições de saída, ele deixa a resposta intacta em 44 dos 44 casos estruturais (contra 10 do <code>pdftotext</code>) e acerta mais parágrafos, títulos e linhas de tabela em PDFs reais de terceiros, ao custo de uma saída cerca de 20% maior nesse conjunto.</p>
<p>Se o agente fica melhor, é a pergunta que vale: na rodada parcial com modelos gratuitos, o pdfsift acertou mais nas armadilhas (33 contra 28 em 34 pares), empatou nas perguntas comuns (27 contra 27) e foi mais barato na maioria dos pares (29 de 34 e 26 de 27). É um sinal consistente e coerente com o critério que defini, mas é de amostra pequena e de modelos gratuitos, e o resto da rodada, que continua rodando, fica registrado no diário. Para experimentar, rode <code>npx @vitorsilverio/pdfsift arquivo.pdf</code>. O código, a documentação, os testes e o diário do experimento estão em <a href="https://github.com/vitorsilverio/pdfsift" target="_blank" rel="noopener">github.com/vitorsilverio/pdfsift</a>.</p>
<h3>Para ir além</h3>
<ul>
<li>Para ver um PDF por dentro, leia <a routerLink="/artigos/assinatura-pdf-pades-icp-brasil">Assinatura digital de PDF por dentro: PAdES, carimbo do tempo e validação de longo prazo, com ICP-Brasil</a>.</li>
</ul>
<h2>Referências</h2>
<ul>
<li>Rodrigues, V. S. — <em>pdfsift</em> 1.3.0: <code>README.md</code>, <code>CHANGELOG.md</code>, <code>docs/usage.md</code> e <code>integrations/</code>. <a href="https://github.com/vitorsilverio/pdfsift" target="_blank" rel="noopener">github.com/vitorsilverio/pdfsift</a></li>
<li>Rodrigues, V. S. — <code>evals/answerability.py</code> e <code>evals/third_party.py</code>, com gabaritos em <code>evals/questions.json</code> e <code>evals/third_party/</code>. <a href="https://github.com/vitorsilverio/pdfsift/tree/main/evals" target="_blank" rel="noopener">github.com/vitorsilverio/pdfsift/tree/main/evals</a></li>
<li>Rodrigues, V. S. — <code>evals/agents/diario.md</code> (registro de cada rodada do experimento com agentes) e <code>evals/agents/README.md</code>. <a href="https://github.com/vitorsilverio/pdfsift/tree/main/evals/agents" target="_blank" rel="noopener">github.com/vitorsilverio/pdfsift/tree/main/evals/agents</a></li>
<li>Rodrigues, V. S. — <em>Agent integrations</em> (Agent Skill, trecho para <code>AGENTS.md</code>, MCP). <a href="https://github.com/vitorsilverio/pdfsift/tree/main/integrations" target="_blank" rel="noopener">github.com/vitorsilverio/pdfsift/tree/main/integrations</a></li>
<li>Pacote do pdfsift no PyPI. <a href="https://pypi.org/project/pdfsift/" target="_blank" rel="noopener">pypi.org/project/pdfsift</a></li>
<li>Projeto PDFium — <span lang="en">PDFium</span>. <a href="https://pdfium.googlesource.com/pdfium/" target="_blank" rel="noopener">pdfium.googlesource.com/pdfium</a></li>
<li>Model Context Protocol — <span lang="en">What is the Model Context Protocol (MCP)?</span>&ngsp;<a href="https://modelcontextprotocol.io/" target="_blank" rel="noopener">modelcontextprotocol.io</a></li>
<li>Anthropic — <span lang="en">Claude Code</span>. <a href="https://claude.com/product/claude-code" target="_blank" rel="noopener">claude.com/product/claude-code</a></li>
<li>OpenCode — documentação dos modelos, incluindo os modelos gratuitos usados no experimento. <a href="https://opencode.ai/docs/zen/" target="_blank" rel="noopener">opencode.ai/docs/zen</a></li>
<li>Glyph &amp; Cog, LLC — <code>pdftotext</code> (Xpdf) 4.00, usado como linha de base.</li>
<li>Documentos de teste: Form W-9 do IRS e relatório P60-279 do Census (domínio público, obras do governo dos EUA, 17 U.S.C. 105); Silva, M. C.; Baldotto, L. — &quot;Inventário e diagnóstico da arborização urbana de Florestal/MG&quot; (Zenodo, 2026, doi:10.5281/zenodo.18880565, CC BY 4.0). O PDF de duas colunas é um documento de teste do próprio repositório. Demais documentos do corpus conforme <code>THIRD_PARTY_LICENSES</code> e <code>tests/corpus/MANIFEST.toml</code>.</li>
</ul>
`,
})
export class ArticlePdfsiftMarkdownParaAgentesVibeCoding {}
