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

  return (
    <main className="mx-auto max-w-4xl p-6 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">BidiFlow Playground</h1>
          <p className="text-sm text-slate-600">مقایسه زنده خروجی استریم خام و نرمال‌شده برای متن ترکیبی RTL/LTR</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => {
              setCursor(0);
              setRunning(true);
            }}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white"
          >
            پخش مجدد استریم
          </button>
          <button
            onClick={() => setRunning((r) => !r)}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700"
          >
            {running ? 'توقف' : 'ادامه'}
          </button>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
          <div className="text-xs font-semibold text-rose-600">Before (Raw Streaming)</div>
          <pre dir="ltr" className="whitespace-pre-wrap text-sm text-slate-700 font-sans">
            {rawChunk}
          </pre>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-700">After (BidiFlow)</span>
            <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
              dir={normalized.direction}
            </span>
          </div>
          <BidiMarkdown content={normalized.text} direction={normalized.direction} />
          <ToolCallCard
            toolName="normalize_stream"
            status={cursor >= SAMPLE_RESPONSE.length ? 'completed' : 'running'}
            summary={cursor >= SAMPLE_RESPONSE.length ? 'تمام توکن‌ها با ایزوله‌سازی Unicode پردازش شدند.' : 'در حال پردازش استریم...'}
          />
        </div>
      </section>
    </main>
  );
}
