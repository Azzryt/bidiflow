import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BidiStreamNormalizer, stripBidiIsolates } from '../dist/index.js';

const fixtures = JSON.parse(readFileSync(new URL('./fixtures/fa-ar.json', import.meta.url), 'utf8'));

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

const stream = new BidiStreamNormalizer({ baseDirection: 'rtl' });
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
  assert.equal(plain.push('نسخه v1.2').text, 'نسخه v1.2');
}

const digits = '1'.repeat(129);
assert.equal(stream.push(digits).text, digits);
assert.equal(stream.flush().text, '');

for (const token of ['$29.99', 'https://example.org/v1.2', 'https://example.org:8080', '@scope/ui@1.2.3']) {
  assert.equal(stream.push(token).text, '\u2066' + token + '\u2069');
}

console.log(`✓ ${fixtures.length} Persian and Arabic streaming fixtures passed.`);
