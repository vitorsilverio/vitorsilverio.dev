import { Component } from '@angular/core';
import { Questao } from '../../../shared/questao/questao';

@Component({
  imports: [Questao],
  selector: 'app-article-o-que-e-norma-juridica',
  template: `
<p>Sou desenvolvedor e estou estudando para concursos de TI no setor público. Nunca estudei direito. Na primeira vez que abri um edital de &quot;Legislação aplicada à TI&quot; (LGPD, Lei de Licitações, Lei de Acesso à Informação), os artigos pareciam escritos num idioma que eu não falava: &quot;decreto regulamentar&quot;, &quot;ente federativo&quot;, &quot;art. 37, <em>caput</em>&quot;. Esta é a primeira lição do curso em que registro o que aprendo, <strong>começando do absoluto zero</strong>.</p>
<p>Aqui você vai entender o que é uma <strong>norma jurídica</strong> (a unidade básica de tudo o que vem depois), por que o direito se divide em público e privado, o que diferencia uma regra de um princípio, e como a <strong>Constituição Federal de 1988 (CF/88)</strong> organiza o Estado brasileiro: os três Poderes e os quatro tipos de ente (União, estados, Distrito Federal e municípios). Não precisa de nenhum conhecimento prévio de direito. A lição cobre os arts. 1º e 2º e o art. 18 da Constituição.</p>
<h2>O problema: a prova assume que você já sabe isso</h2>
<p>Um item de prova de Legislação de TI costuma ser assim:</p>
<blockquote>
<p><strong>Certo ou errado?</strong> Os municípios, por serem apenas divisões administrativas dos estados, não possuem autonomia política.</p>
</blockquote>
<p>Para acertar, não adianta decorar a LGPD. Você precisa saber o que é autonomia, o que é um ente federativo e onde isso está escrito. Mais adiante no curso, quando eu chegar em &quot;decreto estadual&quot; ou &quot;instrução normativa&quot;, todas as perguntas voltam para este alicerce: <strong>quem manda em quê, e com que força</strong>.</p>
<p>(Resposta: errado. O art. 18 da Constituição diz que União, estados, Distrito Federal e municípios são &quot;todos autônomos&quot;. Já vamos chegar lá.)</p>
<h2>Norma jurídica: uma regra de conduta com consequência</h2>
<p>Uma <strong>norma jurídica</strong> é uma regra de conduta, imposta pelo Estado, que diz o que se deve, pode ou não pode fazer e <strong>o que acontece com quem descumprir</strong>. A forma típica é um &quot;se... então...&quot;:</p>
<ul>
<li>Se alguém dirige acima do limite, então paga multa.</li>
<li>Se o órgão público nega informação sem justificativa, então responde por isso.</li>
</ul>
<p>Você já conhece o formato: é um <code>if</code>. A diferença para um <code>if</code> de programa é quem o executa. No código, o runtime. Na norma, o Estado, por meio de juízes, órgãos de controle e da própria administração. E o que uma norma tem de especial em relação a um conselho ou a uma regra de etiqueta é a <strong>coercibilidade</strong>: o descumprimento pode ser respondido com força organizada (multa, indenização, perda do cargo, prisão).</p>
<p>Uma analogia que me ajudou: pense em uma API pública com contrato (a documentação). O contrato diz o que cada endpoint aceita e devolve. A norma é o contrato da vida em sociedade; a diferença é que, se você violar, quem aplica a &quot;resposta de erro&quot; é o Estado.</p>
<p>&quot;Norma&quot; é o gênero. <strong>Lei</strong>, decreto, portaria, resolução e a própria Constituição são espécies de norma. Na lição 2 eu separo cada uma delas.</p>
<h2>Direito público e direito privado</h2>
<p>O direito se divide em dois grandes ramos.</p>
<ul>
<li><strong>Direito privado:</strong> regula a relação entre particulares em pé de igualdade. Contrato de aluguel, compra e venda, casamento.</li>
<li><strong>Direito público:</strong> regula o Estado e sua relação com os cidadãos, em que o Estado fala com <strong>autoridade</strong> (cobra imposto, multa, desapropria, nega ou concede um benefício). O direito constitucional, o administrativo e o tributário são ramos do direito público.</li>
</ul>
<p>A distinção é a mais importante do começo do curso, porque a <strong>lógica da permissão se inverte</strong>:</p>
<div class="scroll-x" tabindex="0" role="group" aria-label="Tabela: Direito público e direito privado (rolável)">
  <table class="tabela-lista" role="table">
    <thead role="rowgroup">
      <tr role="row"><th scope="col" role="columnheader">Quem age</th><th scope="col" role="columnheader">Particular</th><th scope="col" role="columnheader">Administração Pública</th></tr>
    </thead>
    <tbody role="rowgroup">
      <tr role="row"><th scope="row" role="rowheader">Pode fazer</th><td role="cell" data-label="Particular">tudo o que a lei <strong>não proíbe</strong></td><td role="cell" data-label="Administração Pública">só o que a lei <strong>autoriza</strong></td></tr>
      <tr role="row"><th scope="row" role="rowheader">Raciocínio</th><td role="cell" data-label="Particular">lista de bloqueio (<em>denylist</em>)</td><td role="cell" data-label="Administração Pública">lista de permissão (<em>allowlist</em>)</td></tr>
    </tbody>
  </table>
</div>
<p>Para o particular, a base está no art. 5º, II, da Constituição: &quot;ninguém será obrigado a fazer ou deixar de fazer alguma coisa senão em virtude de lei&quot;. Para a administração, a doutrina ensina o inverso, e o tema volta na lição sobre os princípios da Administração Pública (a legalidade do art. 37). Por ora, guarde a imagem: <strong>o servidor público trabalha com allowlist</strong>. Se a lei não autorizou o ato, ele não pode praticá-lo.</p>
<h2>Regra e princípio</h2>
<p>Dentro da Constituição e das leis há dois tipos de norma.</p>
<ul>
<li><strong>Regra:</strong> descreve uma situação e a consequência, e funciona no esquema tudo ou nada. Ou se aplica, ou não. Exemplo: o art. 18, §1º, da Constituição diz &quot;Brasília é a Capital Federal&quot;. Não há meio-termo.</li>
<li><strong>Princípio:</strong> aponta uma direção, um valor a ser realizado na maior medida possível. Pode ceder em parte diante de outro princípio. Exemplo: a dignidade da pessoa humana (art. 1º, III).</li>
</ul>
<p>Em linguagem de código: regra é um <code>if/else</code>; princípio é uma restrição de projeto, como &quot;o sistema deve ser seguro&quot; ou &quot;a interface deve ser acessível&quot;. Você mede quanto cumpriu e, às vezes, precisa equilibrar dois princípios que puxam em sentidos opostos (privacidade e transparência, por exemplo, aparecem de novo nas lições de LAI e LGPD).</p>
<h2>O Estado e os três Poderes</h2>
<p>O <strong>Estado</strong> é a organização política de um povo sobre um território, com um governo que detém o poder de mandar. Para ninguém concentrar esse poder, a Constituição o divide. O art. 2º diz:</p>
<blockquote>
<p>&quot;São Poderes da União, independentes e harmônicos entre si, o Legislativo, o Executivo e o Judiciário.&quot; (CF/88, art. 2º)</p>
</blockquote>
<p>Cada Poder tem uma função principal, e a Constituição diz quem o exerce:</p>
<div class="scroll-x" tabindex="0" role="group" aria-label="Tabela: O Estado e os três Poderes (rolável)">
  <table class="tabela-lista" role="table">
    <thead role="rowgroup">
      <tr role="row"><th scope="col" role="columnheader">Poder</th><th scope="col" role="columnheader">Função principal</th><th scope="col" role="columnheader">Quem exerce</th><th scope="col" role="columnheader">Onde está</th></tr>
    </thead>
    <tbody role="rowgroup">
      <tr role="row"><th scope="row" role="rowheader" data-label="Poder">Legislativo</th><td role="cell" data-label="Função principal">fazer as leis</td><td role="cell" data-label="Quem exerce">Congresso Nacional: Câmara dos Deputados e Senado Federal</td><td role="cell" data-label="Onde está">art. 44</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Poder">Executivo</th><td role="cell" data-label="Função principal">executar as leis e administrar</td><td role="cell" data-label="Quem exerce">Presidente da República, auxiliado pelos Ministros de Estado</td><td role="cell" data-label="Onde está">art. 76</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Poder">Judiciário</th><td role="cell" data-label="Função principal">aplicar as leis e resolver conflitos</td><td role="cell" data-label="Quem exerce">STF, STJ, tribunais e juízes (lista no art. 92)</td><td role="cell" data-label="Onde está">art. 92</td></tr>
    </tbody>
  </table>
</div>
<p>Uma analogia de software: o Legislativo escreve a especificação, o Executivo roda o sistema e o Judiciário é o tribunal de recursos que decide quando duas partes discordam da interpretação. Na prática, cada Poder também exerce, em escala menor, funções dos outros, e um fiscaliza o outro. Esse sistema de controles recíprocos é o de <strong>freios e contrapesos</strong>; as lições seguintes mostram exemplos concretos.</p>
<p>As palavras do art. 2º são cobradas ao pé da letra: <strong>independentes e harmônicos</strong>. Independentes significa que um Poder não se submete a outro. Harmônicos, que precisam conviver sem guerra institucional.</p>
<h2>A Federação: quatro tipos de ente</h2>
<p>O Brasil é uma <strong>Federação</strong>: o poder é dividido não só entre funções (os três Poderes), mas também entre <strong>níveis de governo</strong>, cada um com governo próprio. O art. 1º abre a Constituição:</p>
<blockquote>
<p>&quot;A República Federativa do Brasil, formada pela união indissolúvel dos Estados e Municípios e do Distrito Federal, constitui-se em Estado Democrático de Direito e tem como fundamentos: [...]&quot; (CF/88, art. 1º, <em>caput</em>)</p>
</blockquote>
<p>E o art. 18 detalha:</p>
<blockquote>
<p>&quot;A organização político-administrativa da República Federativa do Brasil compreende a União, os Estados, o Distrito Federal e os Municípios, todos autônomos, nos termos desta Constituição.&quot; (CF/88, art. 18, <em>caput</em>)</p>
</blockquote>
<p>Ou seja, os <strong>entes federativos</strong> são quatro:</p>
<ol>
<li><strong>União:</strong> o ente federal, que fala por todo o país (o governo federal).</li>
<li><strong>Estados.</strong></li>
<li><strong>Distrito Federal:</strong> o ente da capital, citado à parte dos estados e dos municípios.</li>
<li><strong>Municípios.</strong></li>
</ol>
<p><strong>Autonomia</strong> não é soberania. Ente autônomo tem governo, finanças e capacidade de legislar <em>dentro dos limites da Constituição</em>, mas não pode se separar do país. A <strong>soberania</strong> pertence ao Brasil como um todo (é o primeiro fundamento do art. 1º). Por isso o art. 1º fala em união <strong>indissolúvel</strong>: nenhum estado ou município pode se retirar.</p>
<p><strong>Cuidado com a pegadinha do art. 1º versus o art. 18.</strong> O art. 1º diz que a República é formada pela união de &quot;Estados e Municípios e do Distrito Federal&quot;, sem citar a União, porque a União é a própria expressão da Federação, não uma das partes que se unem. O art. 18 já lista os quatro. Se a questão citar &quot;três entes&quot; ou esquecer os municípios, está errada. E uma afirmação de que os municípios não têm autonomia política, como no item do início, também.</p>
<p>O §1º do art. 18 acrescenta: &quot;Brasília é a Capital Federal.&quot;</p>
<h2>Os fundamentos da República (art. 1º, I a V)</h2>
<p>O art. 1º lista cinco <strong>fundamentos</strong>: as bases sobre as quais o Estado se apoia. Aparecem muito em prova, em ordem:</p>
<ol>
<li>a soberania;</li>
<li>a cidadania;</li>
<li>a dignidade da pessoa humana;</li>
<li>os valores sociais do trabalho e da livre iniciativa;</li>
<li>o pluralismo político.</li>
</ol>
<p>Um mnemônico que eu uso: <strong>SO-CI-DI-VA-PLU</strong>: <strong>So</strong>berania, <strong>Ci</strong>dadania, <strong>Di</strong>gnidade, <strong>Va</strong>lores sociais do trabalho e da livre iniciativa, <strong>Plu</strong>ralismo político.</p>
<p>E o parágrafo único resume a origem do poder: &quot;Todo o poder emana do povo, que o exerce por meio de representantes eleitos ou diretamente, nos termos desta Constituição.&quot; Em resumo: em regra o povo age por representantes eleitos e, nos casos que a própria Constituição prevê, age diretamente.</p>
<h2>Treinando: como a banca cobra</h2>
<p>Itens de minha autoria, no estilo das bancas, para fixar (não são questões reais de prova). Tente responder antes de abrir a resposta.</p>
<app-questao rotulo="Item 1 · certo-errado" tipo="certo-errado" resposta="certo" autoria="propria">
<div class="q-enunciado">
  <p>Segundo a Constituição Federal, a organização político-administrativa da República compreende a União, os estados, o Distrito Federal e os municípios, todos autônomos.</p>
</div>
<div class="q-comentario">
  <p>É a cópia do art. 18, <em>caput</em>.</p>
</div>
</app-questao>
<app-questao rotulo="Item 2 · certo-errado" tipo="certo-errado" resposta="errado" autoria="propria">
<div class="q-enunciado">
  <p>Os Poderes da União são o Legislativo, o Executivo e o Judiciário, subordinados entre si na ordem em que foram citados.</p>
</div>
<div class="q-comentario">
  <p>Art. 2º: são &quot;independentes e harmônicos entre si&quot;. Não há subordinação.</p>
</div>
</app-questao>
<app-questao rotulo="Item 3 · múltipla escolha" tipo="multipla" resposta="E" autoria="propria">
<div class="q-enunciado">
  <p>Qual das opções NÃO é fundamento da República Federativa do Brasil?</p>
</div>
<ol class="q-alternativas">
  <li>soberania</li>
  <li>cidadania</li>
  <li>pluralismo político</li>
  <li>dignidade da pessoa humana</li>
  <li>separação dos Poderes</li>
</ol>
<div class="q-comentario">
  <p>A separação dos Poderes está no art. 2º, não na lista de fundamentos do art. 1º. A banca gosta de misturar o que está em artigos vizinhos.</p>
</div>
</app-questao>
<h2>Pontos de atenção</h2>
<ul>
<li><strong>Allowlist x denylist:</strong> particular pode o que a lei não proíbe; administração, só o que a lei autoriza.</li>
<li><strong>Art. 2º:</strong> Poderes <strong>independentes e harmônicos</strong>. Sinônimos de &quot;subordinados&quot; ou &quot;hierárquicos&quot; tornam o item errado.</li>
<li><strong>Art. 18:</strong> quatro entes, <strong>todos autônomos</strong>. Município é ente federativo, não mera divisão do estado.</li>
<li><strong>Art. 1º cita Estados, Municípios e DF; o art. 18 inclui a União.</strong> Não confunda.</li>
<li><strong>Autonomia não é soberania.</strong> Soberania é do Brasil; os entes têm autonomia.</li>
<li><strong>Fundamentos (art. 1º), SO-CI-DI-VA-PLU:</strong> são cinco. &quot;Separação dos Poderes&quot; e &quot;federalismo&quot; não estão na lista (aparecem em outros artigos).</li>
<li><strong>Regra x princípio:</strong> regra, tudo ou nada; princípio, valor a ser realizado na maior medida possível.</li>
<li><strong>Brasília é a Capital Federal</strong> (art. 18, §1º).</li>
</ul>
<h2>Conclusão</h2>
<p>Uma norma jurídica é uma regra de conduta com consequência imposta pelo Estado. O direito público lida com o Estado em posição de autoridade, e nele a administração só faz o que a lei autoriza. A Constituição divide o poder entre funções (Legislativo, Executivo e Judiciário, independentes e harmônicos, art. 2º) e entre níveis de governo (União, estados, Distrito Federal e municípios, todos autônomos, art. 18). Com isso você já consegue ler o início de qualquer lei de TI e saber de onde ela tira sua autoridade.</p>
<p><strong>Na próxima lição</strong>, vemos as espécies de norma (emenda constitucional, lei complementar, lei ordinária, medida provisória, decreto) e o que cada uma pode regular.</p>
<h2>Glossário</h2>
<div class="scroll-x" tabindex="0" role="group" aria-label="Tabela: Glossário (rolável)">
  <table class="tabela-lista" role="table">
    <thead role="rowgroup">
      <tr role="row"><th scope="col" role="columnheader">Termo</th><th scope="col" role="columnheader">O que é</th></tr>
    </thead>
    <tbody role="rowgroup">
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Norma jurídica</th><td role="cell" data-label="O que é">Regra de conduta imposta pelo Estado, com consequência para quem a descumprir. Gênero que abrange Constituição, lei, decreto, portaria etc.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Coercibilidade</th><td role="cell" data-label="O que é">Possibilidade de o Estado impor o cumprimento da norma pela força organizada (multa, prisão, indenização).</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Direito privado</th><td role="cell" data-label="O que é">Ramo que regula relações entre particulares em igualdade (contratos, família, propriedade).</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Direito público</th><td role="cell" data-label="O que é">Ramo que regula o Estado e sua relação com os cidadãos, em que o Estado atua com autoridade.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Regra</th><td role="cell" data-label="O que é">Norma que descreve situação e consequência, aplicada no esquema tudo ou nada.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Princípio</th><td role="cell" data-label="O que é">Norma que indica um valor ou direção a ser realizado na maior medida possível, podendo ceder em parte diante de outro.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Constituição Federal de 1988 (CF/88)</th><td role="cell" data-label="O que é">A norma máxima do Brasil: organiza o Estado, divide os Poderes e fixa os direitos fundamentais.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Estado</th><td role="cell" data-label="O que é">Organização política de um povo sobre um território, com governo que detém o poder de mandar.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Poderes (Legislativo, Executivo, Judiciário)</th><td role="cell" data-label="O que é">As três funções do Estado: fazer as leis, executá-las e aplicá-las nos conflitos (art. 2º).</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Freios e contrapesos</th><td role="cell" data-label="O que é">Controles recíprocos entre os Poderes, para que nenhum concentre o poder.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Federação</th><td role="cell" data-label="O que é">Forma de Estado em que o poder é dividido entre níveis de governo autônomos.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Ente federativo</th><td role="cell" data-label="O que é">Cada um dos quatro níveis de governo da Federação: União, estados, Distrito Federal e municípios (art. 18).</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">União</th><td role="cell" data-label="O que é">Ente federativo que fala pelo país como um todo (o governo federal).</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Autonomia</th><td role="cell" data-label="O que é">Capacidade de o ente ter governo, finanças e legislação próprios dentro dos limites da Constituição.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Soberania</th><td role="cell" data-label="O que é">Poder supremo do Estado brasileiro, que pertence ao país como um todo, não aos entes.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Fundamentos da República</th><td role="cell" data-label="O que é">As cinco bases do art. 1º: soberania, cidadania, dignidade da pessoa humana, valores sociais do trabalho e da livre iniciativa, pluralismo político.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo"><em>Caput</em></th><td role="cell" data-label="O que é">Do latim &quot;cabeça&quot;: o texto principal do artigo, antes de parágrafos e incisos.</td></tr>
      <tr role="row"><th scope="row" role="rowheader" data-label="Termo">Allowlist / denylist</th><td role="cell" data-label="O que é">Analogia usada aqui: lista do que é permitido (administração) e lista do que é proibido (particular).</td></tr>
    </tbody>
  </table>
</div>
<h2>Referências</h2>
<ul>
<li>Brasil. <em>Constituição da República Federativa do Brasil de 1988</em>, texto compilado, Planalto: arts. 1º, 2º, 5º II, 18, 44, 76 e 92. Consultado em 19/12/2026. <a href="https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm" target="_blank" rel="noopener">https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm</a></li>
</ul>
<p><em>Curso: Legislação de TI para concursos · Módulo 0, lição 1.</em></p>
`,
})
export class ArticleOQueENormaJuridica {}
