// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, vi, describe, it, expect } from 'vitest';
import Dashboard from './page';
import { mockData } from '@/lib/data';
vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/components/Header', () => ({ default: ({ title }: { title: string }) => <header><h1>{title}</h1></header> }));
vi.mock('next/link', () => ({ default: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
const router = vi.hoisted(() => ({ replace: vi.fn() }));
const fetchMock = vi.fn(); global.fetch = fetchMock;
const clientRows = mockData.clients.map(c => ({ id: c.id, name: c.name, company: c.company, email: c.email, status: c.status, tags: c.tags }));
function payloadFor(url: string) {
  if (url === '/api/clients') return { clients: clientRows };
  if (url === '/api/projects') return { projects: mockData.projects };
  if (url === '/api/invoices') return { invoices: mockData.invoices };
  return {};
}
afterEach(() => { cleanup(); fetchMock.mockReset(); });
describe('Dashboard page', () => {
  it('renders the command center for a populated workspace', async () => {
    fetchMock.mockImplementation(async (url: string) => ({ status: 200, json: async () => payloadFor(url) }));
    render(<Dashboard />);
    expect(await screen.findByText('Mission control')).toBeTruthy();
    expect(screen.getByText('Live business signal')).toBeTruthy();
    expect(screen.getByText('Operate with intention.')).toBeTruthy();
  });
  it('computes the stat cards from the real records', async () => {
    fetchMock.mockImplementation(async (url: string) => ({ status: 200, json: async () => payloadFor(url) }));
    render(<Dashboard />);
    expect(await screen.findByText('$47,600.00')).toBeTruthy();
    expect(screen.getByText('$23,760.00')).toBeTruthy();
    expect(screen.getByText('Revenue collected')).toBeTruthy();
    expect(screen.getByText('Outstanding')).toBeTruthy();
  });
});
