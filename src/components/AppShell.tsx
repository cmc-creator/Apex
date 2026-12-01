'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import AIAssistant from '@/components/AIAssistant';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setDrawerOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  if (pathname === '/login' || pathname === '/signup') {
    return <>{children}</>;
  }

  return (
    <>
      <div className="flex min-h-screen bg-transparent">
        <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b border-[#c6a15b]/20 bg-[#0a0a0b]/95 px-4 backdrop-blur-xl md:hidden">
          <Link href="/" className="font-serif text-xl tracking-wide text-[#f4efe6]">
            Nyx<span className="text-[#c6a15b]">Apex</span>
          </Link>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            aria-expanded={drawerOpen}
            className="rounded-lg p-2 text-[#a79f8f] transition-colors hover:bg-white/[.05] hover:text-[#f4efe6]"
          >
            <Menu className="h-5 w-5" />
          </button>
        </header>

        {drawerOpen && (
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
          />
        )}

        <Sidebar open={drawerOpen} onClose={() => setDrawerOpen(false)} />

        <div className="flex min-h-screen min-w-0 flex-1 flex-col pt-14 md:ml-72 md:pt-0">
          {children}
        </div>
      </div>
      <AIAssistant />
    </>
  );
}
