import type { Metadata } from 'next';
import { JetBrains_Mono, Vazirmatn } from 'next/font/google';
import './globals.css';

const vazirmatn = Vazirmatn({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-vazirmatn',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'BidiFlow — Open-source RTL & BiDi toolkit for streaming AI interfaces',
  description:
    'Interactive playground and starter toolkit for streaming Persian, Arabic, Hebrew, and Urdu AI responses without BiDi flicker, broken punctuation, or scrambled inline code.',
  openGraph: {
    title: 'BidiFlow Playground',
    description: 'Open-source RTL & BiDi toolkit for streaming AI interfaces',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" className={`${vazirmatn.variable} ${jetbrainsMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
