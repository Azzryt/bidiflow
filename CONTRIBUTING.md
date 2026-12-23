# Contributing to BidiFlow

Thanks for your interest in contributing to **BidiFlow** — an open-source RTL & BiDi toolkit for streaming AI interfaces.

## Development Setup

```bash
git clone https://github.com/mostafaMaghool/bidiflow.git
cd bidiflow
npm install
npm test
npm run build
```

## Project Architecture

- `packages/core`: Framework-agnostic TypeScript BiDi detection, Unicode isolation (`FSI`/`LRI`/`RLI`/`PDI`), and streaming token normalization.
- `packages/react`: React primitives for streaming RTL/BiDi Markdown, inline code, tables, and AI tool-call cards using CSS logical properties.
- `apps/playground`: Light-theme Next.js RTL playground demonstrating real-time mixed-direction streaming.
- `docs/GITHUB_ISSUES_BACKLOG.md`: Starter backlog of scoped issues ready to pick up.

## Guidelines

1. **Zero physical CSS directions:** Use logical CSS properties (`margin-inline-start`, `padding-inline-end`, `text-align: start`, `border-inline-start`) instead of `left`/`right`.
2. **Test across scripts:** When fixing BiDi edge cases, add fixtures covering Persian (`fa`), Arabic (`ar`), Hebrew (`he`), and Urdu (`ur`) mixed with English code, URLs, numbers, and punctuation.
3. **Keep `@bidiflow/core` dependency-free:** Core helpers must run cleanly in browsers, Node.js, Cloudflare Workers, and Deno.
4. **Conventional Commits:** Use `feat:`, `fix:`, `docs:`, `test:`, or `chore:` prefixes in PR titles.

## Submitting a Pull Request

1. Fork the repository and create a branch from `main`.
2. Add or update unit tests in `packages/core/tests/`.
3. Run `npm test` and confirm all checks pass.
4. Open a PR linking the relevant issue and including a short Before/After snippet for any visual BiDi fix.
