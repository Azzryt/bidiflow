# BidiFlow Launch Backlog — 12 Scoped GitHub Issues

Ready-to-publish issues for launching `mostafaMaghool/bidiflow`. Each issue includes suggested labels (`good first issue`, `help wanted`, `core`), scope, and acceptance criteria.

---

### 1. Add Persian (`fa`) & Arabic (`ar`) BiDi streaming test fixture suite
- **Labels:** `good first issue`, `help wanted`
- **Scope:** Add JSON/Markdown test fixtures covering mixed Persian/Arabic prose with inline code, prices (`$29.99`), URLs, dates, and trailing punctuation.
- **Acceptance criteria:** At least 25 real-world streaming cases added under `packages/core/tests/fixtures/` and executed by `npm test`.

### 2. Add Hebrew (`he`) & Urdu (`ur`) RTL direction detection fixtures
- **Labels:** `good first issue`, `help wanted`
- **Scope:** Verify script detection and punctuation anchoring for Hebrew and Urdu, including right-pointing parentheses and Arabic-Indic vs Extended Arabic-Indic digits.
- **Acceptance criteria:** Passing unit tests for both scripts with mixed English technical terms.

### 3. Preserve trailing punctuation polarity at end of mixed RTL sentences
- **Labels:** `core`, `help wanted`
- **Scope:** Fix edge cases where a period (`.`), colon (`:`), or question mark (`?`/`؟`) following an isolated LTR span jumps to the visual end of the wrong run.
- **Acceptance criteria:** Explicit test coverage for `متن تست API v2.` and `آیا از React استفاده می‌کنید؟`.

### 4. Isolate inline LaTeX / KaTeX math expressions (`$...$`, `$$...$$`)
- **Labels:** `core`, `help wanted`
- **Scope:** Extend `isolateBidiSpans` and `BidiStreamNormalizer` so partial inline math streams never flip variable order (`E = mc^2`, `\frac{a}{b}`).
- **Acceptance criteria:** Streaming test splitting `$E = mc^2$` across 4 arbitrary chunks renders cleanly with `LRI`/`PDI`.

### 5. Enforce CSS logical properties lint rule across `packages/react`
- **Labels:** `good first issue`, `help wanted`
- **Scope:** Add an ESLint/Stylelint check rejecting hardcoded `marginLeft`, `paddingRight`, `textAlign: 'left'`, and `borderLeft` in UI primitives (except explicit `dir="ltr"` code blocks).
- **Acceptance criteria:** CI step catches physical property regressions in PRs.

### 6. Handle split triple-backtick code fences and language tags mid-stream
- **Labels:** `core`
- **Scope:** Harden `BidiStreamNormalizer` when chunks split inside ```` ```typescript ```` or closing ```` ``` ```` markers.
- **Acceptance criteria:** Randomized 1-char, 2-char, and 3-char chunk fuzz test matches single-shot output identically.

### 7. Build OpenAI / OpenRouter SSE stream adapter
- **Labels:** `help wanted`, `core`
- **Scope:** Create an optional adapter wrapping OpenAI-compatible Server-Sent Events (`delta.content`) through `createBidiTransformStream()`.
- **Acceptance criteria:** Zero extra runtime dependencies; example added for OpenRouter streaming in `apps/playground`.

### 8. Auto-detect per-cell direction inside RTL Markdown tables
- **Labels:** `core`, `help wanted`
- **Scope:** In `BidiMarkdown`, assign `dir="ltr"` to numeric/code-only cells while keeping prose cells aligned to table direction (`text-align: start`).
- **Acceptance criteria:** Mixed table with Persian headers, English API names, and numeric latency columns aligns cleanly.

### 9. Add copy-safe helper (`stripBidiIsolates`) button on code & message blocks
- **Labels:** `good first issue`
- **Scope:** Ensure copying text from normalized messages never leaks invisible `\u2066`–`\u2069` characters into terminals or spreadsheets.
- **Acceptance criteria:** Unit test verifying round-trip `stripBidiIsolates(isolateBidiSpans(s)) === s`.

### 10. Support RTL/LTR mixed file paths and CLI commands inside inline spans
- **Labels:** `core`, `good first issue`
- **Scope:** Extend `LTR_SPAN_RE` to isolate Windows paths (`C:\Users\dev`), scoped npm packages (`@scope/pkg@1.2.3`), and flags (`--save-dev`).
- **Acceptance criteria:** New regex fixtures pass without over-matching Persian punctuation.

### 11. Add Vercel AI SDK (`useChat`) integration example in `apps/playground`
- **Labels:** `help wanted`, `good first issue`
- **Scope:** Add a concise doc + minimal example showing how to plug `@bidiflow/react` into Next.js App Router chat UIs.
- **Acceptance criteria:** Copy-pasteable guide verified with zero app-specific coupling.

### 12. Publish `@bidiflow/core` and `@bidiflow/react` with GitHub Actions & Changesets
- **Labels:** `core`, `help wanted`
- **Scope:** Add Changesets config and npm provenance publishing workflow triggered on tagged releases.
- **Acceptance criteria:** Dry-run `npm pack` succeeds cleanly for both workspace packages.
