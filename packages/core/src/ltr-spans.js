// Keep this matcher importable by the Node smoke tests before TypeScript is built.
const code = /`[^`\n]+`/;
const url = /https?:\/\/[^\s<>()]+/;

// Inline math stays on one line. An escaped dollar belongs to the expression.
// Keep groups non-capturing: the isolator uses capture 1 for standalone paths.
const single = /(?<![\\$])\$(?![\s$])/.source;
const double = /(?<!\\)\$\$/.source;
const atom = /(?:[^$`\\\r\n]|\\[^\r\n])/.source;
export const MATH_RE = new RegExp(
  `${double}${atom}+\\$\\$|${single}${atom}+(?<!\\s)\\$(?!\\d)`, 'g'
);

// Consume complete spans first so a closing dollar cannot start a new buffer.
// A double delimiter can be split after the first closing dollar.
const pending = `(?:${double}${atom}*\\$?|${single}${atom}*)\\\\?$`;
const mathTokens = new RegExp(
  `${code.source}|${url.source}|${MATH_RE.source}|(${pending})`, 'g'
);
// "$2" could still become "$2x$". Release prices at punctuation, whitespace or full cents.
const settledPrice = /^\$[\d,]+(?:\.\d{2}$|(?:\.\d{1,2})?(?:[\s!?:;،؛؟)]|\.(?!\d)))/;
const MAX_MATH_LENGTH = 2048;

export function pendingMathStart(text) {
  if (!text.includes('$')) return -1;
  for (const match of text.matchAll(mathTokens)) {
    // A stray dollar must not hold back the rest of a long message.
    if (match[1] && match[1].length <= MAX_MATH_LENGTH && !settledPrice.test(match[1])) {
      return match.index;
    }
  }
  return -1;
}

const spans = [
  code,
  url,
  MATH_RE,
  /[\w.+-]+@[\w-]+\.[\w.-]+/,
  /(?:^|\s)(\/[A-Za-z0-9._\-/?=&%#]+)/,
  /\b(?:GET|POST|PUT|PATCH|DELETE)\s+\/[A-Za-z0-9._\-/?=&%#]*/,
  /\b[A-Za-z]:\\(?:[\w.-]+\\)*[\w.-]+\b\\?/,
  /(?<![\w.-])@[\w.-]+\/[\w.-]+(?:@[\w.+-]+)?\b/,
  /(?<![\w-])--[A-Za-z][\w-]*\b/,
  /\b[A-Za-z0-9_]+(?:@[A-Za-z0-9._-]+)?\/[A-Za-z0-9._-]+\b/,
  /\bv?\d+\.\d+(?:\.\d+)?(?:-[A-Za-z0-9.-]+)?/,
  /\$[0-9,]+(?:\.\d{1,2})?/,
];

export const LTR_SPAN_RE = new RegExp(spans.map((span) => span.source).join('|'), 'g');
