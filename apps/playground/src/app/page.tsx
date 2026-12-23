'use client';

import { useEffect, useState } from 'react';
import { BidiMarkdown, ToolCallCard, useBidiStream } from '@bidiflow/react';

const SAMPLE_RESPONSE = `برای راه‌اندازی سریع، دستور \`npm install @bidiflow/core @bidiflow/react\` را اجرا کنید و مستندات را در https://example.com/docs ببینید.

درخواست نمونه به مسیر GET /v1/chat/completions روی نسخه v2.4 ارسال می‌شود:

\`\`\`ts
import { BidiStreamNormalizer } from '@bidiflow/core';

const normalizer = new BidiStreamNormalizer({ baseDirection: 'auto' });
console.log(normalizer.push('سلام! نسخه v2.4 آماده است.'));
\`\`\`

| زبان | جهت پایه | وضعیت |
| --- | --- | --- |
| فارسی (fa) | RTL | پشتیبانی کامل |
| العربية (ar) | RTL | پشتیبانی کامل |
| עברית (he) | RTL | پشتیبانی کامل |`;

export default function PlaygroundPage() {
  const [cursor, setCursor] = useState(0);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!running || cursor >= SAMPLE_RESPONSE.length) return;
    const id = setTimeout(() => setCursor((c) => Math.min(c + 4, SAMPLE_RESPONSE.length)), 35);
    return () => clearTimeout(id);
  }, [running, cursor]);

  const rawChunk = SAMPLE_RESPONSE.slice(0, cursor);
  const normalized = useBidiStream(rawChunk, { baseDirection: 'auto' });
  const isDone = cursor >= SAMPLE_RESPONSE.length;

  return (
    <main className="bf-shell">
      <header className="bf-header">
        <div>
          <div className="bf-brand-row">
            <h1 className="bf-title" dir="ltr">
              BidiFlow Playground
            </h1>
            <span className="bf-version-pill" dir="ltr">
              v0.1.0 · MIT
            </span>
          </div>
          <p className="bf-subtitle">
            مقایسه زنده خروجی استریم خام و نرمال‌شده برای متن ترکیبی RTL/LTR
          </p>
        </div>

        <div className="bf-actions">
          <button
            type="button"
            onClick={() => {
              setCursor(0);
              setRunning(true);
            }}
            className="bf-btn bf-btn-primary"
          >
            پخش مجدد استریم
          </button>
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="bf-btn bf-btn-secondary"
          >
            {running ? 'توقف' : 'ادامه'}
          </button>
        </div>
      </header>

      <section className="bf-grid" aria-label="مقایسه استریم خام و BidiFlow">
        <article className="bf-card bf-card-before">
          <div className="bf-card-header">
            <span className="bf-pill bf-pill-before">Before · Raw Streaming</span>
            <span className="bf-meta" dir="ltr">
              dir=&quot;ltr&quot;
            </span>
          </div>
          <pre dir="ltr" className="bf-raw-pre">
            {rawChunk}
          </pre>
        </article>

        <article className="bf-card bf-card-after">
          <div className="bf-card-header">
            <span className="bf-pill bf-pill-after">After · BidiFlow</span>
            <span className="bf-meta" dir="ltr">
              dir=&quot;{normalized.direction}&quot;
            </span>
          </div>
          <div className="bf-after-body">
            <BidiMarkdown content={normalized.text} direction={normalized.direction} />
            <ToolCallCard
              toolName="normalize_stream"
              status={isDone ? 'completed' : 'running'}
              summary={
                isDone
                  ? 'تمام توکن‌ها با ایزوله‌سازی Unicode پردازش شدند.'
                  : 'در حال پردازش استریم...'
              }
            />
          </div>
        </article>
      </section>

      <footer className="bf-footer">
        Open-source RTL &amp; BiDi toolkit for streaming AI interfaces ·{' '}
        <span dir="ltr">@bidiflow/core</span> + <span dir="ltr">@bidiflow/react</span>
      </footer>
    </main>
  );
}
