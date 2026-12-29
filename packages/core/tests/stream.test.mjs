import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BidiStreamNormalizer, detectTableCellDirection, isolateBidiSpans, normalizeBidiText, readOpenAIStream, stripBidiIsolates } from '../dist/index.js';
import { pendingMathStart } from '../dist/ltr-spans.js';

const fixtures = JSON.parse(readFileSync(new URL('./fixtures/fa-ar.json', import.meta.url), 'utf8'));

for (const input of ['متن تست API v2.', 'آیا از React استفاده می‌کنید؟']) {
  assert.equal(isolateBidiSpans(input), input);
  assert.deepEqual(normalizeBidiText(input), { text: input, direction: 'rtl' });
}

const lri = '\u2066';
const pdi = '\u2069';
for (const [prefix, address, punctuation = '.'] of [
  ['متن ', 'https://example.com'],
  ['اقرأ ', 'http://example.org:8080/a.b/v2.0'],
  ['לפרטים ', 'https://example.net/release.v2'],
  ['مزید پڑھیں ', 'https://example.org/path'],
  ['برای پشتیبانی با این نشانی تماس بگیرید ', 'help@example.org'],
  ['للمساعدة يمكنك التواصل عبر البريد الإلكتروني ', 'a.b+help@docs.example.org'],
  ['לקבלת תמיכה אפשר לפנות לכתובת ', 'help@example.org'],
  ['مدد کے لیے اس پتے پر رابطہ کریں ', 'help@example.org'],
  ['آیا نشانی درست است ', 'https://example.com', '؟'],
  ['هل هذا هو الموقع ', 'http://example.org:8080', '؟'],
  ['האתר הבא ', 'https://docs.example.net', ':'],
  ['یہ پتہ دیکھیں ', 'http://localhost:3000', ':'],
]) {
  const input = prefix + address + punctuation;
  const output = isolateBidiSpans(input);
  assert.equal(output, prefix + lri + address + pdi + punctuation, 'Punctuation must stay in the surrounding text');
  assert.equal(stripBidiIsolates(output), input);
  assert.equal(isolateBidiSpans(output), output);
  assert.deepEqual(normalizeBidiText(input), { text: output, direction: 'rtl' });
}

const emailLiteral = 'help@example.org.';
assert.equal(isolateBidiSpans(emailLiteral), lri + emailLiteral + pdi);
assert.equal(isolateBidiSpans('متن ' + lri + emailLiteral + pdi), 'متن ' + lri + emailLiteral + pdi);
assert.equal(isolateBidiSpans('متن <' + emailLiteral + '>'), 'متن <' + lri + emailLiteral + pdi + '>');

const urlLiteral = 'https://example.com.';
const inlineCode = '`https://example.com.`';
assert.equal(isolateBidiSpans(urlLiteral), lri + urlLiteral + pdi);
assert.equal(isolateBidiSpans('متن <' + urlLiteral + '>'), 'متن <' + lri + urlLiteral + pdi + '>');
assert.equal(isolateBidiSpans('متن [docs](' + urlLiteral + ')'), 'متن [docs](' + lri + urlLiteral + pdi + ')');
assert.equal(isolateBidiSpans('متن ' + lri + urlLiteral + pdi), 'متن ' + lri + urlLiteral + pdi);
assert.equal(isolateBidiSpans('متن ' + inlineCode), 'متن ' + lri + inlineCode + pdi);
for (const url of [
  'https://example.org/docs?', 'https://example.org/a:b:', 'https://example.org/path...',
  'https://example.org/?filter=v2.', 'https://example.org/#v2.',
  'https://example.org:8080', 'https://example.org?', 'https://example.org/path؟',
  'https://example.org?q=کجا؟', 'https://example.org/#section:',
]) {
  assert.equal(isolateBidiSpans('متن ' + url), 'متن ' + lri + url + pdi);
}

for (const literal of ['https://example.org:', 'https://example.org؟']) {
  assert.equal(isolateBidiSpans('متن <' + literal + '>'), 'متن <' + lri + literal + pdi + '>');
  assert.equal(isolateBidiSpans('See ' + literal), 'See ' + lri + literal + pdi);
}

const queryLiteral = 'https://example.org/?filter=v2.';
const request = 'GET ' + queryLiteral + ' HTTP/1.1';
assert.equal(isolateBidiSpans(request), 'GET ' + lri + queryLiteral + pdi + ' ' + lri + 'HTTP/1.1' + pdi);
assert.deepEqual(normalizeBidiText(request), { text: request, direction: 'ltr' });

for (const outer of ['\u2067', '\u2068']) {
  const input = 'متن ' + outer + urlLiteral + pdi;
  const expected = 'متن ' + outer + lri + urlLiteral + pdi + pdi;
  assert.equal(isolateBidiSpans(input), expected);
  assert.deepEqual(normalizeBidiText(input), { text: expected, direction: 'rtl' });
}

for (const [open, close] of [['<', '>'], ['(', ')']]) {
  assert.equal(render(['متن ' + open + urlLiteral, close]).text, 'متن ' + open + lri + urlLiteral + pdi + close);
}
assert.equal(render(['متن ', urlLiteral]).text, 'متن ' + lri + urlLiteral + pdi);
assert.equal(pendingMathStart(lri + 'https://example.org/12345678' + pdi + '$x'), -1);

// The playground passes normalized Markdown, which may already contain isolates.
for (const cell of [
  '42', '۱۲٫۵ ms', '٢٣', '1,024', '-2.5%', '100ms', 'API', 'getUser', 'client.send',
  'get_user', 'fetch()', 'client.chat.create()', '`npm install`', 'GET /v1/models', 'https://example.com',
]) {
  assert.equal(detectTableCellDirection(cell, 'rtl'), 'ltr', cell);
  assert.equal(detectTableCellDirection(isolateBidiSpans(cell), 'rtl'), 'ltr', cell);
}
for (const cell of [
  'تأخیر', 'زمان 42 ms', 'استدعاء `fetch()`', 'זמן תגובה', 'جواب ملا', 'Status', 'API latency', '',
]) {
  for (const direction of ['rtl', 'ltr']) {
    assert.equal(detectTableCellDirection(isolateBidiSpans(cell), direction), direction, cell);
  }
}

function render(chunks) {
  const stream = new BidiStreamNormalizer();
  let text = '';
  for (const chunk of chunks) text += stream.push(chunk).text;
  const tail = stream.flush();
  return { text: text + tail.text, direction: tail.direction };
}

for (const { chunks, expected } of fixtures) {
  const input = chunks.join('');
  const result = render(chunks);
  assert.equal(result.direction, 'rtl', input);
  assert.equal(result.text, expected, input);

  // Even a split inside a URL or price must preserve the original text on copy.
  for (let i = 1; i < input.length; i++) {
    const { text } = render([input.slice(0, i), input.slice(i)]);
    assert.equal(stripBidiIsolates(text), input, `Split at ${i} in ${input}`);
  }
}

// A version split across chunks must have the same isolate boundaries as a whole token.
for (const [prefix, version, suffix] of [
  ['الإصدار ', 'v1.2.3', ' متاح.'],
  ['نسخه (', 'v12.34.56', ')، آماده است.'],
  ['גרסה ', '1.2.3', ''],
  ['الإصدار:', 'v1.2.3', '.'],
  ['ورژن ', 'v1.2.3-rc.1', ' دستیاب ہے۔'],
]) {
  const expected = prefix + '\u2066' + version + '\u2069' + suffix;
  for (let i = 1; i < version.length; i++) {
    const chunks = [prefix + version.slice(0, i), version.slice(i) + suffix];
    assert.equal(render(chunks).text, expected, JSON.stringify(chunks));
  }
  assert.equal(render([prefix, ...version, suffix]).text, expected);
}

// Every four-way split of the expression, including between the two dollar signs.
for (const [prefix, math, suffix] of [
  ['المعادلة ', '$E = mc^2$', ' هنا.'],
  ['فرمول ', '$$E = mc^2$$', ' است.'],
  ['נוסחה ', '$\\frac{a}{b}$', ' כאן.'],
  ['مثال ', '$x+y$', ' ہے۔'],
]) {
  const input = prefix + math + suffix;
  const expected = prefix + '\u2066' + math + '\u2069' + suffix;
  assert.equal(isolateBidiSpans(input), expected);
  assert.equal(isolateBidiSpans(expected), expected);
  assert.equal(render([input]).text, expected);
  for (let i = 1; i < math.length - 2; i++) {
    for (let j = i + 1; j < math.length - 1; j++) {
      for (let k = j + 1; k < math.length; k++) {
        const chunks = [prefix + math.slice(0, i), math.slice(i, j), math.slice(j, k), math.slice(k) + suffix];
        assert.equal(render(chunks).text, expected, JSON.stringify(chunks));
      }
    }
  }
}

// Exercise both fence markers and the language tag with reproducible 1–3 character chunks.
let seed = 42;
for (const [before, after] of [
  ['نمونه', 'پایان'],
  ['مثال', 'النهاية'],
  ['דוגמה', 'סוף'],
  ['مثال', 'ختم'],
]) {
  const block = before + '\n```typescript\nconst url = "https://example.org/v1.2.3";\n```\n';
  const input = block + after + ' `url`.';
  const expected = render([input]);
  assert.equal(expected.text, block + after + ' \u2066`url`\u2069.');
  assert.equal(expected.direction, 'rtl');
  for (let trial = 0; trial < 64; trial++) {
    const chunks = [];
    for (let i = 0; i < input.length;) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const size = 1 + seed % 3;
      chunks.push(input.slice(i, i + size));
      i += size;
    }
    assert.deepEqual(render(chunks), expected, JSON.stringify(chunks));
  }
}

// Only a suffix of one or two backticks can become a closing fence.
const fenced = new BidiStreamNormalizer();
assert.equal(fenced.push('``').text, '');
assert.equal(fenced.push('`ty').text, '```ty');
assert.equal(fenced.push('pescript\n').text, 'pescript\n');
assert.equal(fenced.push('💡x').text, '💡x');
assert.equal(fenced.push('\n``').text, '\n');
const close = fenced.push('`');
assert.equal(close.text, '```');
assert.equal(close.inCodeFence, false);
assert.equal(fenced.flush().text, '');
assert.equal(fenced.push('```js\n`').text, '```js\n');
assert.equal(fenced.push('literal`\n``').text, '`literal`\n');
assert.equal(fenced.flush().text, '``');

const stream = new BidiStreamNormalizer({ baseDirection: 'rtl' });
assert.equal(render(['في $variable + x$']).text, 'في \u2066$variable + x$\u2069');
assert.equal(stream.push('مثال $E').text, 'مثال ');
assert.equal(stream.push(' = mc^2').text, '');
assert.equal(stream.push('$!').text, '\u2066$E = mc^2$\u2069!');
assert.equal(stream.push('$$x$').text, '');
assert.equal(stream.push('$').text, '\u2066$$x$$\u2069');
assert.equal(stream.push('$unfinished').text, '');
assert.equal(stream.flush().text, '$unfinished');
stream.push('$x');
stream.reset();
assert.equal(stream.push('بداية').text, 'بداية');
const longMath = '$' + 'x'.repeat(2048);
assert.equal(stream.push(longMath).text, longMath);
assert.equal(stream.push('$x\n').text, '$x\n');
assert.equal(stream.push('$x + \\$y$').text, '\u2066$x + \\$y$\u2069');
assert.equal(stream.push('$5-$10 ').text, '\u2066$5\u2069-\u2066$10\u2069 ');
assert.equal(render(['مثال $2', '+2$']).text, 'مثال \u2066$2+2$\u2069');
assert.equal(render(['مثال `$x$', '`']).text, 'مثال \u2066`$x$`\u2069');
assert.equal(stream.push('\\$x\\$').text, '\\$x\\$');
assert.equal(stream.push('السعر $5 و $10.00.').text, 'السعر \u2066$5\u2069 و \u2066$10.00\u2069.');
assert.equal(stream.push('`$x$` هنا').text, '\u2066`$x$`\u2069 هنا');
assert.equal(stream.push('```$x$```').text, '```$x$```');
assert.equal(stream.push('https://example.org/$x$ ').text, '\u2066https://example.org/$x$\u2069 ');
assert.equal(stream.push('$x$ و $y$').text, '\u2066$x$\u2069 و \u2066$y$\u2069');

assert.equal(stream.push('نسخه v1.2').text, 'نسخه ');
assert.equal(stream.push('.3، ').text, '\u2066v1.2.3\u2069، ');
assert.equal(stream.push('v1.2').text, '');
assert.equal(stream.flush().text, '\u2066v1.2\u2069');
assert.equal(stream.flush().text, '');
stream.push('v2.3');
stream.reset();
assert.equal(stream.push('تمام.').text, 'تمام.');

for (const options of [{ baseDirection: 'ltr' }, { isolateLtrSpans: false }]) {
  const plain = new BidiStreamNormalizer(options);
  assert.equal(plain.push('مثال $x$ ثم $y').text, 'مثال $x$ ثم $y');
  assert.equal(plain.push('نسخه v1.2').text, 'نسخه v1.2');
}

const digits = '1'.repeat(129);
assert.equal(stream.push(digits).text, digits);
assert.equal(stream.flush().text, '');

for (const token of ['$29.99', 'https://example.org/v1.2', 'https://example.org:8080', '@scope/ui@1.2.3']) {
  assert.equal(stream.push(token).text, '\u2066' + token + '\u2069');
}

async function readEvents(input, options, chunkSize = Infinity) {
  const bytes = new TextEncoder().encode(input);
  const body = new ReadableStream({
    start(controller) {
      for (let i = 0; i < bytes.length; i += chunkSize) {
        controller.enqueue(bytes.subarray(i, i + chunkSize));
      }
      controller.close();
    },
  });
  const results = [];
  for await (const chunk of readOpenAIStream(body, options)) results.push(chunk);
  return results;
}

const delta = content => 'data: ' + JSON.stringify({ choices: [{ delta: { content } }] }) + '\r\n\r\n';
for (const prefix of ['نسخه ', 'الإصدار ', 'גרסה ', 'نسخہ ']) {
  const events = ': OPENROUTER PROCESSING\r\n\r\ndata: {"choices":[{"delta":{"role":"assistant"}}]}\n\n'
    + delta(prefix) + delta('v1.') + delta('2.3') + 'data: {"choices":[]}\n\ndata: [DONE]\n\n'
    + delta('ignored');
  // Split UTF-8 characters, CRLF pairs and JSON, then try all events in one chunk.
  for (const size of [1, Infinity]) {
    const chunks = await readEvents(events, undefined, size);
    assert.equal(chunks.map(chunk => chunk.text).join(''), prefix + lri + 'v1.2.3' + pdi);
    assert.ok(chunks.every(chunk => chunk.direction === 'rtl'));
  }
}

const multiline = 'data:{"choices":\rdata: [{"delta":{"content":"v1.2"}}]}\r\r';
assert.equal((await readEvents(multiline, { baseDirection: 'rtl' }))[0].text, lri + 'v1.2' + pdi);
assert.equal((await readEvents(multiline, { baseDirection: 'ltr' }))[0].text, 'v1.2');
assert.deepEqual(await readEvents('data: {"choices":'), []);
await assert.rejects(readEvents('data: invalid\n\n'), SyntaxError);
await assert.rejects(readEvents('data: {"error":{"message":"Disconnected"}}\n\n'), /Disconnected/);

console.log(`✓ ${fixtures.length} Persian and Arabic streaming fixtures passed.`);
