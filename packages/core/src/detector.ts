import type { BidiDirection } from './types.js';
import { stripBidiIsolates } from './isolator.js';
import { MATH_RE } from './ltr-spans.js';

// Arabic, Persian, Urdu, Hebrew, Syriac, Thaana, Arabic Presentation Forms
// Arabic-Indic and Extended Arabic-Indic digits are weak directional characters.
const STRONG_RTL_RE = /(?![\u0660-\u0669\u06F0-\u06F9])[\u0590-\u05FF\u0600-\u06FF\u0700-\u074F\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;
const STRONG_LTR_RE = /[A-Za-z\u00C0-\u024F\u0400-\u04FF]/g;

/**
 * Counts strong RTL and LTR characters outside code, URLs and math.
 */
export function countStrongDirectionalChars(input: string): { rtl: number; ltr: number } {
  const stripped = input
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(MATH_RE, ' ');

  const rtl = (stripped.match(STRONG_RTL_RE) ?? []).length;
  const ltr = (stripped.match(STRONG_LTR_RE) ?? []).length;
  return { rtl, ltr };
}

/**
 * Detects dominant text direction for a string. Falls back to `fallback` (default 'ltr').
 */
export function detectDirection(input: string, fallback: BidiDirection = 'ltr'): BidiDirection {
  const { rtl, ltr } = countStrongDirectionalChars(input);
  if (rtl === 0 && ltr === 0) return fallback;
  return rtl >= ltr ? 'rtl' : 'ltr';
}

const NUMBER_CELL = /^[+−-]?\p{Nd}+(?:[.,٬٫]\p{Nd}+)*(?:\s*(?:%|٪|ns|µs|μs|ms|s))?$/u;
const CODE_CELL = /^(?:`[^`]+`|https?:\/\/\S+|(?:(?:GET|POST|PUT|PATCH|DELETE) )?\/\S+)$/;
const IDENTIFIER = /^[A-Za-z]\w*(?:\.\w+)*(?:\(\))?$/;

/** Keep prose aligned with its table, even when it contains embedded LTR tokens. */
export function detectTableCellDirection(cell: string, tableDirection: BidiDirection): BidiDirection {
  const text = stripBidiIsolates(cell).trim();
  if (NUMBER_CELL.test(text) || CODE_CELL.test(text)) return 'ltr';
  // A plain word like "Status" is prose. Look for API naming conventions.
  if (IDENTIFIER.test(text) && /[._(]|[a-z][A-Z]|^[A-Z]{2,}$/.test(text)) return 'ltr';
  return tableDirection;
}
