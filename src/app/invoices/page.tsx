'use client';
import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Invoice, Project } from '@/lib/types';
import Header from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { calculateInvoiceTotals, formatCurrency, formatDate, getDarkStatusColor, getDaysUntilDue } from '@/lib/utils';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { AlertCircle, Plus, ReceiptText, Trash2 } from 'lucide-react';

type FilterType = 'all' | 'draft' | 'sent' | 'paid' | 'overdue' | 'viewed';
type ApiClient = { id: string; name: string; company: string; email: string; status: string; tags: string[] };
type ItemDraft = { description: string; quantity: string; rate: string };

const today = () => new Date().toISOString().slice(0, 10);
const blank = { clientId: '', projectId: '', status: 'draft', issueDate: today(), dueDate: today(), taxRate: '0', discountRate: '0', notes: '' };
const goldButton = 'bg-[#c6a15b] text-[#171204] shadow-[0_14px_34px_-14px_rgba(198,161,91,.65)] hover:bg-[#d8ba77] focus-visible:ring-[#c6a15b]';

export default function InvoicesPage() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<ApiClient[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [filter, setFilter] = useState<FilterType>('all');
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [items, setItems] = useState<ItemDraft[]>([{ description: '', quantity: '1', rate: '' }]);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      const [invoicesRes, clientsRes, projectsRes] = await Promise.all([fetch('/api/invoices'), fetch('/api/clients'), fetch('/api/projects')]);
      if (invoicesRes.status === 401 || clientsRes.status === 401 || projectsRes.status === 401) { router.replace('/login'); return; }
      const [invoicesJson, clientsJson, projectsJson] = await Promise.all([invoicesRes.json(), clientsRes.json(), projectsRes.json()]);
      setInvoices(invoicesJson.invoices ?? []);
      setClients(clientsJson.clients ?? []);
      setProjects(projectsJson.projects ?? []);
      setLoading(false);
    }
    load();
  }, [router]);

  async function create(event: FormEvent) {
    event.preventDefault();
    setError('');
    const response = await fetch('/api/invoices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        projectId: form.projectId || undefined,
        taxRate: Number(form.taxRate) || 0,
        discountRate: Number(form.discountRate) || 0,
        items: items.filter(item => item.description.trim()).map(item => ({ description: item.description.trim(), quantity: Number(item.quantity) || 0, rate: Number(item.rate) || 0 })),
      }),
    });
    const result = await response.json();
    if (!response.ok) { setError(result.error ?? 'Unable to create invoice.'); return; }
    setInvoices(current => [result.invoice, ...current]);
    setForm(blank);
    setItems([{ description: '', quantity: '1', rate: '' }]);
    setOpen(false);
  }

  const filters: FilterType[] = ['all', 'draft', 'sent', 'viewed', 'paid', 'overdue'];
  const filtered = filter === 'all' ? invoices : invoices.filter(i => i.status === filter);
  const getClient = (id: string) => clients.find(c => c.id === id);

  const totalPaid = invoices.filter(i => i.status === 'paid').reduce((s, i) => s + i.total, 0);
  const totalPending = invoices.filter(i => ['sent', 'viewed'].includes(i.status)).reduce((s, i) => s + i.total, 0);
  const totalOverdue = invoices.filter(i => i.status === 'overdue').reduce((s, i) => s + i.total, 0);

  const draftTotals = calculateInvoiceTotals(items.map(item => ({ quantity: Number(item.quantity) || 0, rate: Number(item.rate) || 0 })), Number(form.taxRate) || 0, Number(form.discountRate) || 0);
  const summaryCard = 'border-white/[.08] bg-[#121214] shadow-none';

  return (
    <div className="min-w-0 flex-1">
      <Header title="Invoices" subtitle={`${invoices.length} total invoices`} action={{ label: 'New invoice', onClick: () => setOpen(true) }} />

      <main className="min-w-0 space-y-4 p-4 sm:p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card className={summaryCard}>
            <CardContent className="p-4">
              <p className="text-xs text-[#8a8375]">Total Paid</p>
              <p className="mt-1 font-serif text-2xl font-semibold text-emerald-300">{formatCurrency(totalPaid)}</p>
            </CardContent>
          </Card>
          <Card className={summaryCard}>
            <CardContent className="p-4">
              <p className="text-xs text-[#8a8375]">Pending</p>
              <p className="mt-1 font-serif text-2xl font-semibold text-[#e3c888]">{formatCurrency(totalPending)}</p>
            </CardContent>
          </Card>
          <Card className={summaryCard}>
            <CardContent className="p-4">
              <p className="text-xs text-[#8a8375]">Overdue</p>
              <p className="mt-1 font-serif text-2xl font-semibold text-rose-300">{formatCurrency(totalOverdue)}</p>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-wrap gap-2">
          {filters.map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                'rounded-xl px-3 py-1.5 text-sm font-medium capitalize transition-colors',
                filter === f
                  ? 'bg-[#c6a15b]/[0.13] text-[#f0d492] shadow-[inset_0_0_0_1px_rgba(198,161,91,.35)]'
                  : 'border border-white/[.1] text-[#a79f8f] hover:bg-white/[.05] hover:text-[#f4efe6]'
              )}
            >
              {f} ({f === 'all' ? invoices.length : invoices.filter(i => i.status === f).length})
            </button>
          ))}
        </div>

        {loading ? <p className="text-[#a79f8f]">Loading workspace…</p> : <Card className={cn(summaryCard, 'min-w-0')}>
          <div className="max-w-full overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead className="border-b border-white/[.08] bg-white/[.03]">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8a8375]">Invoice</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8a8375]">Client</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8a8375]">Amount</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8a8375]">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8a8375]">Issue Date</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[#8a8375]">Due Date</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[.06]">
                {filtered.map(invoice => {
                  const client = getClient(invoice.clientId);
                  const daysUntilDue = getDaysUntilDue(invoice.dueDate);
                  return (
                    <tr key={invoice.id} className="transition-colors hover:bg-white/[.03]">
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#f4efe6]">{invoice.invoiceNumber}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm text-[#f4efe6]">{client?.name}</p>
                        <p className="text-xs text-[#8a8375]">{client?.company}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#f4efe6]">{formatCurrency(invoice.total)}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', getDarkStatusColor(invoice.status))}>
                          {invoice.status}
                        </span>
                        {invoice.status === 'overdue' && (
                          <div className="mt-0.5 flex items-center gap-1 text-rose-300">
                            <AlertCircle className="h-3 w-3" />
                            <span className="text-xs">{Math.abs(daysUntilDue)} days overdue</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-[#a79f8f]">{formatDate(invoice.issueDate)}</td>
                      <td className="px-4 py-3 text-sm text-[#a79f8f]">{formatDate(invoice.dueDate)}</td>
                      <td className="px-4 py-3">
                        <Link href={`/invoices/${invoice.id}`}>
                          <button className="text-sm font-medium text-[#c6a15b] hover:text-[#e3c888]">View</button>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="py-16 text-center">
                <ReceiptText className="mx-auto h-10 w-10 text-[#c6a15b]" />
                <p className="mt-4 font-serif text-xl font-semibold text-[#f4efe6]">No invoices found</p>
                <p className="mx-auto mt-1 max-w-sm text-sm text-[#a79f8f]">Create an invoice and NyxApex will save it securely in your private workspace.</p>
              </div>
            )}
          </div>
        </Card>}
      </main>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New invoice</DialogTitle>
            <DialogDescription>This record will persist in your NyxApex workspace. The invoice number is assigned on save.</DialogDescription>
          </DialogHeader>
          <form className="grid gap-3" onSubmit={create}>
            {clients.length ? (
              <Select required value={form.clientId} onChange={e => setForm({ ...form, clientId: e.target.value })}>
                <option value="" disabled>Choose a client</option>
                {clients.map(client => <option key={client.id} value={client.id}>{client.name}{client.company ? ` - ${client.company}` : ''}</option>)}
              </Select>
            ) : (
              <p className="text-sm text-[#a79f8f]">Create a client first, then invoice them. <Link href="/clients" className="text-[#c6a15b] hover:text-[#e3c888]">Go to Relationships</Link></p>
            )}
            <Select value={form.projectId} onChange={e => setForm({ ...form, projectId: e.target.value })}>
              <option value="">No project</option>
              {projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
            </Select>
            <div className="grid grid-cols-3 gap-3">
              <Select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                {['draft', 'sent', 'viewed', 'paid', 'overdue'].map(x => <option key={x}>{x}</option>)}
              </Select>
              <Input type="date" aria-label="Issue date" value={form.issueDate} onChange={e => setForm({ ...form, issueDate: e.target.value })} />
              <Input type="date" aria-label="Due date" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#a79f8f]">Line items</p>
              {items.map((item, index) => (
                <div key={index} className="grid grid-cols-[1fr_64px_88px_32px] gap-2">
                  <Input placeholder="Description" value={item.description} onChange={e => setItems(items.map((it, i) => i === index ? { ...it, description: e.target.value } : it))} />
                  <Input type="number" min="0" step="0.01" placeholder="Qty" aria-label="Quantity" value={item.quantity} onChange={e => setItems(items.map((it, i) => i === index ? { ...it, quantity: e.target.value } : it))} />
                  <Input type="number" min="0" step="0.01" placeholder="Rate" aria-label="Rate" value={item.rate} onChange={e => setItems(items.map((it, i) => i === index ? { ...it, rate: e.target.value } : it))} />
                  <button type="button" aria-label="Remove item" disabled={items.length === 1} onClick={() => setItems(items.filter((_, i) => i !== index))} className="grid place-items-center rounded-lg text-[#a79f8f] transition-colors hover:bg-white/[.05] hover:text-[#f0a196] disabled:opacity-30">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <button type="button" onClick={() => setItems([...items, { description: '', quantity: '1', rate: '' }])} className="flex items-center gap-1 text-sm font-medium text-[#c6a15b] hover:text-[#e3c888]">
                <Plus className="h-4 w-4" /> Add item
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input type="number" min="0" max="100" step="0.01" placeholder="Tax rate %" aria-label="Tax rate percent" value={form.taxRate} onChange={e => setForm({ ...form, taxRate: e.target.value })} />
              <Input type="number" min="0" max="100" step="0.01" placeholder="Discount rate %" aria-label="Discount rate percent" value={form.discountRate} onChange={e => setForm({ ...form, discountRate: e.target.value })} />
            </div>
            <div className="rounded-xl border border-white/[.08] bg-white/[.03] px-4 py-3 text-sm text-[#a79f8f]">
              <div className="flex justify-between"><span>Subtotal</span><span className="text-[#f4efe6]">{formatCurrency(draftTotals.subtotal)}</span></div>
              <div className="mt-1 flex justify-between"><span>Total</span><span className="font-semibold text-[#e3c888]">{formatCurrency(draftTotals.total)}</span></div>
            </div>
            <Textarea placeholder="Notes" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
            {error && <p className="text-sm text-[#f0a196]">{error}</p>}
            <Button type="submit" disabled={!clients.length} className={goldButton}>Save invoice</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
