import { LTR_SPAN_RE } from './ltr-spans.js';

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

/**
 * Isolates embedded LTR technical spans inside RTL prose using standard Unicode isolates (LRI + PDI).
 * Safe to call repeatedly — already-isolated tokens are left untouched.
 */
export function isolateBidiSpans(input: string): string {
  if (!input) return input;
  const sentenceEnd = input.trimEnd().length;
  return input.replace(LTR_SPAN_RE, (match, pathGroup, offset: number, full: string) => {
    // Preserve leading whitespace when matching standalone API paths like " /v1/models"
    if (pathGroup && match.startsWith(' ')) {
      return ` ${wrapLri(pathGroup)}`;
    }
    const prevChar = offset > 0 ? full[offset - 1] : '';
    const end = offset + match.length;
    const nextChar = full[end] ?? '';
    const isUrl = /^https?:\/\//.test(match);
    if (
      prevChar === UNICODE_BIDI.LRI &&
      (nextChar === UNICODE_BIDI.PDI || (isUrl && match.includes(UNICODE_BIDI.PDI)))
    ) {
      return match;
    }
    if (
      end === sentenceEnd &&
      // A colon or Arabic question mark can be literal in a URL path. Only split it after a host or port.
      ((/^(?:https?:\/\/|[\w.+-]+@).+\.$/.test(match) && !match.endsWith('..')) ||
        /^https?:\/\/[\w.-]+(?::\d+)?[:؟]$/.test(match)) &&
      !/[?#"'\u2066-\u2069]/.test(match)
    ) {
      const prefix = full.slice(0, offset);
      if (
        /^[^\p{L}]*(?=\p{L})[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(prefix) &&
        !/[\u2066-\u2069]|[<("'`]\s*$/.test(prefix)
      ) {
        return wrapLri(match.slice(0, -1)) + match.slice(-1);
      }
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
