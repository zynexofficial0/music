import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { Toaster } from '@/components/ui/sonner';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Karsaaz Studio — Browser Music Production',
  description: 'Produce, tune, mix, and export your songs in one browser studio. Autotune vocals, build beats, export finished tracks.',
  openGraph: {
    title: 'Karsaaz Studio',
    description: 'Browser-based music production studio with autotune, beat making, and export.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-background text-foreground antialiased`}>
        {children}
        <Toaster theme="dark" position="bottom-right" />
      </body>
    </html>
  );
}
