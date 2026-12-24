// Keep this matcher importable by the Node smoke tests before TypeScript is built.
const spans = [
  /`[^`\n]+`/,
  /https?:\/\/[^\s<>()]+/,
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
