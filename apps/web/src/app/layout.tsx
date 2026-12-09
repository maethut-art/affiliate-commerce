import type { Metadata } from 'next';
import { Bricolage_Grotesque, Geist, Geist_Mono } from 'next/font/google';
import { Suspense } from 'react';
import { Footer } from '@/components/footer';
import { Nav } from '@/components/nav';
import { Providers } from '@/components/providers';
import './globals.css';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });
const bricolage = Bricolage_Grotesque({ variable: '--font-bricolage', subsets: ['latin'], weight: ['600', '700', '800'] });

export const metadata: Metadata = {
  title: 'affiliate.commerce · Little finds, big joy',
  description: 'Shop small local sellers, sell your own products, or earn by sharing links.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${bricolage.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <Providers>
          <Suspense fallback={<div className="h-[72px] border-b border-line bg-white" />}>
            <Nav />
          </Suspense>
          <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-10 md:px-8">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
