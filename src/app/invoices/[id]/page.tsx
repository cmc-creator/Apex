'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Invoice } from '@/lib/types';
import { formatCurrency, formatDate, getDarkStatusColor, getStatusColor } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { ArrowLeft, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

type ApiClient = { id: string; name: string; company: string; email: string; phone: string; address: string; status: string; tags: string[] };
type Me = { user: { display_name: string; email: string }; workspace: { id: string; name: string } | null };

export default function InvoiceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [client, setClient] = useState<ApiClient | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    async function load() {
      const response = await fetch(`/api/invoices/${params.id}`);
      if (response.status === 401) { router.replace('/login'); return; }
      if (!response.ok) { setNotFound(true); return; }
      const result = await response.json();
      setInvoice(result.invoice);
      const [clientsRes, meRes] = await Promise.all([fetch('/api/clients'), fetch('/api/auth/me')]);
      if (clientsRes.ok) {
        const clientsJson = await clientsRes.json();
        setClient((clientsJson.clients ?? []).find((c: ApiClient) => c.id === result.invoice.clientId) ?? null);
      }
      if (meRes.ok) setMe(await meRes.json());
    }
    load();
  }, [params.id, router]);

  if (notFound) return (
    <div className="grid flex-1 place-items-center p-8">
      <div className="text-center">
        <h1 className="font-serif text-3xl font-semibold text-[#f4efe6]">Invoice not found</h1>
        <p className="mt-2 text-sm text-[#a79f8f]">This invoice does not exist in your workspace.</p>
        <Link href="/invoices" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-[#c6a15b] hover:text-[#e3c888]"><ArrowLeft className="h-4 w-4" /> Back to Invoices</Link>
      </div>
    </div>
  );

  if (!invoice) return (
    <div className="flex flex-1 items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#c6a15b] border-t-transparent" />
    </div>
  );

  return (
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[.08] bg-[#0b0b0c] px-4 py-4 sm:px-6 print:hidden">
        <button onClick={() => router.back()} className="flex items-center gap-2 text-sm text-[#a79f8f] transition-colors hover:text-[#f4efe6]">
          <ArrowLeft className="h-4 w-4" /> Back to Invoices
        </button>
        <div className="flex items-center gap-3">
          <span className={cn('rounded-full px-2.5 py-0.5 text-sm font-medium', getDarkStatusColor(invoice.status))}>
            {invoice.status}
          </span>
          <Button onClick={() => window.print()} className="bg-[#c6a15b] text-[#171204] shadow-[0_14px_34px_-14px_rgba(198,161,91,.65)] hover:bg-[#d8ba77] focus-visible:ring-[#c6a15b]">
            <Printer className="mr-2 h-4 w-4" /> Print / PDF
          </Button>
        </div>
      </div>

      <main className="p-4 sm:p-6">
        <div className="mx-auto max-w-3xl rounded-xl border border-[#e2e4df] bg-white p-6 shadow-sm sm:p-8">
          {/* Header */}
          <div className="mb-10 flex items-start justify-between">
            <div>
              <div className="mb-4 flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#c6a15b]">
                  <span className="font-serif text-xs font-bold text-[#171204]">N</span>
                </div>
                <span className="font-serif text-xl font-semibold text-gray-900">NyxApex</span>
              </div>
              <p className="font-semibold text-gray-900">{me?.user.display_name ?? ''}</p>
              <p className="text-sm text-gray-500">{me?.workspace?.name ?? ''}</p>
              <p className="text-sm text-gray-500">{me?.user.email ?? ''}</p>
            </div>
            <div className="text-right">
              <h1 className="mb-2 font-serif text-4xl font-semibold text-gray-900">INVOICE</h1>
              <p className="text-lg font-semibold text-gray-900">{invoice.invoiceNumber}</p>
            </div>
          </div>

          {/* Billing Info & Dates */}
          <div className="mb-8 grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8">
            <div className="min-w-0">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">Bill To</p>
              <p className="font-semibold text-gray-900">{client?.name ?? 'Client removed'}</p>
              <p className="text-sm text-gray-600">{client?.company ?? ''}</p>
              <p className="break-words text-sm text-gray-500">{client?.email ?? ''}</p>
              <p className="break-words text-sm text-gray-500">{client?.address ?? ''}</p>
            </div>
            <div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Issue Date</span>
                  <span className="text-sm font-medium text-gray-900">{formatDate(invoice.issueDate)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Due Date</span>
                  <span className="text-sm font-medium text-gray-900">{formatDate(invoice.dueDate)}</span>
                </div>
                {invoice.paidDate && (
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Paid Date</span>
                    <span className="text-sm font-medium text-green-600">{formatDate(invoice.paidDate)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Status</span>
                  <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', getStatusColor(invoice.status))}>
                    {invoice.status}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Line Items */}
          <table className="mb-6 w-full">
            <thead>
              <tr className="bg-[#f7f2e7]">
                <th className="px-4 py-3 text-left text-sm font-semibold text-[#6b5a33]">Description</th>
                <th className="px-4 py-3 text-right text-sm font-semibold text-[#6b5a33]">Qty</th>
                <th className="px-4 py-3 text-right text-sm font-semibold text-[#6b5a33]">Rate</th>
                <th className="px-4 py-3 text-right text-sm font-semibold text-[#6b5a33]">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {invoice.items.map(item => (
                <tr key={item.id}>
                  <td className="px-4 py-3 text-sm text-gray-700">{item.description}</td>
                  <td className="px-4 py-3 text-right text-sm text-gray-700">{item.quantity}</td>
                  <td className="px-4 py-3 text-right text-sm text-gray-700">{formatCurrency(item.rate)}</td>
                  <td className="px-4 py-3 text-right text-sm font-medium text-gray-900">{formatCurrency(item.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div className="mb-8 flex justify-end">
            <div className="w-64 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Subtotal</span>
                <span className="text-gray-900">{formatCurrency(invoice.subtotal)}</span>
              </div>
              {invoice.discountRate > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Discount ({invoice.discountRate}%)</span>
                  <span className="text-red-600">-{formatCurrency(invoice.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Tax ({invoice.taxRate}%)</span>
                <span className="text-gray-900">{formatCurrency(invoice.taxAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-gray-200 pt-2">
                <span className="font-bold text-gray-900">Total</span>
                <span className="text-xl font-bold text-[#9a7b3f]">{formatCurrency(invoice.total)}</span>
              </div>
            </div>
          </div>

          {/* Notes */}
          {invoice.notes && (
            <div className="border-t border-gray-200 pt-6">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500">Notes</p>
              <p className="text-sm text-gray-600">{invoice.notes}</p>
            </div>
          )}

          <div className="mt-8 border-t border-gray-100 pt-6 text-center">
            <p className="text-xs text-gray-400">Thank you for your business!</p>
          </div>
        </div>
      </main>
    </div>
  );
}
