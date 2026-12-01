'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, DatabaseZap, Download, RotateCcw, ShieldCheck, User } from 'lucide-react';
import Header from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getAppData, resetAppData } from '@/lib/storage';

interface Profile { name: string; email: string; workspace: string | null }

export default function SettingsPage() {
  const [message, setMessage] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileState, setProfileState] = useState<'loading' | 'ready' | 'signed-out'>('loading');

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/me')
      .then(async (response) => {
        if (cancelled) return;
        if (!response.ok) { setProfileState('signed-out'); return; }
        const data = await response.json() as { user?: { display_name?: string; email?: string }; workspace?: { name?: string } | null };
        if (cancelled || !data.user) { if (!cancelled) setProfileState('signed-out'); return; }
        setProfile({ name: data.user.display_name ?? '', email: data.user.email ?? '', workspace: data.workspace?.name ?? null });
        setProfileState('ready');
      })
      .catch(() => { if (!cancelled) setProfileState('signed-out'); });
    return () => { cancelled = true; };
  }, []);

  function resetWorkspace(): void {
    const data = getAppData();
    const total = data.clients.length + data.projects.length + data.invoices.length + data.contracts.length + data.meetings.length + data.expenses.length;
    if (!window.confirm(`Clear ${total} local records from this browser? This cannot be undone.`)) return;
    resetAppData();
    setMessage('This browser workspace is now empty and ready for your data.');
  }

  return <div className="flex-1">
    <Header title="Workspace settings" subtitle="Prepare NyxApex for your own client operations." />
    <main className="max-w-4xl p-6 space-y-6">
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><User className="h-5 w-5 text-[#365d59]" /> Your profile</CardTitle><CardDescription>The account and workspace you are signed in with.</CardDescription></CardHeader>
        <CardContent>
          {profileState === 'loading' && <p className="text-sm text-[#68736f]">Loading your profile...</p>}
          {profileState === 'signed-out' && <p className="text-sm text-[#68736f]">You are not signed in. <Link href="/login" className="font-semibold text-[#365d59] underline">Sign in</Link> to see your profile.</p>}
          {profileState === 'ready' && profile && <dl className="grid gap-4 sm:grid-cols-3">
            <div><dt className="text-[10px] font-bold uppercase tracking-[.2em] text-[#68736f]">Name</dt><dd className="mt-1 text-sm font-medium text-[#182321]">{profile.name || 'Not set'}</dd></div>
            <div><dt className="text-[10px] font-bold uppercase tracking-[.2em] text-[#68736f]">Email</dt><dd className="mt-1 text-sm font-medium text-[#182321]">{profile.email}</dd></div>
            <div><dt className="text-[10px] font-bold uppercase tracking-[.2em] text-[#68736f]">Workspace</dt><dd className="mt-1 text-sm font-medium text-[#182321]">{profile.workspace || 'Not set'}</dd></div>
          </dl>}
        </CardContent>
      </Card>
      <Card className="border-[#dce7e4] bg-[#f2f7f5] shadow-none">
        <CardHeader><CardTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-[#365d59]" /> Data readiness</CardTitle><CardDescription>NyxApex currently stores records only in this browser. Nothing is shared or backed up until a hosted data layer is added.</CardDescription></CardHeader>
        <CardContent className="flex flex-wrap gap-3"><Button className="bg-[#365d59] hover:bg-[#294b47]"><Download className="mr-2 h-4 w-4" /> Import clients (coming next)</Button><Button variant="outline"><DatabaseZap className="mr-2 h-4 w-4" /> Connect data storage (coming next)</Button></CardContent>
      </Card>
      <Card className="border-[#eed6c5]">
        <CardHeader><CardTitle className="flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-[#a95435]" /> Clear this browser’s workspace</CardTitle><CardDescription>Use this once to remove the sample workspace or any local test records before importing your real data.</CardDescription></CardHeader>
        <CardContent className="space-y-3"><Button variant="destructive" onClick={resetWorkspace}><RotateCcw className="mr-2 h-4 w-4" /> Reset local workspace</Button>{message && <p className="text-sm font-medium text-[#365d59]">{message}</p>}</CardContent>
      </Card>
    </main>
  </div>;
}
