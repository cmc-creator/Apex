'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Plus, Upload, Users, FolderKanban, ReceiptText, Activity, Orbit, CheckCircle2 } from 'lucide-react';
import type { Invoice, Project } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import Header from '@/components/Header';

type ApiClient = { id: string; name: string; company: string; email: string; status: string; tags: string[] };
type ActivityItem = { key: string; date: string; title: string; detail: string };

const modules = [{ i: Users, n: '01', t: 'Relationships', d: 'Turn every inquiry into a high-context client relationship.' }, { i: FolderKanban, n: '02', t: 'Delivery', d: 'Run scoped work with momentum, visibility, and focus.' }, { i: ReceiptText, n: '03', t: 'Revenue', d: 'Keep the money conversation as polished as the work.' }];

export default function Dashboard() {
  const router = useRouter();
  const [clients, setClients] = useState<ApiClient[] | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  useEffect(() => {
    async function load() {
      const [clientsRes, projectsRes, invoicesRes] = await Promise.all([fetch('/api/clients'), fetch('/api/projects'), fetch('/api/invoices')]);
      if (clientsRes.status === 401 || projectsRes.status === 401 || invoicesRes.status === 401) { router.replace('/login'); return; }
      const [clientsJson, projectsJson, invoicesJson] = await Promise.all([clientsRes.json(), projectsRes.json(), invoicesRes.json()]);
      setClients(clientsJson.clients ?? []);
      setProjects(projectsJson.projects ?? []);
      setInvoices(invoicesJson.invoices ?? []);
    }
    load();
  }, [router]);

  if (!clients) return <div className="grid flex-1 place-items-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-[#c6a15b] border-t-transparent" /></div>;

  const empty = clients.length === 0 && projects.length === 0 && invoices.length === 0;
  const revenue = invoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + i.total, 0);
  const outstanding = invoices.filter(i => ['sent', 'viewed', 'overdue'].includes(i.status)).reduce((sum, i) => sum + i.total, 0);
  const activeProjects = projects.filter(p => p.status === 'active').length;
  const clientName = (id: string) => clients.find(c => c.id === id)?.name ?? 'Client';
  const activity: ActivityItem[] = [
    ...invoices.map(i => ({ key: `invoice-${i.id}`, date: (i as Invoice & { createdAt?: string }).createdAt ?? i.issueDate, title: `Invoice ${i.invoiceNumber} ${i.status}`, detail: `${clientName(i.clientId)} - ${formatCurrency(i.total)}` })),
    ...projects.map(p => ({ key: `project-${p.id}`, date: (p as Project & { createdAt?: string }).createdAt ?? p.startDate, title: p.name, detail: `Project - ${clientName(p.clientId)} - ${p.status.replace('_', ' ')}` })),
  ].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 5);

  const stats = [
    { label: 'Revenue collected', value: formatCurrency(revenue), note: 'From paid invoices' },
    { label: 'Active projects', value: String(activeProjects), note: `${projects.length} total projects` },
    { label: 'Clients', value: String(clients.length), note: 'Relationships in your library' },
    { label: 'Outstanding', value: formatCurrency(outstanding), note: 'Sent, viewed, and overdue' },
  ];

  return <div className="flex-1"><Header title={empty ? 'Welcome to NyxApex' : 'Mission control'} subtitle={empty ? 'The operating system for client businesses with taste.' : 'Your relationships, delivery, and revenue - at a glance.'} /><main className="mx-auto max-w-7xl space-y-6 p-4 sm:p-8">{empty ? <><section className="relative overflow-hidden rounded-[2rem] border border-white/[.1] bg-[#121214] px-6 py-12 shadow-[0_40px_90px_-40px_rgba(198,161,91,.35)] sm:px-10 sm:py-16"><div className="absolute inset-0 opacity-70 [background-image:linear-gradient(rgba(255,255,255,.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.035)_1px,transparent_1px)] [background-size:32px_32px]" /><div className="relative max-w-3xl"><div className="flex items-center gap-2 text-[#c6a15b]"><Orbit className="h-4 w-4" /><p className="eyebrow text-[#c6a15b]">The client operating system</p></div><h2 className="mt-7 font-serif text-5xl font-semibold leading-[1.02] tracking-wide text-[#f4efe6] sm:text-6xl">Build a business your clients can\u00A0feel.</h2><p className="mt-7 max-w-xl text-lg leading-8 text-[#a79f8f]">NyxApex gives modern service businesses one high-performance home for the work, the relationship, and the revenue behind it.</p><div className="mt-10 flex flex-wrap gap-3"><Link href="/clients"><Button size="lg" className="bg-[#c6a15b] text-[#171204] shadow-[0_14px_34px_-14px_rgba(198,161,91,.65)] hover:bg-[#d8ba77] focus-visible:ring-[#c6a15b]"><Plus className="mr-2 h-4 w-4" />Create your first client</Button></Link><Link href="/settings"><Button size="lg" variant="outline"><Upload className="mr-2 h-4 w-4" />Import your world</Button></Link></div></div><div className="absolute bottom-8 right-8 hidden w-72 rounded-2xl border border-white/[.1] bg-black/30 p-5 backdrop-blur lg:block"><div className="flex items-center justify-between"><p className="eyebrow">NyxApex index</p><Activity className="h-4 w-4 text-[#c6a15b]" /></div><p className="mt-8 text-4xl font-semibold tracking-[-.06em] text-[#f4efe6]">00.01</p><p className="mt-1 text-sm text-[#a79f8f]">Your workspace begins here.</p><div className="mt-5 flex gap-1">{[1, 2, 3, 4].map(x => <span key={x} className={`h-1.5 flex-1 rounded-full ${x === 1 ? 'bg-[#c6a15b]' : 'bg-white/10'}`} />)}</div></div></section><section className="grid gap-4 md:grid-cols-3">{modules.map(({ i: I, n, t, d }) => <div key={t} className="group rounded-2xl border border-white/[.09] bg-[#121214] p-6 transition hover:-translate-y-1 hover:border-[#c6a15b]/50"><div className="flex items-center justify-between"><div className="grid h-11 w-11 place-items-center rounded-xl bg-white/[.06] text-[#c6a15b]"><I className="h-5 w-5" /></div><span className="font-mono text-xs text-[#8a8375]">{n}</span></div><h3 className="mt-10 font-serif text-2xl font-semibold tracking-wide text-[#f4efe6]">{t}</h3><p className="mt-3 text-sm leading-6 text-[#a79f8f]">{d}</p><ArrowRight className="mt-8 h-4 w-4 text-[#c6a15b] transition group-hover:translate-x-1" /></div>)}</section></> : <><section className="glass rounded-3xl p-6 sm:p-8"><p className="eyebrow text-[#c6a15b]">Live business signal</p><h2 className="mt-3 font-serif text-4xl font-semibold tracking-wide text-[#f4efe6]">Operate with\u00A0intention.</h2><p className="mt-2 text-[#a79f8f]">Your workspace is populated. Use the navigation to manage the details.</p></section><section className="grid grid-cols-2 gap-4 xl:grid-cols-4">{stats.map(stat => <div key={stat.label} className="rounded-2xl border border-white/[.09] bg-[#121214] p-5"><p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#a79f8f]">{stat.label}</p><p className="mt-3 font-serif text-3xl font-semibold text-[#f4efe6] sm:text-4xl">{stat.value}</p><p className="mt-1 text-xs text-[#8a8375]">{stat.note}</p></div>)}</section>{activity.length > 0 && <section className="rounded-3xl border border-white/[.09] bg-[#121214] p-6 sm:p-8"><p className="eyebrow text-[#c6a15b]">Recent activity</p><div className="mt-5 divide-y divide-white/[.06]">{activity.map(item => <div key={item.key} className="flex flex-wrap items-baseline justify-between gap-2 py-3"><div className="min-w-0"><p className="truncate text-sm font-medium text-[#f4efe6]">{item.title}</p><p className="mt-0.5 text-xs text-[#8a8375]">{item.detail}</p></div><p className="text-xs text-[#8a8375]">{item.date ? new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''}</p></div>)}</div></section>}</>}<section className="grid gap-4 md:grid-cols-3">{['Invite the relationship', 'Design the experience', 'Move the business forward'].map((t, i) => <div key={t} className="flex items-start gap-3 rounded-2xl border border-white/[.07] bg-white/[.025] p-5"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#c6a15b]" /><div><p className="text-sm font-semibold text-[#f4efe6]">{t}</p><p className="mt-1 text-xs leading-5 text-[#8a8375]">{i === 0 ? 'Start with a client record and a clear point of view.' : i === 1 ? 'Bring your projects, contracts, and billing into focus.' : 'Create the rhythm your clients will remember.'}</p></div></div>)}</section></main></div>;
}
