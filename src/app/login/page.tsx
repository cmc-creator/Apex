'use client';
import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const inputClass = 'h-11 border-white/10 bg-black/40 px-3.5 text-[#f4efe6] placeholder:text-[#6f6a5e] focus-visible:ring-[#c6a15b] focus-visible:ring-offset-[#121214]';
const labelClass = 'text-[10px] font-bold uppercase tracking-[.2em] text-[#a79f8f]';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-up');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(form);
    const response = await fetch(`/api/auth/${mode === 'sign-up' ? 'sign-up' : 'sign-in'}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const result = await response.json();
    setBusy(false);
    if (!response.ok) { setError(result.error ?? 'Unable to continue.'); return; }
    router.push('/clients');
    router.refresh();
  }

  return <main className="grid min-h-screen place-items-center p-6" style={{ backgroundColor: '#0a0a0b', backgroundImage: 'radial-gradient(60rem 30rem at 50% -10%, rgba(198,161,91,.14), transparent 60%), radial-gradient(40rem 24rem at 85% 110%, rgba(198,161,91,.07), transparent 60%)' }}>
    <section className="w-full max-w-md rounded-[1.75rem] border border-[#c6a15b]/25 bg-[#121214] p-10 shadow-[0_40px_80px_-40px_rgba(0,0,0,.9)]">
      <div className="text-center">
        <p className="font-serif text-4xl tracking-wide text-[#f4efe6]">Nyx<span className="text-[#c6a15b]">Apex</span></p>
        <p className="mt-2 text-[10px] font-bold uppercase tracking-[.3em] text-[#c6a15b]">Client operating system</p>
        <div className="mx-auto mt-6 h-px w-16 bg-[#c6a15b]/50" />
      </div>
      <p className="mt-8 font-serif text-[1.7rem] leading-snug text-[#f4efe6]">{mode === 'sign-up' ? 'Create your client operating\u00A0system.' : 'Welcome back.'}</p>
      <p className="mt-2 text-sm leading-6 text-[#a79f8f]">{mode === 'sign-up' ? 'Your workspace starts private and ready for real client relationships.' : 'Sign in to continue to your private workspace.'}</p>
      <form className="mt-8 grid gap-5" onSubmit={submit}>
        {mode === 'sign-up' && <>
          <div className="grid gap-2"><label className={labelClass} htmlFor="name">Your name</label><Input id="name" name="name" placeholder="Your name" required className={inputClass} /></div>
          <div className="grid gap-2"><label className={labelClass} htmlFor="workspaceName">Workspace name</label><Input id="workspaceName" name="workspaceName" placeholder="Workspace name" required className={inputClass} /></div>
        </>}
        <div className="grid gap-2"><label className={labelClass} htmlFor="email">Email</label><Input id="email" name="email" type="email" placeholder="Email" required className={inputClass} /></div>
        <div className="grid gap-2"><label className={labelClass} htmlFor="password">Password</label><Input id="password" name="password" type="password" minLength={12} placeholder="Password (12+ characters)" required className={inputClass} /></div>
        {error && <p className="text-sm text-[#f0a196]">{error}</p>}
        <Button type="submit" size="lg" disabled={busy} className="mt-1 bg-[#c6a15b] text-[#171204] shadow-[0_14px_34px_-14px_rgba(198,161,91,.65)] hover:bg-[#d8ba77] focus-visible:ring-[#c6a15b]">{busy ? 'Working…' : mode === 'sign-up' ? 'Create workspace' : 'Sign in'}</Button>
      </form>
      <button className="mt-6 text-sm text-[#c6a15b] transition-colors hover:text-[#e3c888]" onClick={() => setMode(mode === 'sign-up' ? 'sign-in' : 'sign-up')}>{mode === 'sign-up' ? 'Already have an account? Sign in' : 'New to NyxApex? Create your workspace'}</button>
      <div className="mt-10 border-t border-white/[.07] pt-5 text-center">
        <p className="text-xs leading-5 text-[#8a8375]">© {new Date().getFullYear()} Nyx Collective LLC. All rights reserved.</p>
        <p className="text-xs leading-5 text-[#8a8375]">NyxApex is a trademark of Nyx Collective LLC. <a href="https://nyxcollectivellc.com" className="text-[#c6a15b] hover:text-[#e3c888]">nyxcollectivellc.com</a></p>
      </div>
    </section>
  </main>;
}
