import { NextResponse } from 'next/server';
import { sql } from '@/lib/server/db';
import { userFromSession } from '@/lib/server/auth';

export async function GET() {
  try {
    const { user, workspaceId } = await userFromSession();
    const rows = await sql().query('SELECT id, name FROM nyx_workspaces WHERE id = $1', [workspaceId]);
    const workspace = (rows[0] as { id: string; name: string } | undefined) ?? null;
    return NextResponse.json({ user, workspace });
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}
