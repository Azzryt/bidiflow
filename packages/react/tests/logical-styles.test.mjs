import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';

const eslint = new ESLint({ cwd: fileURLToPath(new URL('../', import.meta.url)) });

const invalid = [
  ['marginLeft', '<div style={{ marginLeft: spacing }} />', 'marginInlineStart'],
  ['paddingRight', '<div style={{ ["paddingRight"]: 2 }} />', 'paddingInlineEnd'],
  ['borderLeft', '<div style={{ "borderLeft": "1px solid" }} />', 'borderInlineStart'],
  ['textAlign left', '<div style={{ textAlign: "left" }} />', 'textAlign: "start"'],
  ['typed textAlign left', "<div style={{ textAlign: 'left' as const }} />", 'textAlign: "start"'],
  ['inline code', '<code dir="ltr" style={{ textAlign: "left" }}>x</code>', 'textAlign: "start"'],
  ['non-code LTR', '<div dir="ltr" style={{ marginLeft: 1 }} />', 'marginInlineStart'],
  ['dynamic pre direction', '<pre dir={direction} style={{ borderLeft: "solid" }} />', 'borderInlineStart'],
  ['overridden pre direction', '<pre dir="ltr" {...props} style={{ paddingRight: 1 }} />', 'paddingInlineEnd'],
  ['inherited LTR', '<pre dir="ltr"><code style={{ marginLeft: 1 }}>x</code></pre>', 'marginInlineStart'],
  ['conditional inline spread', '<div style={{ ...(active ? { marginLeft: 1 } : {}) }} />', 'marginInlineStart'],
  ['asserted inline style', '<div style={{ textAlign: `left` } satisfies CSSProperties} />', 'textAlign: "start"'],
];

for (const [name, code, replacement] of invalid) {
  test('rejects ' + name, async () => {
    const [result] = await eslint.lintText(code, { filePath: 'src/fixture.tsx' });
    assert.equal(result.messages.length, 1, JSON.stringify(result.messages));
    assert.equal(result.messages[0].ruleId, 'bidiflow/logical-styles');
    assert.ok(result.messages[0].message.includes(replacement), result.messages[0].message);
  });
}

const valid = [
  ['logical CSS', '<div style={{ marginInlineStart: 2, paddingInlineEnd: 1, borderInlineStart: "solid", textAlign: "start" }} />'],
  ['LTR code block', '<pre dir="ltr" style={{ textAlign: "left", marginLeft: 1 }}><code>x</code></pre>'],
  ['expression LTR code block', "<pre dir={'ltr'} style={{ textAlign: 'left' }}><code>x</code></pre>"],
  ['explicit dir after spread', '<pre {...props} dir="ltr" style={{ textAlign: "left" }} />'],
  ['dynamic styles', '<><div style={styles} /><div style={{ [key]: 1, textAlign: alignment, ...styles }} /></>'],
  ['ordinary objects', 'const data = { marginLeft: 1, textAlign: "left" }; <Widget value={{ paddingRight: 1 }} />;'],
];

for (const [name, code] of valid) {
  test('allows ' + name, async () => {
    const [result] = await eslint.lintText(code, { filePath: 'src/fixture.tsx' });
    assert.deepEqual(result.messages, []);
  });
}
