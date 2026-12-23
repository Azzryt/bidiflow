import { useMemo } from 'react';
import { normalizeBidiText, type BidiDirection, type BidiOptions } from '@bidiflow/core';

export interface BidiStreamState {
  text: string;
  direction: BidiDirection;
}

/**
 * Normalizes streaming AI text for RTL/BiDi-safe rendering with minimal layout jitter.
 */
export function useBidiStream(rawText: string, options: BidiOptions = {}): BidiStreamState {
  return useMemo(() => normalizeBidiText(rawText, options), [
    rawText,
    options.baseDirection,
    options.isolateLtrSpans,
    options.isolateInlineCode,
  ]);
}
