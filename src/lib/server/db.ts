import { neon } from '@neondatabase/serverless';

const schema = `
CREATE TABLE IF NOT EXISTS nyx_workspaces (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), name TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS nyx_users (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id UUID NOT NULL REFERENCES nyx_workspaces(id) ON DELETE CASCADE, email TEXT NOT NULL UNIQUE, display_name TEXT NOT NULL, password_hash TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS nyx_clients (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id UUID NOT NULL REFERENCES nyx_workspaces(id) ON DELETE CASCADE, name TEXT NOT NULL, company TEXT NOT NULL DEFAULT '', email TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', address TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'lead', tags TEXT[] NOT NULL DEFAULT '{}', notes TEXT NOT NULL DEFAULT '', archived_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS nyx_clients_workspace_idx ON nyx_clients(workspace_id, archived_at, created_at DESC);
CREATE TABLE IF NOT EXISTS nyx_projects (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id UUID NOT NULL REFERENCES nyx_workspaces(id) ON DELETE CASCADE, client_id UUID REFERENCES nyx_clients(id) ON DELETE SET NULL, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'active', start_date DATE NOT NULL DEFAULT CURRENT_DATE, end_date DATE, budget NUMERIC NOT NULL DEFAULT 0, hours_logged NUMERIC NOT NULL DEFAULT 0, hourly_rate NUMERIC NOT NULL DEFAULT 0, tasks JSONB NOT NULL DEFAULT '[]', milestones JSONB NOT NULL DEFAULT '[]', notes TEXT NOT NULL DEFAULT '', tags TEXT[] NOT NULL DEFAULT '{}', archived_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS nyx_projects_workspace_idx ON nyx_projects(workspace_id, archived_at, created_at DESC);
CREATE TABLE IF NOT EXISTS nyx_invoices (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id UUID NOT NULL REFERENCES nyx_workspaces(id) ON DELETE CASCADE, number INTEGER NOT NULL, client_id UUID REFERENCES nyx_clients(id) ON DELETE SET NULL, project_id UUID REFERENCES nyx_projects(id) ON DELETE SET NULL, status TEXT NOT NULL DEFAULT 'draft', issue_date DATE NOT NULL DEFAULT CURRENT_DATE, due_date DATE NOT NULL DEFAULT CURRENT_DATE, items JSONB NOT NULL DEFAULT '[]', subtotal NUMERIC NOT NULL DEFAULT 0, tax_rate NUMERIC NOT NULL DEFAULT 0, tax_amount NUMERIC NOT NULL DEFAULT 0, discount_rate NUMERIC NOT NULL DEFAULT 0, discount_amount NUMERIC NOT NULL DEFAULT 0, total NUMERIC NOT NULL DEFAULT 0, notes TEXT NOT NULL DEFAULT '', paid_date DATE, archived_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), UNIQUE (workspace_id, number));
CREATE INDEX IF NOT EXISTS nyx_invoices_workspace_idx ON nyx_invoices(workspace_id, archived_at, created_at DESC);`;
let ready: Promise<void> | undefined;
type Db = { query: (query: string, params?: unknown[]) => Promise<Record<string, unknown>[]> };
export function sql(): Db { const url = process.env.DATABASE_URL; if (!url) throw new Error('NyxApex database is not configured.'); return neon(url) as unknown as Db; }
export async function ensureSchema(): Promise<void> {
  if (!ready) {
    ready = (async () => {
      for (const statement of schema.split(';').map((part) => part.trim()).filter(Boolean)) {
        await sql().query(statement);
      }
    })();
    ready.catch(() => { ready = undefined; });
  }
  return ready;
}
