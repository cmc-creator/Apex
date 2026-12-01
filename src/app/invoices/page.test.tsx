// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import InvoicesPage from './page';
import { mockData } from '@/lib/data';

vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/components/Header', () => ({
  default: ({ title, subtitle, action }: { title: string; subtitle: string; action?: { label: string; onClick: () => void } }) => (
    <header>
      <h1>{title}</h1>
      <p>{subtitle}</p>
      {action && <button onClick={action.onClick}>{action.label}</button>}
    </header>
  ),
}));
vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

const router = vi.hoisted(() => ({ replace: vi.fn() }));
const fetchMock = vi.fn(); global.fetch = fetchMock;
const clientRows = mockData.clients.map(c => ({ id: c.id, name: c.name, company: c.company, email: c.email, status: c.status, tags: c.tags }));
function payloadFor(url: string) {
  if (url === '/api/invoices') return { invoices: mockData.invoices };
  if (url === '/api/clients') return { clients: clientRows };
  if (url === '/api/projects') return { projects: mockData.projects };
  return {};
}

describe('Invoices page', () => {
  afterEach(() => {
    cleanup();
    fetchMock.mockReset();
  });

  it('renders invoices from the API and filters by status', async () => {
    fetchMock.mockImplementation(async (url: string) => ({ status: 200, json: async () => payloadFor(url) }));
    render(<InvoicesPage />);

    const included = mockData.invoices[0];
    const excluded = mockData.invoices.find(i => i.status !== included.status);

    expect(await screen.findByText(included.invoiceNumber)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${included.status} \\(`, 'i') }));

    expect(screen.getByText(included.invoiceNumber)).toBeTruthy();
    if (excluded) {
      expect(screen.queryByText(excluded.invoiceNumber)).toBeNull();
    }
  });

  it('shows overdue indicator for overdue invoices', async () => {
    const overdue = mockData.invoices.find(i => i.status === 'overdue');
    if (!overdue) return;
    fetchMock.mockImplementation(async (url: string) => ({ status: 200, json: async () => payloadFor(url) }));
    render(<InvoicesPage />);

    const overdueButtons = await screen.findAllByRole('button', { name: /^overdue \(/i });
    fireEvent.click(overdueButtons[0]);

    expect((await screen.findAllByText(overdue.invoiceNumber)).length).toBeGreaterThan(0);
    expect(screen.getByText(/days overdue/i)).toBeTruthy();
  });

  it('posts a new invoice to the API with line items', async () => {
    const created = { ...mockData.invoices[0], id: 'invoice-new', invoiceNumber: 'INV-005' };
    fetchMock.mockImplementation(async (url: string, init?: { method?: string }) => {
      if (init?.method === 'POST') return { ok: true, status: 201, json: async () => ({ invoice: created }) };
      return { status: 200, json: async () => payloadFor(url) };
    });
    render(<InvoicesPage />);
    expect(await screen.findByText(mockData.invoices[0].invoiceNumber)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /new invoice/i }));
    fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: mockData.clients[0].id } });
    fireEvent.change(screen.getByPlaceholderText('Description'), { target: { value: 'Consulting' } });
    fireEvent.change(screen.getByPlaceholderText('Rate'), { target: { value: '100' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save invoice' }));
    expect(await screen.findByText('INV-005')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith('/api/invoices', expect.objectContaining({ method: 'POST' }));
  });
});
