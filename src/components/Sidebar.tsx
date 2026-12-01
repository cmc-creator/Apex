'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Calendar, FileCheck, FileText, FolderKanban, Globe, LayoutDashboard, LogOut, Rocket, Settings, TrendingUp, Users, X } from 'lucide-react';
import NyxApexLogo from './NyxApexLogo';
import { cn } from '@/lib/utils';

const nav = [
  ['/', 'Command center', LayoutDashboard],
  ['/clients', 'Relationships', Users],
  ['/projects', 'Delivery', FolderKanban],
  ['/invoices', 'Cashflow', FileText],
  ['/contracts', 'Agreements', FileCheck],
  ['/scheduling', 'Calendar', Calendar],
  ['/finances', 'Intelligence', TrendingUp],
  ['/portal', 'Client portal', Globe],
  ['/strategy', 'Growth lab', Rocket],
] as const;

interface MeResponse {
  user?: { display_name?: string; email?: string };
  workspace?: { name?: string } | null;
}

export default function Sidebar({ open = false, onClose }: { open?: boolean; onClose?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => { if (!cancelled && data) setMe(data as MeResponse); })
      .catch(() => { /* identity is decorative here; the shell works without it */ });
    return () => { cancelled = true; };
  }, []);

  async function signOut() {
    setSigningOut(true);
    try {
      await fetch('/api/auth/sign-out', { method: 'POST' });
    } catch { /* the cookie may already be gone; route to login either way */ }
    router.push('/login');
    router.refresh();
  }

  return (
    <aside className={cn(
      'fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-[#c6a15b]/20 bg-[#0b0b0c] p-5 transition-transform duration-300 md:z-30 md:translate-x-0',
      open ? 'translate-x-0' : '-translate-x-full',
    )}>
      <div className="mb-10 flex items-start justify-between px-2 pt-2">
        <Link href="/" onClick={onClose}>
          <NyxApexLogo />
        </Link>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className="rounded-lg p-1.5 text-[#a79f8f] transition-colors hover:bg-white/[.05] hover:text-[#f4efe6] md:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <p className="px-3 pb-3 text-[10px] font-bold uppercase tracking-[.2em] text-[#a79f8f]">Navigate</p>
      <nav className="flex-1 space-y-1 overflow-y-auto">
        {nav.map(([href, label, Icon]) => {
          const active = pathname === href || (href !== '/' && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                active
                  ? 'bg-[#c6a15b]/[0.13] text-[#f0d492] shadow-[inset_2px_0_0_0_#c6a15b]'
                  : 'text-[#a79f8f] hover:bg-white/[.05] hover:text-[#f4efe6]',
              )}
            >
              <Icon className="h-[18px] w-[18px]" />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="rounded-2xl border border-white/[.07] bg-[#121214] p-4">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#c6a15b]">System status</p>
          <span className="h-2 w-2 rounded-full bg-[#c6a15b] shadow-[0_0_12px_rgba(198,161,91,.8)]" />
        </div>
        <p className="mt-3 text-sm font-medium text-[#f4efe6]">Your workspace is live.</p>
        <p className="mt-1 text-xs leading-5 text-[#a79f8f]">A bold command center for high-touch client operations.</p>
        <Link href="/settings" onClick={onClose} className="mt-4 flex items-center gap-2 text-xs font-semibold text-[#f4efe6] transition-colors hover:text-[#e3c888]">
          <Settings className="h-3.5 w-3.5" /> Configure workspace
        </Link>
      </div>

      <div className="mt-4 border-t border-white/[.07] pt-4">
        {me?.user && (
          <div className="px-3 pb-3">
            <p className="truncate text-sm font-medium text-[#f4efe6]">{me.user.display_name || me.user.email}</p>
            <p className="truncate text-xs text-[#a79f8f]">{me.workspace?.name || me.user.email}</p>
          </div>
        )}
        <button
          type="button"
          onClick={signOut}
          disabled={signingOut}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#a79f8f] transition-all hover:bg-white/[.05] hover:text-[#f4efe6] disabled:opacity-60"
        >
          <LogOut className="h-[18px] w-[18px]" />
          {signingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </div>
    </aside>
  );
}
