# Stream OpenRouter chat completions

Build the local package with `npm run build --workspace=@bidiflow/core` from the repository root. Save the following as `apps/playground/openrouter.mjs` and run `node apps/playground/openrouter.mjs` with Node.js 20 or later.

Set `OPENROUTER_API_KEY` and `OPENROUTER_MODEL` (a model ID available to your account) in the server environment. This example sends one request, which may incur charges. Keep the key out of client components.

```js
import { readOpenAIStream } from '@bidiflow/core';

const { OPENROUTER_API_KEY, OPENROUTER_MODEL } = process.env;
if (!OPENROUTER_API_KEY || !OPENROUTER_MODEL) {
  throw new Error('Set OPENROUTER_API_KEY and OPENROUTER_MODEL on the server');
}

const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${OPENROUTER_API_KEY}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model: OPENROUTER_MODEL,
    messages: [{ role: 'user', content: 'به فارسی درباره نسخه v1.2.3 بنویس.' }],
    stream: true,
  }),
});
if (!response.ok || !response.body) {
  throw new Error(`OpenRouter returned HTTP ${response.status}`);
}

for await (const chunk of readOpenAIStream(response.body)) {
  process.stdout.write(chunk.text);
}
```

Pass the raw response body to `readOpenAIStream`. It decodes UTF-8, skips keepalive comments and forwards only choice zero's text to `createBidiTransformStream`. Each result has the same `text`, `direction`, `locked` and `inCodeFence` fields as the regular transform. For a known RTL paragraph, pass `{ baseDirection: 'rtl' }` as the second argument.

The adapter expects [Chat Completions SSE](https://openrouter.ai/docs/api_reference/streaming) with `delta.content`. A blank line completes each event. An unfinished event at EOF is discarded. Malformed JSON and provider error events throw during iteration.
