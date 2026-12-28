'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { stripBidiIsolates } from '@bidiflow/core';
import { BidiMarkdown, ToolCallCard, useBidiStream } from '@bidiflow/react';

type PresetKey = 'fa' | 'ar' | 'he' | 'ur' | 'custom';

interface PresetDef {
  key: PresetKey;
  label: string;
  dirHint: 'rtl' | 'auto';
  sample: string;
}

const INSTALL_CMD = 'npm install @bidiflow/core @bidiflow/react';

const QUICKSTART_SNIPPET = `import { BidiStreamNormalizer } from '@bidiflow/core';
const normalizer = new BidiStreamNormalizer({ baseDirection: 'auto' });
const chunk = normalizer.push('برای نصب از \`npm install @bidiflow/react\` استفاده کنید.');`;

const PRESETS: PresetDef[] = [
  {
    key: 'fa',
    label: 'فارسی (FA)',
    dirHint: 'rtl',
    sample: `برای راه‌اندازی سریع، دستور \`npm install @bidiflow/core @bidiflow/react\` را اجرا کنید و مستندات را در https://example.com/docs ببینید.

درخواست نمونه به مسیر GET /v1/chat/completions روی نسخه v2.4.0 ارسال می‌شود:

\`\`\`ts
import { BidiStreamNormalizer } from '@bidiflow/core';

const normalizer = new BidiStreamNormalizer({ baseDirection: 'auto' });
console.log(normalizer.push('سلام! نسخه v2.4.0 آماده است.'));
\`\`\`

| زبان | جهت پایه | وضعیت |
| --- | --- | --- |
| فارسی (fa) | RTL | پشتیبانی کامل |
| العربية (ar) | RTL | پشتیبانی کامل |
| עברית (he) | RTL | پشتیبانی کامل |`,
  },
  {
    key: 'ar',
    label: 'العربية (AR)',
    dirHint: 'rtl',
    sample: `لتشغيل الحزمة بسرعة، نفّذ الأمر \`npm install @bidiflow/core @bidiflow/react\` وتصفّح التوثيق على https://example.com/ar/docs.

يتم إرسال الطلب التجريبي إلى المسار POST /v1/messages في الإصدار v2.4.0 بسعر $19.99:

\`\`\`ts
import { isolateBidiSpans } from '@bidiflow/core';

const safe = isolateBidiSpans('تم تحديث API v2.4.0 بنجاح.');
console.log(safe);
\`\`\`

| اللغة | الاتجاه | الحالة |
| --- | --- | --- |
| العربية (ar) | RTL | مدعوم بالكامل |
| فارسی (fa) | RTL | مدعوم بالكامل |
| اردو (ur) | RTL | مدعوم بالكامل |`,
  },
  {
    key: 'he',
    label: 'עברית (HE)',
    dirHint: 'rtl',
    sample: `להתקנה מהירה, הריצו את הפקודה \`npm install @bidiflow/core @bidiflow/react\` ובקרו בתיעוד בכתובת https://example.com/he/docs.

בקשת דוגמה נשלחת אל GET /v1/models בגרסה v1.8.2:

\`\`\`ts
import { detectDirection } from '@bidiflow/core';

const dir = detectDirection('שלום! API v1.8.2 מוכן לעבודה.');
console.log(dir); // 'rtl'
\`\`\`

| שפה | כיוון | סטטוס |
| --- | --- | --- |
| עברית (he) | RTL | תמיכה מלאה |
| العربية (ar) | RTL | תמיכה מלאה |
| فارسی (fa) | RTL | תמיכה מלאה |`,
  },
  {
    key: 'ur',
    label: 'اردو (UR)',
    dirHint: 'rtl',
    sample: `تیز آغاز کے لیے \`npm install @bidiflow/core @bidiflow/react\` چلائیں اور دستاویزات https://example.com/ur/docs پر دیکھیں۔

نمونہ درخواست GET /v1/stream پر ورژن v2.4.0 کے ساتھ بھیجی جاتی ہے:

\`\`\`ts
import { BidiStreamNormalizer } from '@bidiflow/core';

const stream = new BidiStreamNormalizer({ baseDirection: 'auto' });
console.log(stream.push('ورژن v2.4.0 تیار ہے۔'));
\`\`\`

| زبان | سمت | حالت |
| --- | --- | --- |
| اردو (ur) | RTL | مکمل تعاون |
| فارسی (fa) | RTL | مکمل تعاون |
| العربية (ar) | RTL | مکمل تعاون |`,
  },
  {
    key: 'custom',
    label: 'متن دلخواه (Custom)',
    dirHint: 'auto',
    sample: `سلام! این یک متن آزمایشی ترکیبی است. دستور \`git clone https://github.com/mostafaMaghool/bidiflow.git\` را اجرا کنید و روی مسیر GET /api/v1/health نسخه v0.1.0 تست بگیرید.`,
  },
];

const BIDI_TOKEN_RE = /([\u2066\u2067\u2068\u2069\u200E\u200F])/g;

const BIDI_BADGE_META: Record<string, { label: string; cls: string }> = {
  '\u2066': { label: 'LRI', cls: 'bf-xray-pill bf-xray-lri' },
  '\u2067': { label: 'RLI', cls: 'bf-xray-pill bf-xray-rli' },
  '\u2068': { label: 'FSI', cls: 'bf-xray-pill bf-xray-fsi' },
  '\u2069': { label: 'PDI', cls: 'bf-xray-pill bf-xray-pdi' },
  '\u200E': { label: 'LRM', cls: 'bf-xray-pill bf-xray-lri' },
  '\u200F': { label: 'RLM', cls: 'bf-xray-pill bf-xray-rli' },
};

const FEATURES = [
  {
    icon: '0kb',
    title: 'Zero-Dep Core',
    text: 'هسته سبک و بدون هیچ وابستگی خارجی؛ سازگار با مرورگر، Node.js، Edge و Cloudflare Workers.',
  },
  {
    icon: 'SSE',
    title: 'Streaming Safe',
    text: 'نگهداری وضعیت کدبلاک‌ها و بک‌تیک‌های نیمه‌تمام در لحظه استریم بدون پرش یا شکستگی چیدمان.',
  },
  {
    icon: 'CSS',
    title: 'Logical CSS',
    text: 'طراحی بر پایه خاصیت‌های منطقی CSS مانند padding-inline و border-inline-start بدون وابستگی به چپ/راست.',
  },
  {
    icon: 'RTL',
    title: '4+ RTL Scripts',
    text: 'پشتیبانی و تشخیص هوشمند جهت متن برای فارسی، عربی، عبری، اردو و متون ترکیبی با کد و لینک.',
  },
];

function renderXRayNodes(text: string): React.ReactNode[] {
  return text.split(BIDI_TOKEN_RE).map((part, idx) => {
    const meta = BIDI_BADGE_META[part];
    if (meta) {
      return (
        <span key={idx} className={meta.cls} title={`Unicode U+${part.charCodeAt(0).toString(16).toUpperCase()}`}>
          {meta.label}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function getSpeedDelayMs(speedValue: number): { delayMs: number; step: number; label: string } {
  if (speedValue <= 33) return { delayMs: 85, step: 2, label: 'Slow' };
  if (speedValue <= 66) return { delayMs: 38, step: 4, label: 'Normal' };
  return { delayMs: 16, step: 8, label: 'Fast' };
}

function copyText(value: string, onDone: () => void): void {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(value).then(onDone).catch(() => onDone());
    return;
  }
  const el = document.createElement('textarea');
  el.value = value;
  el.style.position = 'fixed';
  el.style.opacity = '0';
  document.body.appendChild(el);
  el.select();
  try {
    document.execCommand('copy');
  } finally {
    document.body.removeChild(el);
  }
  onDone();
}

export default function PlaygroundPage() {
  const [presetKey, setPresetKey] = useState<PresetKey>('fa');
  const [customText, setCustomText] = useState<string>(PRESETS[4].sample);
  const [cursor, setCursor] = useState<number>(0);
  const [running, setRunning] = useState<boolean>(true);
  const [speed, setSpeed] = useState<number>(50);
  const [xrayMode, setXrayMode] = useState<boolean>(false);

  const [copiedInstall, setCopiedInstall] = useState<boolean>(false);
  const [copiedOutput, setCopiedOutput] = useState<boolean>(false);
  const [copiedQuickstart, setCopiedQuickstart] = useState<boolean>(false);

  const activeSource = useMemo(() => {
    if (presetKey === 'custom') return customText;
    return PRESETS.find((p) => p.key === presetKey)?.sample ?? PRESETS[0].sample;
  }, [presetKey, customText]);

  const speedConfig = getSpeedDelayMs(speed);

  useEffect(() => {
    if (!running || cursor >= activeSource.length) return;
    const id = setTimeout(() => {
      setCursor((c) => Math.min(c + speedConfig.step, activeSource.length));
    }, speedConfig.delayMs);
    return () => clearTimeout(id);
  }, [running, cursor, activeSource.length, speedConfig.delayMs, speedConfig.step]);

  const rawChunk = activeSource.slice(0, cursor);
  const normalized = useBidiStream(rawChunk, { baseDirection: 'auto' });
  const isDone = cursor >= activeSource.length;
  const progressPct = activeSource.length > 0 ? Math.round((cursor / activeSource.length) * 100) : 100;

  const isolateCount = useMemo(() => {
    const matches = normalized.text.match(BIDI_TOKEN_RE);
    return matches ? matches.length : 0;
  }, [normalized.text]);

  function selectPreset(key: PresetKey) {
    setPresetKey(key);
    setCursor(0);
    setRunning(true);
  }

  function handleReplay() {
    setCursor(0);
    setRunning(true);
  }

  function triggerCopyFlag(setter: (val: boolean) => void) {
    setter(true);
    setTimeout(() => setter(false), 1800);
  }

  return (
    <div className="bf-page">
      <nav className="bf-nav" aria-label="Primary navigation">
        <div className="bf-container bf-nav-inner">
          <a href="#" className="bf-nav-brand" dir="ltr">
            <span className="bf-logo-mark">BF</span>
            <span>BidiFlow</span>
          </a>
          <div className="bf-nav-links">
            <a href="#playground">Playground</a>
            <a href="#features">Features</a>
            <a href="https://github.com/mostafaMaghool/bidiflow" target="_blank" rel="noreferrer">
              GitHub
            </a>
          </div>
        </div>
      </nav>

      <main className="bf-container">
        {/* Hero */}
        <header className="bf-hero">
          <div className="bf-badge" dir="ltr">
            <span className="bf-badge-dot" aria-hidden="true" />
            <span>v0.1.0 · MIT</span>
          </div>

          <h1 className="bf-hero-title" dir="ltr">
            BidiFlow
          </h1>
          <p className="bf-hero-tagline" dir="ltr">
            Open-source RTL &amp; BiDi toolkit for streaming AI interfaces
          </p>
          <p className="bf-hero-sub">
            پایان پرش جهت متن، به‌هم‌ریختن نقطه‌گذاری و جابه‌جایی کدهای خطی هنگام استریم پاسخ‌های فارسی، عربی، عبری و اردو.
          </p>

          <div className="bf-hero-cta">
            <a
              href="https://github.com/mostafaMaghool/bidiflow"
              target="_blank"
              rel="noreferrer"
              className="bf-btn bf-btn-primary"
              dir="ltr"
            >
              View on GitHub
            </a>
            <a href="#playground" className="bf-btn bf-btn-secondary">
              تست زنده در Playground
            </a>
          </div>

          <div>
            <div className="bf-install-bar" dir="ltr">
              <code className="bf-install-cmd">
                <span className="bf-install-prompt">$</span>
                {INSTALL_CMD}
              </code>
              <button
                type="button"
                className={`bf-copy-pill${copiedInstall ? ' is-copied' : ''}`}
                onClick={() => copyText(INSTALL_CMD, () => triggerCopyFlag(setCopiedInstall))}
              >
                {copiedInstall ? 'Copied!' : 'Copy'}
              </button>
            </div>
          </div>
        </header>

        {/* Interactive Playground */}
        <section id="playground" className="bf-section" aria-label="Interactive BiDi streaming playground">
          <div className="bf-playground-card">
            <div className="bf-toolbar">
              <div className="bf-tabs" role="tablist" aria-label="Language presets">
                {PRESETS.map((preset) => (
                  <button
                    key={preset.key}
                    type="button"
                    role="tab"
                    aria-selected={presetKey === preset.key}
                    className={`bf-tab${presetKey === preset.key ? ' is-active' : ''}`}
                    onClick={() => selectPreset(preset.key)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <span className="bf-meta" dir="ltr">
                {isolateCount} Unicode isolates active
              </span>
            </div>

            <div className="bf-controls">
              <div className="bf-control-group">
                <button type="button" className="bf-btn bf-btn-primary bf-btn-sm" onClick={handleReplay}>
                  پخش مجدد
                </button>
                <button
                  type="button"
                  className="bf-btn bf-btn-secondary bf-btn-sm"
                  onClick={() => setRunning((r) => !r)}
                >
                  {running ? 'توقف' : 'ادامه'}
                </button>
              </div>

              <button
                type="button"
                className={`bf-xray-toggle${xrayMode ? ' is-on' : ''}`}
                aria-pressed={xrayMode}
                onClick={() => setXrayMode((v) => !v)}
              >
                <span className="bf-xray-dot" aria-hidden="true" />
                <span dir="ltr">Show BiDi Isolates (X-Ray)</span>
              </button>

              <label className="bf-speed-wrap" dir="ltr">
                <span>Speed</span>
                <input
                  type="range"
                  min={1}
                  max={100}
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="bf-slider"
                  aria-label="Stream speed"
                />
                <span className="bf-speed-label">{speedConfig.label}</span>
              </label>
            </div>

            {presetKey === 'custom' && (
              <div className="bf-custom-wrap">
                <label htmlFor="bf-custom-input" className="bf-custom-label">
                  متن ترکیبی خودتان را بنویسید یا Paste کنید تا زنده استریم شود:
                </label>
                <textarea
                  id="bf-custom-input"
                  className="bf-textarea"
                  value={customText}
                  onChange={(e) => {
                    setCustomText(e.target.value);
                    setCursor(0);
                    setRunning(true);
                  }}
                  placeholder="متن فارسی/عربی/عبری/اردو همراه با `npm install` یا https://example.com ..."
                />
              </div>
            )}

            <div className="bf-grid">
              {/* Before Card */}
              <article className="bf-compare-card bf-compare-before">
                <div className="bf-card-head">
                  <span className="bf-pill bf-pill-before">Before · Raw Streaming</span>
                  <span className="bf-meta" dir="ltr">
                    dir=&quot;ltr&quot;
                  </span>
                </div>
                <pre dir="ltr" className="bf-raw-pre">
                  {rawChunk}
                </pre>
              </article>

              {/* After Card */}
              <article className="bf-compare-card bf-compare-after">
                <div className="bf-card-head">
                  <span className="bf-pill bf-pill-after">After · BidiFlow</span>
                  <div className="bf-card-head-end">
                    <span className="bf-meta" dir="ltr">
                      dir=&quot;{normalized.direction}&quot;
                    </span>
                    <button
                      type="button"
                      className={`bf-copy-pill${copiedOutput ? ' is-copied' : ''}`}
                      onClick={() => copyText(stripBidiIsolates(normalized.text), () => triggerCopyFlag(setCopiedOutput))}
                    >
                      {copiedOutput ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                </div>

                <div className="bf-after-body">
                  {xrayMode ? (
                    <div>
                      <div className="bf-xray-legend" dir="ltr">
                        <span>
                          <span className="bf-xray-pill bf-xray-lri">LRI</span> U+2066
                        </span>
                        <span>
                          <span className="bf-xray-pill bf-xray-rli">RLI</span> U+2067
                        </span>
                        <span>
                          <span className="bf-xray-pill bf-xray-fsi">FSI</span> U+2068
                        </span>
                        <span>
                          <span className="bf-xray-pill bf-xray-pdi">PDI</span> U+2069
                        </span>
                      </div>
                      <div className="bf-xray-box" dir={normalized.direction}>
                        {renderXRayNodes(normalized.text)}
                      </div>
                    </div>
                  ) : (
                    <BidiMarkdown content={normalized.text} direction={normalized.direction} />
                  )}

                  <ToolCallCard
                    toolName="normalize_stream"
                    status={isDone ? 'completed' : 'running'}
                    summary={
                      isDone
                        ? `تکمیل شد · ${isolateCount} ایزوله Unicode در جریان استریم اعمال شد.`
                        : 'در حال پردازش و ایزوله‌سازی توکن‌ها...'
                    }
                  />
                </div>
              </article>
            </div>

            <div className="bf-progress-track" aria-hidden="true">
              <div className="bf-progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
        </section>

        {/* Features + Quickstart */}
        <section id="features" className="bf-section" aria-label="BidiFlow features and quickstart">
          <div className="bf-section-head">
            <h2 className="bf-section-title">چرا BidiFlow؟</h2>
            <p className="bf-section-desc">
              ساخته‌شده برای ادغام تمیز در اپلیکیشن‌های Next.js، React و رابط‌های چت هوش مصنوعی چندزبانه.
            </p>
          </div>

          <div className="bf-features-grid">
            {FEATURES.map((item) => (
              <article key={item.title} className="bf-feature-card">
                <div className="bf-feature-icon" dir="ltr">
                  {item.icon}
                </div>
                <h3 className="bf-feature-title" dir="ltr">
                  {item.title}
                </h3>
                <p className="bf-feature-text">{item.text}</p>
              </article>
            ))}
          </div>

          <div className="bf-quickstart">
            <div className="bf-quickstart-head">
              <h3 className="bf-quickstart-title" dir="ltr">
                Quickstart (@bidiflow/core)
              </h3>
              <button
                type="button"
                className={`bf-copy-pill${copiedQuickstart ? ' is-copied' : ''}`}
                onClick={() => copyText(QUICKSTART_SNIPPET, () => triggerCopyFlag(setCopiedQuickstart))}
              >
                {copiedQuickstart ? 'Copied!' : 'Copy snippet'}
              </button>
            </div>
            <pre className="bf-code-pre" dir="ltr">
              <code>{QUICKSTART_SNIPPET}</code>
            </pre>
          </div>
        </section>

        {/* Footer */}
        <footer className="bf-footer">
          <div>
            MIT License © 2026 Mostafa Maghool ·{' '}
            <span dir="ltr">BidiFlow</span>
          </div>
          <div className="bf-footer-links" dir="ltr">
            <a href="https://github.com/mostafaMaghool/bidiflow" target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a href="https://github.com/mostafaMaghool/bidiflow/blob/main/LICENSE" target="_blank" rel="noreferrer">
              MIT License
            </a>
            <a href="https://github.com/mostafaMaghool/bidiflow/issues" target="_blank" rel="noreferrer">
              Issues
            </a>
          </div>
        </footer>
      </main>
    </div>
  );
}
