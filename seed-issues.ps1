# Seed BidiFlow labels and all 12 launch issues into mostafaMaghool/bidiflow
# Requires GitHub CLI (`gh`) authenticated via `gh auth login`.
param(
    [string]$Repo = "mostafaMaghool/bidiflow"
)

$ErrorActionPreference = "Stop"

Write-Host "Creating labels on $Repo..." -ForegroundColor Cyan
gh label create "good first issue" --repo $Repo --color "7057ff" --description "Good for newcomers" --force
gh label create "help wanted"      --repo $Repo --color "008672" --description "Extra attention is needed" --force
gh label create "core"             --repo $Repo --color "1d76db" --description "Core BiDi normalizer, isolator, or streaming engine" --force

$issues = @(
    @{
        Title  = 'Add Persian (`fa`) & Arabic (`ar`) BiDi streaming test fixture suite'
        Labels = @("good first issue", "help wanted")
        Body   = @'
## Scope
Add JSON/Markdown test fixtures covering mixed Persian/Arabic prose with inline code, prices (`$29.99`), URLs, dates, and trailing punctuation.

## Acceptance criteria
- [ ] At least 25 real-world streaming cases added under `packages/core/tests/fixtures/` and executed by `npm test`.
'@
    },
    @{
        Title  = 'Add Hebrew (`he`) & Urdu (`ur`) RTL direction detection fixtures'
        Labels = @("good first issue", "help wanted")
        Body   = @'
## Scope
Verify script detection and punctuation anchoring for Hebrew and Urdu, including right-pointing parentheses and Arabic-Indic vs Extended Arabic-Indic digits.

## Acceptance criteria
- [ ] Passing unit tests for both scripts with mixed English technical terms.
'@
    },
    @{
        Title  = 'Preserve trailing punctuation polarity at end of mixed RTL sentences'
        Labels = @("core", "help wanted")
        Body   = @'
## Scope
Fix edge cases where a period (`.`), colon (`:`), or question mark (`?`/`؟`) following an isolated LTR span jumps to the visual end of the wrong run.

## Acceptance criteria
- [ ] Explicit test coverage for `متن تست API v2.` and `آیا از React استفاده می‌کنید؟`.
'@
    },
    @{
        Title  = 'Isolate inline LaTeX / KaTeX math expressions (`$...$`, `$$...$$`)'
        Labels = @("core", "help wanted")
        Body   = @'
## Scope
Extend `isolateBidiSpans` and `BidiStreamNormalizer` so partial inline math streams never flip variable order (`E = mc^2`, `\frac{a}{b}`).

## Acceptance criteria
- [ ] Streaming test splitting `$E = mc^2$` across 4 arbitrary chunks renders cleanly with `LRI`/`PDI`.
'@
    },
    @{
        Title  = 'Enforce CSS logical properties lint rule across `packages/react`'
        Labels = @("good first issue", "help wanted")
        Body   = @'
## Scope
Add an ESLint/Stylelint check rejecting hardcoded `marginLeft`, `paddingRight`, `textAlign: 'left'`, and `borderLeft` in UI primitives (except explicit `dir="ltr"` code blocks).

## Acceptance criteria
- [ ] CI step catches physical property regressions in PRs.
'@
    },
    @{
        Title  = 'Handle split triple-backtick code fences and language tags mid-stream'
        Labels = @("core")
        Body   = @'
## Scope
Harden `BidiStreamNormalizer` when chunks split inside ```` ```typescript ```` or closing ```` ``` ```` markers.

## Acceptance criteria
- [ ] Randomized 1-char, 2-char, and 3-char chunk fuzz test matches single-shot output identically.
'@
    },
    @{
        Title  = 'Build OpenAI / OpenRouter SSE stream adapter'
        Labels = @("help wanted", "core")
        Body   = @'
## Scope
Create an optional adapter wrapping OpenAI-compatible Server-Sent Events (`delta.content`) through `createBidiTransformStream()`.

## Acceptance criteria
- [ ] Zero extra runtime dependencies; example added for OpenRouter streaming in `apps/playground`.
'@
    },
    @{
        Title  = 'Auto-detect per-cell direction inside RTL Markdown tables'
        Labels = @("core", "help wanted")
        Body   = @'
## Scope
In `BidiMarkdown`, assign `dir="ltr"` to numeric/code-only cells while keeping prose cells aligned to table direction (`text-align: start`).

## Acceptance criteria
- [ ] Mixed table with Persian headers, English API names, and numeric latency columns aligns cleanly.
'@
    },
    @{
        Title  = 'Add copy-safe helper (`stripBidiIsolates`) button on code & message blocks'
        Labels = @("good first issue")
        Body   = @'
## Scope
Ensure copying text from normalized messages never leaks invisible `\u2066`–`\u2069` characters into terminals or spreadsheets.

## Acceptance criteria
- [ ] Unit test verifying round-trip `stripBidiIsolates(isolateBidiSpans(s)) === s`.
'@
    },
    @{
        Title  = 'Support RTL/LTR mixed file paths and CLI commands inside inline spans'
        Labels = @("core", "good first issue")
        Body   = @'
## Scope
Extend `LTR_SPAN_RE` to isolate Windows paths (`C:\Users\dev`), scoped npm packages (`@scope/pkg@1.2.3`), and flags (`--save-dev`).

## Acceptance criteria
- [ ] New regex fixtures pass without over-matching Persian punctuation.
'@
    },
    @{
        Title  = 'Add Vercel AI SDK (`useChat`) integration example in `apps/playground`'
        Labels = @("help wanted", "good first issue")
        Body   = @'
## Scope
Add a concise doc + minimal example showing how to plug `@bidiflow/react` into Next.js App Router chat UIs.

## Acceptance criteria
- [ ] Copy-pasteable guide verified with zero app-specific coupling.
'@
    },
    @{
        Title  = 'Publish `@bidiflow/core` and `@bidiflow/react` with GitHub Actions & Changesets'
        Labels = @("core", "help wanted")
        Body   = @'
## Scope
Add Changesets config and npm provenance publishing workflow triggered on tagged releases.

## Acceptance criteria
- [ ] Dry-run `npm pack` succeeds cleanly for both workspace packages.
'@
    }
)

Write-Host "Creating $($issues.Count) issues on $Repo..." -ForegroundColor Cyan
foreach ($issue in $issues) {
    $labelArgs = @()
    foreach ($label in $issue.Labels) {
        $labelArgs += @("--label", $label)
    }
    gh issue create --repo $Repo --title $issue.Title --body $issue.Body @labelArgs
    if ($LASTEXITCODE -ne 0) {
        throw "Failed creating issue: $($issue.Title)"
    }
}

Write-Host "Done! Seeded 3 labels and $($issues.Count) issues into $Repo." -ForegroundColor Green
