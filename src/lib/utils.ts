import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatDateShort(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function generateId(): string {
  return Math.random().toString(36).slice(2, 11);
}

export function getInitials(name: string): string {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

export function calculateInvoiceTotals(items: { quantity: number; rate: number }[], taxRate: number, discountRate: number) {
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.rate, 0);
  const discountAmount = subtotal * (discountRate / 100);
  const taxableAmount = subtotal - discountAmount;
  const taxAmount = taxableAmount * (taxRate / 100);
  const total = taxableAmount + taxAmount;
  return { subtotal, discountAmount, taxAmount, total };
}

export function getDaysUntilDue(dueDate: string): number {
  const now = new Date();
  const due = new Date(dueDate);
  return Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function getDarkStatusColor(status: string): string {
  const colors: Record<string, string> = {
    lead: 'bg-sky-400/10 text-sky-300',
    proposal: 'bg-amber-400/10 text-amber-300',
    negotiating: 'bg-orange-400/10 text-orange-300',
    won: 'bg-emerald-400/10 text-emerald-300',
    lost: 'bg-rose-400/10 text-rose-300',
    active: 'bg-emerald-400/10 text-emerald-300',
    completed: 'bg-white/[.08] text-[#a79f8f]',
    on_hold: 'bg-amber-400/10 text-amber-300',
    draft: 'bg-white/[.08] text-[#a79f8f]',
    sent: 'bg-sky-400/10 text-sky-300',
    viewed: 'bg-[#c6a15b]/[0.13] text-[#f0d492]',
    paid: 'bg-emerald-400/10 text-emerald-300',
    overdue: 'bg-rose-400/10 text-rose-300',
    signed: 'bg-emerald-400/10 text-emerald-300',
    todo: 'bg-white/[.08] text-[#a79f8f]',
    in_progress: 'bg-sky-400/10 text-sky-300',
    done: 'bg-emerald-400/10 text-emerald-300',
  };
  return colors[status] || 'bg-white/[.08] text-[#a79f8f]';
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    lead: 'bg-blue-100 text-blue-800',
    proposal: 'bg-yellow-100 text-yellow-800',
    negotiating: 'bg-orange-100 text-orange-800',
    won: 'bg-green-100 text-green-800',
    lost: 'bg-red-100 text-red-800',
    active: 'bg-green-100 text-green-800',
    completed: 'bg-gray-100 text-gray-800',
    on_hold: 'bg-yellow-100 text-yellow-800',
    draft: 'bg-gray-100 text-gray-800',
    sent: 'bg-blue-100 text-blue-800',
    viewed: 'bg-purple-100 text-purple-800',
    paid: 'bg-green-100 text-green-800',
    overdue: 'bg-red-100 text-red-800',
    signed: 'bg-green-100 text-green-800',
    todo: 'bg-gray-100 text-gray-800',
    in_progress: 'bg-blue-100 text-blue-800',
    done: 'bg-green-100 text-green-800',
  };
  return colors[status] || 'bg-gray-100 text-gray-800';
}
