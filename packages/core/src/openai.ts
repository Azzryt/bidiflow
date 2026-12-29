import { createBidiTransformStream } from './stream.js';
import type { BidiOptions, StreamChunkResult } from './types.js';

/**
 * Read choice zero's text from an OpenAI-compatible Chat Completions SSE body.
 * Pass a successful fetch response's body. Invalid JSON and provider errors reject the reader.
 */
export function readOpenAIStream(
  body: ReadableStream<Uint8Array>,
  options: BidiOptions = {}
): ReadableStream<StreamChunkResult> {
  const decoder = new TextDecoder();
  let pending = '';
  let afterCR = false;
  const data: string[] = [];

  const deltas = new TransformStream<Uint8Array, string>({
    transform(bytes, controller) {
      let chunk = decoder.decode(bytes, { stream: true });
      if (!chunk) return;
      // A CR ends the line immediately, even when its LF arrives in the next chunk.
      if (afterCR && chunk.startsWith('\n')) chunk = chunk.slice(1);
      afterCR = chunk.endsWith('\r');
      const lines = chunk.split(/\r\n|[\r\n]/);
      lines[0] = pending + lines[0];
      pending = lines.pop()!;

      for (const line of lines) {
        if (line === 'data' || line.startsWith('data:')) {
          data.push(line.slice(5).replace(/^ /, ''));
        }
        // Only a blank line dispatches an event. Ignore comments and other fields.
        if (line !== '' || !data.length) continue;
        const payload = data.join('\n').trim();
        data.length = 0;
        if (!payload) continue;
        if (payload === '[DONE]') {
          controller.terminate();
          return;
        }

        const event = JSON.parse(payload);
        if (event.error) throw new Error(event.error.message ?? 'Chat completion failed');
        const choice = event.choices?.find(({ index = 0 }: { index?: number }) => index === 0);
        const content = choice?.delta?.content;
        if (typeof content === 'string' && content) controller.enqueue(content);
      }
    },
  });

  return body.pipeThrough(deltas).pipeThrough(createBidiTransformStream(options));
}
