export const UNICODE_BIDI = {
  LRI: '\u2066', // Left-to-Right Isolate
  RLI: '\u2067', // Right-to-Left Isolate
  FSI: '\u2068', // First-Strong Isolate
  PDI: '\u2069', // Pop Directional Isolate
  LRM: '\u200E',
  RLM: '\u200F',
} as const;

export function wrapLri(text: string): string {
  if (!text) return text;
  if (text.startsWith(UNICODE_BIDI.LRI) && text.endsWith(UNICODE_BIDI.PDI)) {
    return text;
  }
  return `${UNICODE_BIDI.LRI}${text}${UNICODE_BIDI.PDI}`;
}

export function wrapRli(text: string): string {
  if (!text) return text;
  if (text.startsWith(UNICODE_BIDI.RLI) && text.endsWith(UNICODE_BIDI.PDI)) {
    return text;
  }
  return `${UNICODE_BIDI.RLI}${text}${UNICODE_BIDI.PDI}`;
}

// Matches inline code spans, URLs, emails, unix/API paths, CLI flags, and semantic versions/prices
const LTR_SPAN_RE =
  /(`[^`\n]+`|https?:\/\/[^\s<>()]+|[\w.+-]+@[\w-]+\.[\w.-]+|(?:^|\s)(\/[A-Za-z0-9._\-/?=&%#]+)|\b(?:GET|POST|PUT|PATCH|DELETE)\s+\/[A-Za-z0-9._\-/?=&%#]*|\b[A-Za-z0-9_]+(?:@[A-Za-z0-9._-]+)?\/[A-Za-z0-9._-]+\b|\bv?\d+\.\d+(?:\.\d+)?(?:-[A-Za-z0-9.-]+)?|\$[0-9,]+(?:\.\d{1,2})?)/g;

/**
 * Isolates embedded LTR technical spans inside RTL prose using standard Unicode isolates (LRI + PDI).
 * Safe to call repeatedly — already-isolated tokens are left untouched.
 */
export function isolateBidiSpans(input: string): string {
  if (!input) return input;
  return input.replace(LTR_SPAN_RE, (match, _group, pathGroup, offset: number, full: string) => {
    // Preserve leading whitespace when matching standalone API paths like " /v1/models"
    if (pathGroup && match.startsWith(' ')) {
      return ` ${wrapLri(pathGroup)}`;
    }
    const prevChar = offset > 0 ? full[offset - 1] : '';
    const nextChar = full[offset + match.length] ?? '';
    if (prevChar === UNICODE_BIDI.LRI && nextChar === UNICODE_BIDI.PDI) {
      return match;
    }
    return wrapLri(match);
  });
}

/**
 * Strips all Unicode isolate control characters for clean copying or plain-text export.
 */
export function stripBidiIsolates(input: string): string {
  return input.replace(/[\u2066-\u2069]/g, '');
}
