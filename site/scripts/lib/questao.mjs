// Bloco ```questao do rascunho -> <app-questao …>enunciado, alternativas e comentário</app-questao>.
// Questão de prova (concurso) no formato da banca: uma alternativa por linha e a resposta
// escondida num <details> nativo (funciona sem JavaScript e no HTML pré-renderizado).
//
//   ```questao Item 3 · múltipla escolha
//   tipo: multipla            (ou certo-errado)
//   resposta: E               (letra; ou certo | errado)
//   fonte: https://…          (opcional; só para questão real)
//   autoria: propria          (opcional; "Questão de minha autoria, no estilo da banca")
//   ---
//   Enunciado em **Markdown inline** (linhas em branco separam parágrafos).
//
//   A) primeira alternativa
//   B) segunda alternativa
//   ---
//   Comentário (Markdown inline), mostrado só depois de "Ver resposta".
//   ```
//
// A linha de abertura (depois de `questao`) é o rótulo: "Item 3 · múltipla escolha" ou, para
// questão real, "Cebraspe 2024 · TCE-PR". Questão malformada é ignorada com aviso.

import { escapaArroba, paragrafosNota } from './nota.mjs';

const esc = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const LETRAS = 'ABCDE';

/**
 * Separa o bloco em [metadados, enunciado+alternativas, comentário] pelas linhas `---`.
 * @param {string} texto @returns {string[]}
 */
export function secoesQuestao(texto) {
  return texto
    .replace(/\r\n/g, '\n')
    .split(/^[ \t]*---[ \t]*$/m)
    .map((s) => s.replace(/^\n+|\s+$/g, ''));
}

/**
 * Interpreta o corpo (parte 2): enunciado e alternativas `A) texto`.
 * Linha que não começa com letra+`)` depois da primeira alternativa continua a anterior.
 * @param {string} corpo
 * @returns {{ enunciado: string, alternativas: { letra: string, texto: string }[] }}
 */
export function parseCorpo(corpo) {
  const enun = [];
  const alts = [];
  for (const bruta of corpo.split('\n')) {
    const linha = bruta.trim();
    const m = /^\(?([A-Z])\)\s*(.*)$/.exec(linha);
    if (m && (alts.length > 0 || m[1] === 'A')) {
      alts.push({ letra: m[1], texto: m[2].trim() });
    } else if (alts.length > 0) {
      if (linha) alts[alts.length - 1].texto += ` ${linha}`;
    } else {
      enun.push(bruta);
    }
  }
  return { enunciado: enun.join('\n').trim(), alternativas: alts };
}

/**
 * @param {string} rotulo linha de abertura da cerca
 * @param {string} texto conteúdo da cerca
 * @param {(md: string) => string} renderInline
 * @returns {{ html: string | null, erros: string[] }}
 */
export function tagQuestao(rotulo, texto, renderInline) {
  const nome = `questão "${rotulo || '(sem rótulo)'}"`;
  const falha = (msg) => ({ html: null, erros: [`${nome}: ${msg} (ignorada)`] });
  const partes = secoesQuestao(texto);
  if (partes.length < 2)
    return falha('faltam as seções separadas por --- (metadados --- enunciado)');
  if (partes.length > 3)
    return falha('mais de dois separadores --- (metadados, corpo, comentário)');

  const meta = {};
  for (const linha of partes[0].split('\n')) {
    const m = /^\s*([a-zç]+)\s*:\s*(.*?)\s*$/i.exec(linha);
    if (m) meta[m[1].toLowerCase()] = m[2];
    else if (linha.trim()) return falha(`linha de metadados inválida "${linha.trim()}"`);
  }

  const tipo = meta.tipo;
  if (tipo !== 'multipla' && tipo !== 'certo-errado')
    return falha('tipo deve ser "multipla" ou "certo-errado"');
  if (!meta.resposta) return falha('falta "resposta:"');
  if (meta.fonte && !/^https?:\/\/\S+$/.test(meta.fonte))
    return falha(`fonte deve ser um link http(s): "${meta.fonte}"`);
  if (meta.autoria && meta.autoria !== 'propria')
    return falha(`autoria só aceita "propria": "${meta.autoria}"`);
  if (meta.fonte && meta.autoria) return falha('fonte (questão real) e autoria própria juntas');

  const { enunciado, alternativas } = parseCorpo(partes[1]);
  if (!enunciado) return falha('enunciado vazio');

  let resposta;
  let lista = '';
  if (tipo === 'multipla') {
    resposta = meta.resposta.toUpperCase();
    if (alternativas.length < 2)
      return falha('múltipla escolha precisa de pelo menos 2 alternativas');
    if (alternativas.length > LETRAS.length) return falha('no máximo 5 alternativas (A a E)');
    for (let i = 0; i < alternativas.length; i++) {
      if (alternativas[i].letra !== LETRAS[i])
        return falha(
          `alternativas fora de ordem: esperava ${LETRAS[i]}), veio ${alternativas[i].letra})`,
        );
      if (!alternativas[i].texto) return falha(`alternativa ${alternativas[i].letra}) vazia`);
    }
    if (!alternativas.some((a) => a.letra === resposta))
      return falha(
        `resposta "${meta.resposta}" não está entre as alternativas (A a ${alternativas.at(-1).letra})`,
      );
    const inline = (md) => escapaArroba(renderInline(md));
    lista =
      '<ol class="q-alternativas">\n' +
      alternativas.map((a) => `  <li>${inline(a.texto)}</li>`).join('\n') +
      '\n</ol>\n';
  } else {
    resposta = meta.resposta.toLowerCase();
    if (resposta !== 'certo' && resposta !== 'errado')
      return falha(`resposta de certo-errado deve ser "certo" ou "errado": "${meta.resposta}"`);
    if (alternativas.length > 0)
      return falha('certo-errado não tem alternativas (A), B)…); remova-as ou use tipo: multipla');
  }

  const inline = (md) => escapaArroba(renderInline(md));
  const paras = (md) =>
    paragrafosNota(md)
      .map((p) => `  <p>${inline(p)}</p>`)
      .join('\n');
  const comentario = partes[2] ? paragrafosNota(partes[2]) : [];

  const attrs =
    ` rotulo="${esc(rotulo)}" tipo="${tipo}" resposta="${esc(resposta)}"` +
    (meta.fonte ? ` fonte="${esc(meta.fonte)}"` : '') +
    (meta.autoria ? ' autoria="propria"' : '');
  const com = comentario.length
    ? `<div class="q-comentario">\n${comentario.map((p) => `  <p>${inline(p)}</p>`).join('\n')}\n</div>\n`
    : '';
  return {
    html: `<app-questao${attrs}>\n<div class="q-enunciado">\n${paras(enunciado)}\n</div>\n${lista}${com}</app-questao>\n`,
    erros: [],
  };
}
