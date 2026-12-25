// Persian in a terminal. A few terminals join and reorder the letters themselves. The rest print them one by one from the left, so for those we do it here.
// Each letter in its own Unicode shapes: alone, end, start, middle.
const FORMS = Object.fromEntries([
  ['آ', 0xfe81, 2], ['أ', 0xfe83, 2], ['ؤ', 0xfe85, 2], ['ئ', 0xfe89, 4], ['ا', 0xfe8d, 2], ['ب', 0xfe8f, 4], ['پ', 0xfb56, 4], ['ت', 0xfe95, 4], ['ث', 0xfe99, 4], ['ج', 0xfe9d, 4], ['چ', 0xfb7a, 4], ['ح', 0xfea1, 4], ['خ', 0xfea5, 4],
  ['د', 0xfea9, 2], ['ذ', 0xfeab, 2], ['ر', 0xfead, 2], ['ز', 0xfeaf, 2], ['ژ', 0xfb8a, 2], ['س', 0xfeb1, 4], ['ش', 0xfeb5, 4], ['ص', 0xfeb9, 4], ['ض', 0xfebd, 4], ['ط', 0xfec1, 4], ['ظ', 0xfec5, 4], ['ع', 0xfec9, 4], ['غ', 0xfecd, 4],
  ['ف', 0xfed1, 4], ['ق', 0xfed5, 4], ['ک', 0xfb8e, 4], ['گ', 0xfb92, 4], ['ل', 0xfedd, 4], ['م', 0xfee1, 4], ['ن', 0xfee5, 4], ['ه', 0xfee9, 4], ['و', 0xfeed, 2], ['ی', 0xfbfc, 4], ['ء', 0xfe80, 1],
].map(([c, at, n]) => [c, Array.from({ length: n }, (_, i) => String.fromCharCode(at + i))]));
const FA = /[؀-ۿ]/, isLetter = (c) => c in FORMS, opens = (c) => isLetter(c) && FORMS[c].length === 4;

function shape(word) {
  let out = ''; const w = [...word];
  for (let i = 0; i < w.length; i++) {
    const c = w[i]; if (c === '‌') continue; if (!isLetter(c)) { out += c; continue; }
    const before = i > 0 && opens(w[i - 1]) && FORMS[c].length > 1; let next = w[i + 1];
    if (c === 'ل' && next === 'ا') { out += before ? 'ﻼ' : 'ﻻ'; i++; continue; }
    const after = opens(c) && next && isLetter(next) && FORMS[next].length > 1, f = FORMS[c]; out += f[after ? (before ? 3 : 2) : before ? 1 : 0] ?? f[0];
  }
  return out;
}

/** One line in the order a terminal without right-to-left support has to print it. */
export function visual(line) {
  if (!FA.test(line)) return line; const [, pad, body] = /^(\s*)(.*)$/s.exec(line);
  // Runs of Latin text and runs of digits keep their own order. Everything else is turned round.
  const runs = body.match(/[۰-۹]+(?:[٫.:][۰-۹]+)*|[!-~]+(?:\s+[!-~]+)*|[^!-~۰-۹]+/g) || [];
  return pad + runs.reverse().map((r) => (/^[!-~۰-۹]/.test(r) ? r : [...shape(r)].reverse().join(''))).join('');
}

const env = globalThis.process?.env ?? {}, own = env.FILMOTH_RTL ? env.FILMOTH_RTL === 'terminal' : ['Apple_Terminal', 'mintty'].includes(env.TERM_PROGRAM) || +env.VTE_VERSION >= 5800 || !!env.KONSOLE_VERSION;
export const forTerminal = (text, tty) => (!tty || own ? text : text.split('\n').map(visual).join('\n'));
export const digits = (n) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]).replace(/(?<=[۰-۹])\.(?=[۰-۹])/g, '٫');
