import { countStrongDirectionalChars, detectDirection } from './detector.js';
import { isolateBidiSpans, wrapLri } from './isolator.js';
import { pendingMathStart } from './ltr-spans.js';
import type { BidiDirection, BidiOptions, StreamChunkResult } from './types.js';

// A trailing version may still gain digits, a patch number or a prerelease tag.
// Require a standalone token so prices, package names and URLs stay intact.
const VERSION_TAIL = /(?:^|[\s([{"'«“،؛]|:(?=v))(v|v?\d+\.?|v?\d+\.\d+(?:\.\d*)?(?:-[A-Za-z0-9.-]*)?)$/;
// Limit how much a long numeric run can delay the stream.
const MAX_VERSION_LENGTH = 128;

/**
 * Stateful streaming normalizer that safely buffers partial Markdown fences
 * and inline code spans while locking paragraph direction to avoid UI jitter.
 */
export class BidiStreamNormalizer {
  private readonly options: Required<BidiOptions>;
  private buffer = '';
  private inCodeFence = false;
  private direction: BidiDirection;
  private directionLocked = false;
  private seenRtl = 0;
  private seenLtr = 0;

  constructor(options: BidiOptions = {}) {
    this.options = {
      baseDirection: options.baseDirection ?? 'auto',
      isolateLtrSpans: options.isolateLtrSpans ?? true,
      isolateInlineCode: options.isolateInlineCode ?? true,
      lockDirectionOnStream: options.lockDirectionOnStream ?? true,
      directionThreshold: options.directionThreshold ?? 2,
    };

    if (this.options.baseDirection === 'auto') {
      this.direction = 'ltr';
    } else {
      this.direction = this.options.baseDirection;
      this.directionLocked = true;
    }
  }

  get currentDirection(): BidiDirection {
    return this.direction;
  }

  reset(): void {
    this.buffer = '';
    this.inCodeFence = false;
    this.seenRtl = 0;
    this.seenLtr = 0;
    if (this.options.baseDirection === 'auto') {
      this.direction = 'ltr';
      this.directionLocked = false;
    } else {
      this.direction = this.options.baseDirection;
      this.directionLocked = true;
    }
  }

  private updateDirection(chunk: string): void {
    if (this.directionLocked && this.options.lockDirectionOnStream) return;
    if (this.inCodeFence) return;

    const { rtl, ltr } = countStrongDirectionalChars(chunk);
    this.seenRtl += rtl;
    this.seenLtr += ltr;

    const total = this.seenRtl + this.seenLtr;
    if (total === 0) return;

    this.direction = this.seenRtl >= this.seenLtr ? 'rtl' : 'ltr';
    if (this.options.lockDirectionOnStream && total >= this.options.directionThreshold) {
      this.directionLocked = true;
    }
  }

  /**
   * Pushes an arbitrary streaming chunk and returns normalized output safe to render immediately.
   */
  push(chunk: string): StreamChunkResult {
    this.buffer += chunk;
    let output = '';

    while (this.buffer.length > 0) {
      if (this.inCodeFence) {
        const closeIdx = this.buffer.indexOf('```');
        if (closeIdx === -1) {
          // Only trailing backticks can start a closing fence. Holding arbitrary
          // code units delays the language tag and can split a surrogate pair.
          const keep = this.buffer.endsWith('``') ? 2 : this.buffer.endsWith('`') ? 1 : 0;
          const end = this.buffer.length - keep;
          output += this.buffer.slice(0, end);
          this.buffer = this.buffer.slice(end);
          break;
        }
        output += this.buffer.slice(0, closeIdx + 3);
        this.buffer = this.buffer.slice(closeIdx + 3);
        this.inCodeFence = false;
        continue;
      }

      const fenceIdx = this.buffer.indexOf('```');
      if (fenceIdx !== -1) {
        const before = this.buffer.slice(0, fenceIdx);
        output += this.processProseSegment(before);
        output += '```';
        this.buffer = this.buffer.slice(fenceIdx + 3);
        this.inCodeFence = true;
        continue;
      }

      // A trailing tick might start a fence or close an inline code span. Keep
      // the opening tick too, so dollar signs inside code never become math.
      if (this.buffer.includes('`')) {
        const ticks = this.buffer.search(/`+$/);
        const end = ticks === -1 ? this.buffer.length : ticks;
        let open = -1;
        for (let i = this.buffer.lastIndexOf('\n') + 1; i < end; i++) {
          if (this.buffer[i] === '`') open = open === -1 ? i : -1;
        }
        const hold = open === -1 ? ticks : open;
        if (hold !== -1) {
          output += this.processProseSegment(this.buffer.slice(0, hold));
          this.buffer = this.buffer.slice(hold);
          break;
        }
      }

      if (this.options.isolateLtrSpans && (this.direction === 'rtl' || !this.directionLocked)) {
        const mathStart = pendingMathStart(this.buffer);
        if (mathStart !== -1) {
          output += this.processProseSegment(this.buffer.slice(0, mathStart));
          this.buffer = this.buffer.slice(mathStart);
          if (this.direction === 'rtl' || !this.directionLocked) break;
        }

        const version = VERSION_TAIL.exec(this.buffer)?.[1];
        if (version && version.length <= MAX_VERSION_LENGTH) {
          output += this.processProseSegment(this.buffer.slice(0, -version.length));
          this.buffer = version;
          // Defer direction counting and isolation of the tail until a delimiter or flush.
          if (this.direction === 'rtl' || !this.directionLocked) break;
        }
      }

      output += this.processProseSegment(this.buffer);
      this.buffer = '';
    }

    return {
      text: output,
      direction: this.direction,
      inCodeFence: this.inCodeFence,
      locked: this.directionLocked,
    };
  }

  /**
   * Flushes any remaining buffered characters at stream end.
   */
  flush(): StreamChunkResult {
    const remaining = this.buffer;
    this.buffer = '';
    const text = this.inCodeFence ? remaining : this.processProseSegment(remaining);
    return {
      text,
      direction: this.direction,
      inCodeFence: this.inCodeFence,
      locked: this.directionLocked,
    };
  }

  private processProseSegment(segment: string): string {
    if (!segment) return segment;
    this.updateDirection(segment);

    if (this.direction === 'rtl' && this.options.isolateLtrSpans) {
      return isolateBidiSpans(segment);
    }
    if (this.direction === 'rtl' && this.options.isolateInlineCode) {
      return segment.replace(/`[^`\n]+`/g, (m) => wrapLri(m));
    }
    return segment;
  }
}

/**
 * Convenience helper to normalize a complete (non-streaming) string.
 */
export function normalizeBidiText(input: string, options: BidiOptions = {}): {
  text: string;
  direction: BidiDirection;
} {
  const direction =
    options.baseDirection && options.baseDirection !== 'auto'
      ? options.baseDirection
      : detectDirection(input);
  const normalizer = new BidiStreamNormalizer({ ...options, baseDirection: direction });
  const a = normalizer.push(input);
  const b = normalizer.flush();
  return {
    text: a.text + b.text,
    direction,
  };
}

/**
 * Creates a Web TransformStream<string, StreamChunkResult> for SSE/Fetch streams.
 */
export function createBidiTransformStream(
  options: BidiOptions = {}
): TransformStream<string, StreamChunkResult> {
  const normalizer = new BidiStreamNormalizer(options);
  return new TransformStream<string, StreamChunkResult>({
    transform(chunk, controller) {
      const result = normalizer.push(chunk);
      if (result.text.length > 0) controller.enqueue(result);
    },
    flush(controller) {
      const tail = normalizer.flush();
      if (tail.text.length > 0) controller.enqueue(tail);
    },
  });
}
