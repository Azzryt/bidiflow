<p align="center">
  <img src="docs/assets/bidiflow-banner.jpg" alt="BidiFlow Before and After" width="100%" />
</p>


<div align="center">

# BidiFlow

**Open-source RTL & BiDi toolkit for streaming AI interfaces.**

Stop watching Persian, Arabic, Hebrew, and Urdu AI responses jump, flip punctuation, and scramble inline code while tokens stream in.

[Persian README (فارسی)](./README.fa.md) · [Contributing](./CONTRIBUTING.md) · [Issue Backlog](./docs/GITHUB_ISSUES_BACKLOG.md) · [MIT License](./LICENSE)

</div>

---

## Why BidiFlow?

Standard LLM chat UIs assume left-to-right prose. The moment a model streams mixed RTL + LTR content—such as a Persian explanation containing `npm install`, an API endpoint, a math expression, or a trailing period—you get:

- **Direction flicker:** First few tokens arrive as English or whitespace, flipping the paragraph from `ltr` to `rtl` mid-sentence.
- **Broken punctuation:** Periods, colons, parentheses, and question marks jump to the wrong side of the line.
- **Scrambled inline spans:** Strings like `GET /v1/models` or `price = $29.99` reorder around surrounding RTL words.
- **Unclosed streaming fences:** Partial Markdown backticks (` ``` ` or `` ` ``) temporarily break layout until the closing token arrives.

## Before / After

**Input stream (mixed Persian + English + code + URL):**

```text
برای شروع، دستور npm install @bidiflow/react را اجرا کنید و به https://example.com/docs سر بزنید.
```

| Mode | Rendered behavior |
| --- | --- |
| **Before (raw streaming)** | Paragraph starts `ltr` when tokens begin with code/URL, trailing `.` jumps to the wrong side, and `GET /api/v1/chat?model=gpt-4o` splits around adjacent Persian words. |
| **After (BidiFlow)** | Direction locks cleanly to `rtl` once strong script evidence arrives, inline code/URLs/numbers are wrapped in Unicode isolates (`LRI` + `PDI`), and punctuation stays anchored to the sentence direction. |

```ts
import { BidiStreamNormalizer } from '@bidiflow/core';

const normalizer = new BidiStreamNormalizer({ baseDirection: 'auto' });

console.log(
  normalizer.push('برای نصب از `npm install @bidiflow/react` استفاده کنید.')
);
normalizer.flush();
```

## Quickstart

### 1. Install

```bash
npm install @bidiflow/core @bidiflow/react
```

### 2. Core (Framework-Agnostic)

```ts
import { isolateBidiSpans, detectDirection, BidiStreamNormalizer } from '@bidiflow/core';

const dir = detectDirection('سلام! چطور می‌تونم کمکتون کنم؟'); // 'rtl'
const safe = isolateBidiSpans('نسخه جدید API v2.4 روی https://api.example.com آماده است.');

// Streaming usage with Web ReadableStream or SSE token chunks
const stream = new BidiStreamNormalizer({ baseDirection: 'auto' });
for (const chunk of ['برای ', 'شروع ', '`git clone` ', 'را اجرا کنید.']) {
  const output = stream.push(chunk);
  render(output);
}
const tail = stream.flush();
```

### 3. React Primitives

```tsx
import { BidiText, BidiMarkdown, ToolCallCard, useBidiStream } from '@bidiflow/react';

export function ChatMessage({ text }: { text: string }) {
  const normalized = useBidiStream(text, { baseDirection: 'auto' });

  return (
    <article dir={normalized.direction} className="space-y-3">
      <BidiMarkdown content={normalized.text} direction={normalized.direction} />
      <ToolCallCard
        toolName="search_docs"
        status="completed"
        summary="3 نتیجه پیدا شد"
      />
    </article>
  );
}
```

## Architecture

```text
bidiflow/
├── packages/
│   ├── core/        # Zero-dependency BiDi detector, Unicode isolator & streaming normalizer
│   └── react/       # Streaming-safe Markdown, code blocks, tables & AI tool-call primitives
├── apps/
│   └── playground/  # Light-theme Next.js RTL demo with live token-by-token streaming
├── docs/
│   └── GITHUB_ISSUES_BACKLOG.md  # Scoped launch backlog (good first issue / help wanted / core)
└── .github/         # Issue templates, PR template & CI workflow
```

Design principles:
- **Zero private app coupling:** Pure open-source primitives usable in any Next.js, Vite, Remix, or Node.js AI interface.
- **Logical CSS everywhere:** No hardcoded `left`/`right` spacing or borders in React components.
- **Unicode-native isolation:** Uses standard Unicode Bidirectional Isolate characters (`LRI` `⁦`, `RLI` `⁧`, `FSI` `⁨`, `PDI` `⁩`) rather than fragile legacy `LRM`/`RLM` hacks.

## Roadmap

- [x] Core RTL/LTR direction detector (`fa`, `ar`, `he`, `ur`, `ps`, `ckb`)
- [x] Unicode BiDi isolator for inline code, URLs, emails, paths, and numbers
- [x] Stateful streaming normalizer handling split inline backticks and fenced code blocks
- [x] Minimal React primitives (`BidiText`, `BidiMarkdown`, `ToolCallCard`, `useBidiStream`)
- [ ] Table cell auto-direction and numeric column alignment for RTL Markdown tables
- [ ] KaTeX / inline LaTeX math isolation during streaming
- [ ] OpenRouter, Vercel AI SDK, and OpenAI SSE stream adapters
- [ ] Multilingual visual regression fixtures (`fa`, `ar`, `he`, `ur`)

## Contributing

Contributions are welcome! Check [CONTRIBUTING.md](./CONTRIBUTING.md) and start with the scoped issues in [docs/GITHUB_ISSUES_BACKLOG.md](./docs/GITHUB_ISSUES_BACKLOG.md).


<p align="center">
  <a href="https://www.npmjs.com/package/@bidiflow/core">
    <img src="https://img.shields.io/npm/v/@bidiflow/core?label=%40bidiflow%2Fcore" alt="npm @bidiflow/core" />
  </a>
  <a href="https://www.npmjs.com/package/@bidiflow/react">
    <img src="https://img.shields.io/npm/v/@bidiflow/react?label=%40bidiflow%2Freact" alt="npm @bidiflow/react" />
  </a>
  <a href="https://github.com/mostafaMaghool/bidiflow/actions/workflows/ci.yml">
    <img src="https://github.com/mostafaMaghool/bidiflow/actions/workflows/ci.yml/badge.svg" alt="CI" />
  </a>
  <a href="./LICENSE">
    <img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License: MIT" />
  </a>
</p>



## License

MIT © 2026 Mostafa Maghool
