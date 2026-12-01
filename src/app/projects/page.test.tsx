// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ProjectsPage from './page';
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
  if (url === '/api/projects') return { projects: mockData.projects };
  if (url === '/api/clients') return { clients: clientRows };
  return {};
}

afterEach(() => { cleanup(); fetchMock.mockReset(); });

describe('Projects page', () => {
  it('renders projects from the API and filters by status', async () => {
    fetchMock.mockImplementation(async (url: string) => ({ status: 200, json: async () => payloadFor(url) }));
    render(<ProjectsPage />);

    const included = mockData.projects[0];
    const excluded = mockData.projects.find(p => p.status !== included.status);
    const filterLabel = included.status.replace('_', ' ');

    expect(await screen.findByText(included.name)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${filterLabel} \\(`, 'i') }));

    expect(screen.getByText(included.name)).toBeTruthy();
    if (excluded) {
      expect(screen.queryByText(excluded.name)).toBeNull();
    }
  });

  it('posts a new project to the API with a real client', async () => {
    const created = { ...mockData.projects[0], id: 'project-new', name: 'New Project' };
    fetchMock.mockImplementation(async (url: string, init?: { method?: string }) => {
      if (init?.method === 'POST') return { ok: true, status: 201, json: async () => ({ project: created }) };
      return { status: 200, json: async () => payloadFor(url) };
    });
    render(<ProjectsPage />);
    expect(await screen.findByText(mockData.projects[0].name)).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: /new project/i })[0]);
    fireEvent.change(screen.getByPlaceholderText('Project name'), { target: { value: 'New Project' } });
    fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: mockData.clients[0].id } });
    fireEvent.click(screen.getByRole('button', { name: 'Save project' }));
    expect(await screen.findByText('New Project')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith('/api/projects', expect.objectContaining({ method: 'POST' }));
  });
});
