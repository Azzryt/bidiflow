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

console.log(`✓ ${fixtures.length} Persian and Arabic streaming fixtures passed.`);
