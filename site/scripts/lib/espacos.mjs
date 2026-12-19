// Espaço entre duas tags inline no template de um post.
//
// O compilador do Angular (preserveWhitespaces: false, o padrão) apaga todo nó
// de texto que só tem espaço em branco. Em `<strong>a</strong> <em>b</em>` o
// espaço do meio some e o leitor vê "ab". `&ngsp;` é a entidade do Angular para
// "este espaço fica": vira um espaço comum no HTML final.
//
// Só troca espaço entre duas tags inline (abertura ou fechamento) e nunca dentro
// de <pre>, onde o Angular já preserva tudo e os tokens do Prism são <span>.

const INLINE = 'a|abbr|b|cite|code|em|i|kbd|mark|q|s|small|strong|sub|sup|time|u|var|span|app-traducao|app-nota';
const ENTRE_INLINE = new RegExp(`(<\\/?(?:${INLINE})\\b[^>]*>)[ \\t\\r\\n]+(?=<\\/?(?:${INLINE})\\b)`, 'g');

/** Troca o espaço em branco entre duas tags inline por `&ngsp;`, fora de <pre>. Idempotente. */
export function preservaEspacosInline(html) {
  return html
    .split(/(<pre\b[\s\S]*?<\/pre>)/)
    .map((parte) => (parte.startsWith('<pre') ? parte : parte.replace(ENTRE_INLINE, '$1&ngsp;')))
    .join('');
}
