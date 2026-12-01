import { sql } from './db';
import { calculateInvoiceTotals } from '@/lib/utils';
import type { Invoice, InvoiceItem, Milestone, Project, Task } from '@/lib/types';

export const projectStatuses = new Set(['active', 'completed', 'on_hold']);
export const invoiceStatuses = new Set(['draft', 'sent', 'viewed', 'paid', 'overdue']);

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(value: unknown): value is string { return typeof value === 'string' && uuidPattern.test(value); }

export function cleanText(value: unknown, fallback = ''): string { return typeof value === 'string' ? value.trim() : fallback; }
export function cleanNumber(value: unknown, fallback = 0): number { const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN; return Number.isFinite(n) && n >= 0 ? n : fallback; }
export function cleanRate(value: unknown): number { const n = cleanNumber(value, 0); return Math.min(n, 100); }
export function cleanTags(value: unknown): string[] { return Array.isArray(value) ? value.filter((tag): tag is string => typeof tag === 'string').map((tag) => tag.trim()).filter(Boolean).slice(0, 20) : []; }
export function cleanDate(value: unknown): string | null { if (typeof value !== 'string') return null; const match = value.trim().match(/^\d{4}-\d{2}-\d{2}/); return match ? match[0] : null; }

function dateOut(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === 'string') return value.slice(0, 10);
  return '';
}
function numberOut(value: unknown): number { const n = typeof value === 'number' ? value : Number(value); return Number.isFinite(n) ? n : 0; }
function jsonArray<T>(value: unknown): T[] { if (Array.isArray(value)) return value as T[]; if (typeof value === 'string') { try { const parsed = JSON.parse(value); return Array.isArray(parsed) ? parsed as T[] : []; } catch { return []; } } return []; }

export function projectToApi(row: Record<string, unknown>): Project & { createdAt: string } {
  return {
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at ?? ''),
    id: String(row.id),
    clientId: row.client_id ? String(row.client_id) : '',
    name: String(row.name ?? ''),
    description: String(row.description ?? ''),
    status: (projectStatuses.has(String(row.status)) ? String(row.status) : 'active') as Project['status'],
    startDate: dateOut(row.start_date),
    endDate: row.end_date ? dateOut(row.end_date) : '',
    budget: numberOut(row.budget),
    hoursLogged: numberOut(row.hours_logged),
    hourlyRate: numberOut(row.hourly_rate),
    tasks: jsonArray<Task>(row.tasks),
    milestones: jsonArray<Milestone>(row.milestones),
    notes: String(row.notes ?? ''),
    tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
  };
}

export function invoiceToApi(row: Record<string, unknown>): Invoice & { createdAt: string } {
  const number = numberOut(row.number);
  const invoice: Invoice & { createdAt: string } = {
    id: String(row.id),
    invoiceNumber: `INV-${String(Math.trunc(number)).padStart(3, '0')}`,
    clientId: row.client_id ? String(row.client_id) : '',
    status: (invoiceStatuses.has(String(row.status)) ? String(row.status) : 'draft') as Invoice['status'],
    issueDate: dateOut(row.issue_date),
    dueDate: dateOut(row.due_date),
    items: jsonArray<InvoiceItem>(row.items),
    subtotal: numberOut(row.subtotal),
    taxRate: numberOut(row.tax_rate),
    taxAmount: numberOut(row.tax_amount),
    discountRate: numberOut(row.discount_rate),
    discountAmount: numberOut(row.discount_amount),
    total: numberOut(row.total),
    notes: String(row.notes ?? ''),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at ?? ''),
  };
  if (row.project_id) invoice.projectId = String(row.project_id);
  if (row.paid_date) invoice.paidDate = dateOut(row.paid_date);
  return invoice;
}

export function cleanTasks(value: unknown): Task[] {
  if (!Array.isArray(value)) return [];
  const statuses = new Set(['todo', 'in_progress', 'done']);
  return value.slice(0, 200).map((task, index) => {
    const t = (task ?? {}) as Record<string, unknown>;
    return {
      id: typeof t.id === 'string' && t.id ? t.id : `task-${index + 1}`,
      title: cleanText(t.title),
      description: cleanText(t.description),
      status: (statuses.has(String(t.status)) ? String(t.status) : 'todo') as Task['status'],
      dueDate: cleanDate(t.dueDate) ?? '',
      timeLogged: cleanNumber(t.timeLogged),
    };
  }).filter((task) => task.title);
}

export function cleanMilestones(value: unknown): Milestone[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 100).map((milestone, index) => {
    const m = (milestone ?? {}) as Record<string, unknown>;
    return {
      id: typeof m.id === 'string' && m.id ? m.id : `milestone-${index + 1}`,
      title: cleanText(m.title),
      dueDate: cleanDate(m.dueDate) ?? '',
      completed: m.completed === true,
    };
  }).filter((milestone) => milestone.title);
}

export function cleanItems(value: unknown): InvoiceItem[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 100).map((item, index) => {
    const i = (item ?? {}) as Record<string, unknown>;
    const quantity = cleanNumber(i.quantity);
    const rate = cleanNumber(i.rate);
    return {
      id: typeof i.id === 'string' && i.id ? i.id : `item-${index + 1}`,
      description: cleanText(i.description),
      quantity,
      rate,
      amount: Math.round(quantity * rate * 100) / 100,
    };
  }).filter((item) => item.description);
}

export function invoiceTotals(items: InvoiceItem[], taxRate: number, discountRate: number) {
  const totals = calculateInvoiceTotals(items, taxRate, discountRate);
  const round = (n: number) => Math.round(n * 100) / 100;
  return { subtotal: round(totals.subtotal), discountAmount: round(totals.discountAmount), taxAmount: round(totals.taxAmount), total: round(totals.total) };
}

export async function clientInWorkspace(workspaceId: string, clientId: unknown): Promise<string | null> {
  if (!isUuid(clientId)) return null;
  const rows = await sql().query('SELECT id FROM nyx_clients WHERE id = $1 AND workspace_id = $2 AND archived_at IS NULL', [clientId, workspaceId]);
  return rows[0] ? clientId : null;
}

export async function projectInWorkspace(workspaceId: string, projectId: unknown): Promise<string | null> {
  if (!isUuid(projectId)) return null;
  const rows = await sql().query('SELECT id FROM nyx_projects WHERE id = $1 AND workspace_id = $2 AND archived_at IS NULL', [projectId, workspaceId]);
  return rows[0] ? projectId : null;
}

export function isUnauthorized(error: unknown): boolean { return error instanceof Error && error.message === 'Unauthorized'; }
export function isUniqueViolation(error: unknown): boolean { return typeof error === 'object' && error !== null && (error as { code?: string }).code === '23505'; }
