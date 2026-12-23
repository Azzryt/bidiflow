<div dir="rtl">

# BidiFlow (بیدی‌فلو)

**ابزار متن‌باز مدیریت RTL و BiDi برای رابط‌های کاربری هوش مصنوعی در حالت استریم (Streaming AI Interfaces).**

دیگر نیازی نیست هنگام استریم شدن پاسخ‌های فارسی، عربی، عبری یا اردو در چت‌بات‌های هوش مصنوعی، شاهد پرش نقطه‌گذاری، به‌هم‌ریختن کدهای خطی یا تغییر جهت ناگهانی پاراگراف‌ها باشید.

[English README](./README.md) · [راهنمای مشارکت](./CONTRIBUTING.md) · [فهرست ایشوها](./docs/GITHUB_ISSUES_BACKLOG.md) · [مجوز MIT](./LICENSE)

---

## چرا BidiFlow؟

بیشتر رابط‌های چت هوش مصنوعی برای متن چپ‌به‌راست (LTR) طراحی شده‌اند. به محض اینکه مدل یک متن ترکیبی فارسی و انگلیسی تولید می‌کند (مثل کد، لینک، عدد یا نام ابزار)، در حالت استریم این مشکلات رخ می‌دهد:

- **لرزش جهت متن:** اگر چند توکن اول انگلیسی باشند، کل پاراگراف ابتدا `ltr` و سپس ناگهان `rtl` می‌شود.
- **به‌هم‌ریختن نقطه‌گذاری:** نقطه، ویرگول، دونقطه و پرانتزها به سمت اشتباه خط منتقل می‌شوند.
- **جابه‌جایی کد و لینک:** رشته‌هایی مثل `GET /v1/models` یا `npm install` در میان کلمات فارسی برعکس نمایش داده می‌شوند.
- **بلاک‌های کد نیمه‌تمام در استریم:** هنگام رسیدن نصفه بک‌تیک‌ها (` ``` `)، چیدمان پیام تا دریافت توکن بسته موقتاً می‌شکند.

## شروع سریع

```bash
npm install @bidiflow/core @bidiflow/react
```

### استفاده از هسته (بدون وابستگی به فریم‌ورک)

```ts
import { BidiStreamNormalizer, isolateBidiSpans } from '@bidiflow/core';

const stream = new BidiStreamNormalizer({ baseDirection: 'auto' });

for (const chunk of ['برای ', 'شروع ', '`npm install` ', 'را اجرا کنید.']) {
  const output = stream.push(chunk);
  console.log(output);
}
stream.flush();
```

### ساختار مخزن (Monorepo)

- `packages/core`: تشخیص جهت متن، ایزوله‌سازی یونیکد (`LRI`/`RLI`/`FSI`/`PDI`) و نرمال‌ساز استریم بدون وابستگی خارجی.
- `packages/react`: کامپوننت‌های آماده React شامل `BidiText`، `BidiMarkdown`، `ToolCallCard` و هوک `useBidiStream` با CSS Logical Properties.
- `apps/playground`: دموی تعاملی Next.js با تم روشن برای تست زنده متن‌های ترکیبی RTL/LTR.
- `docs/GITHUB_ISSUES_BACKLOG.md`: ۱۲ ایشو آماده با برچسب‌های `good first issue`، `help wanted` و `core`.

## نقشه راه

- [x] تشخیص هوشمند جهت متن برای زبان‌های فارسی، عربی، عبری و اردو
- [x] ایزوله‌سازی لینک‌ها، ایمیل‌ها، مسیرها، کد خطی و اعداد
- [x] نرمال‌ساز استریم با نگهداری وضعیت بک‌تیک و بلاک کد
- [x] کامپوننت‌های اولیه React با خاصیت‌های منطقی CSS
- [ ] ترازبندی هوشمند جداول Markdown و فرمول‌های ریاضی (KaTeX)
- [ ] آداپتورهای استریم برای OpenRouter و Vercel AI SDK
- [ ] مجموعه تست‌های مرجع چندزبانه (`fa`، `ar`، `he`، `ur`)

## مجوز

MIT © 2026 Mostafa Maghool

</div>
