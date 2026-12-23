import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'BidiFlow Playground',
  description: 'Light-theme RTL & BiDi streaming demo for AI interfaces',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body className="antialiased">{children}</body>
    </html>
  );
}
