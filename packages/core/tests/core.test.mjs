import assert from 'node:assert/strict';
import { isolateBidiSpans as isolateActualBidiSpans, normalizeBidiText, stripBidiIsolates } from '../dist/index.js';
import { LTR_SPAN_RE } from '../src/ltr-spans.js';

const LRI = '\u2066';
const PDI = '\u2069';
// Arabic-Indic and Extended Arabic-Indic digits are weak directional characters.
const STRONG_RTL_RE = /(?![\u0660-\u0669\u06F0-\u06F9])[\u0590-\u05FF\u0600-\u06FF\u0700-\u074F\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;
const STRONG_LTR_RE = /[A-Za-z\u00C0-\u024F\u0400-\u04FF]/g;

function detectDirection(input, fallback = 'ltr') {
  const stripped = input
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ');
  const rtl = (stripped.match(STRONG_RTL_RE) ?? []).length;
  const ltr = (stripped.match(STRONG_LTR_RE) ?? []).length;
  if (rtl === 0 && ltr === 0) return fallback;
  return rtl >= ltr ? 'rtl' : 'ltr';
}

function isolateBidiSpans(input) {
  return input.replace(LTR_SPAN_RE, (match, pathGroup) => {
    if (pathGroup && match.startsWith(' ')) return ` ${LRI}${pathGroup}${PDI}`;
    return `${LRI}${match}${PDI}`;
  });
}

// 1. Persian, Arabic, Hebrew, Urdu direction detection
assert.equal(detectDirection('سلام! چطور می‌تونم کمک کنم؟'), 'rtl');
assert.equal(detectDirection('مرحبا، كيف يمكنني مساعدتك؟'), 'rtl');
assert.equal(detectDirection('שלום, איך אפשר לעזור?'), 'rtl');
assert.equal(detectDirection('سلام، میں آپ کی کیا مدد کر سکتا ہوں؟'), 'rtl');
assert.equal(detectDirection('Hello, how can I help with `git status`?'), 'ltr');

// 2. Inline code & URL isolation in Persian
const mixed = 'برای نصب دستور `npm install @bidiflow/react` را در https://example.com/docs ببینید.';
const isolated = isolateBidiSpans(mixed);
assert.ok(isolated.includes(`${LRI}\`npm install @bidiflow/react\`${PDI}`), 'inline code should be isolated');
assert.ok(isolated.includes(`${LRI}https://example.com/docs${PDI}`), 'URL should be isolated');

// 3. API method + path & version isolation
const apiLine = 'درخواست GET /v1/models روی نسخه v1.2.3 ارسال شد.';
const apiIso = isolateBidiSpans(apiLine);
assert.ok(apiIso.includes(`${LRI}GET /v1/models${PDI}`), 'HTTP method + path should be isolated');
assert.ok(apiIso.includes(`${LRI}v1.2.3${PDI}`), 'semver version should be isolated');

for (const [prefix, token, suffix] of [
  ['مسیر ', 'C:\\Users\\dev', '، درست است؟'],
  ['ثبّت ', '@scope/pkg@1.2.3', '؛ ثم تابع.'],
  ['השתמשו ב־(', '--save-dev', ') להתקנה.'],
  ['پیکیج ', '@my-org/ui-kit', ' دستیاب ہے۔'],
  ['فایل ', 'D:\\src\\my-app\\index.ts', '.'],
]) {
  assert.equal(isolateBidiSpans(prefix + token + suffix), prefix + LRI + token + PDI + suffix);
}

assert.equal(isolateBidiSpans('نصب @scope/pkg@1.2.3، --save-dev؟'),
  `نصب ${LRI}@scope/pkg@1.2.3${PDI}، ${LRI}--save-dev${PDI}؟`);
assert.equal(isolateBidiSpans('متن foo--bar و -- پایان'), 'متن foo--bar و -- پایان');

// Parentheses and sentence punctuation belong to the surrounding RTL text.
for (const [prefix, term, suffix] of [
  ['בדקו את גרסת API', '`node -v`', 'לפני ההתקנה.'],
  ['یہ API استعمال کریں', 'GET /v1/models', 'اور جواب دیکھیں۔'],
]) {
  const input = prefix + ' (' + term + ') ' + suffix;
  assert.equal(detectDirection(input), 'rtl');
  assert.equal(isolateBidiSpans(input), prefix + ' (' + LRI + term + PDI + ') ' + suffix);
}

// Neither digit set should vote for RTL or override the fallback.
for (const digits of ['٠١٢٣٤٥٦٧٨٩', '۰۱۲۳۴۵۶۷۸۹']) {
  assert.equal(detectDirection('API ' + digits), 'ltr');
  assert.equal(detectDirection(digits, 'ltr'), 'ltr');
  assert.equal(detectDirection(digits, 'rtl'), 'rtl');
  assert.equal(detectDirection('نسخه ' + digits), 'rtl');
  assert.equal(detectDirection('الإصدار ' + digits), 'rtl');
}

for (const [language, input] of [
  ['fa', 'برای بررسی نسخه v1.2.3 دستور `npm test` را اجرا کنید.\n\nنشانی https://example.invalid/fa آماده است؛ ۱۲۳.'],
  ['ar', 'راجِع الإصدار v1.2.3 وشغّل `npm test`.\n\nثم افتح https://example.invalid/ar، العدد ١٢٣؟'],
  ['he', 'בדקו גרסה v1.2.3 והריצו `npm test`.\n\nפתחו https://example.invalid/he, המספר 123.'],
  ['ur', 'ورژن v1.2.3 پر `npm test` چلائیں۔\n\nپھر https://example.invalid/ur دیکھیں، شمار ۱۲۳!'],
]) {
  assert.equal(stripBidiIsolates(isolateActualBidiSpans(input)), input, language);
  const { text } = normalizeBidiText(input);
  assert.match(text, /[\u2066-\u2069]/, language);
  assert.equal(stripBidiIsolates(text), input, language);
}

assert.equal(stripBidiIsolates('\u2066a\u2069\u2067ب\u2069\u2068c\u2069\u200e\u200f'), 'aبc\u200e\u200f');

console.log('✓ All BidiFlow core smoke tests passed (fa/ar/he/ur detection + LRI/PDI isolation).');
