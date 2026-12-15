import Link from 'next/link';

export function Footer() {
  return (
    <footer className="mt-16 bg-ink text-peach">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-5 py-12 md:px-8">
        <div>
          <div className="font-display text-2xl font-bold">
            affiliate<span className="text-sun">.commerce</span>
          </div>
          <p className="mt-1 text-sm text-line-strong">Little finds from local makers.</p>
        </div>
        <nav className="flex flex-wrap gap-7 text-sm font-medium">
          <Link href="/" className="hover:text-white">Shop</Link>
          <Link href="/register" className="hover:text-white">Sell with us</Link>
          <Link href="/affiliate" className="hover:text-white">Earn with links</Link>
          <Link href="/journey" className="hover:text-white">Platform journeys</Link>
          <Link href="/process" className="hover:text-white">How an order flows</Link>
        </nav>
      </div>
    </footer>
  );
}
