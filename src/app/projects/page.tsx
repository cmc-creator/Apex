'use client';
import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Project } from '@/lib/types';
import Header from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { formatCurrency, formatDate, getDarkStatusColor } from '@/lib/utils';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { FolderKanban, Plus } from 'lucide-react';

type FilterType = 'all' | 'active' | 'completed' | 'on_hold';
type ApiClient = { id: string; name: string; company: string; email: string; status: string; tags: string[] };

const blank = { name: '', clientId: '', description: '', status: 'active', startDate: new Date().toISOString().slice(0, 10), endDate: '', budget: '', hourlyRate: '', tags: '' };
const goldButton = 'bg-[#c6a15b] text-[#171204] shadow-[0_14px_34px_-14px_rgba(198,161,91,.65)] hover:bg-[#d8ba77] focus-visible:ring-[#c6a15b]';

export default function ProjectsPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [clients, setClients] = useState<ApiClient[]>([]);
  const [filter, setFilter] = useState<FilterType>('all');
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      const [projectsRes, clientsRes] = await Promise.all([fetch('/api/projects'), fetch('/api/clients')]);
      if (projectsRes.status === 401 || clientsRes.status === 401) { router.replace('/login'); return; }
      const [projectsJson, clientsJson] = await Promise.all([projectsRes.json(), clientsRes.json()]);
      setProjects(projectsJson.projects ?? []);
      setClients(clientsJson.clients ?? []);
      setLoading(false);
    }
    load();
  }, [router]);

  async function create(event: FormEvent) {
    event.preventDefault();
    setError('');
    const response = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, budget: form.budget === '' ? 0 : Number(form.budget), hourlyRate: form.hourlyRate === '' ? 0 : Number(form.hourlyRate), endDate: form.endDate || undefined, tags: form.tags.split(',').map(x => x.trim()).filter(Boolean) }),
    });
    const result = await response.json();
    if (!response.ok) { setError(result.error ?? 'Unable to create project.'); return; }
    setProjects(current => [result.project, ...current]);
    setForm(blank);
    setOpen(false);
  }

  const filtered = filter === 'all' ? projects : projects.filter(p => p.status === filter);
  const filters: FilterType[] = ['all', 'active', 'completed', 'on_hold'];
  const getClient = (clientId: string) => clients.find(c => c.id === clientId);

  const getProgress = (project: Project) => {
    const totalTasks = project.tasks.length;
    if (totalTasks === 0) return 0;
    const done = project.tasks.filter(t => t.status === 'done').length;
    return Math.round((done / totalTasks) * 100);
  };

  return (
    <div className="flex-1">
      <Header title="Projects" subtitle={`${projects.length} total projects`} action={{ label: 'New project', onClick: () => setOpen(true) }} />

      <main className="space-y-4 p-4 sm:p-6">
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
              {f.replace('_', ' ')} ({f === 'all' ? projects.length : projects.filter(p => p.status === f).length})
            </button>
          ))}
        </div>

        {loading ? <p className="text-[#a79f8f]">Loading workspace…</p> : <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map(project => {
            const client = getClient(project.clientId);
            const progress = getProgress(project);
            const hoursValue = project.hoursLogged * project.hourlyRate;

            return (
              <Link key={project.id} href={`/projects/${project.id}`}>
                <Card className="h-full cursor-pointer border-white/[.08] bg-[#121214] shadow-none transition-colors hover:border-[#c6a15b]/40">
                  <CardContent className="p-5">
                    <div className="mb-3 flex items-start justify-between">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-[#f4efe6]">{project.name}</p>
                        <p className="text-sm text-[#a79f8f]">{client?.company || client?.name || ''}</p>
                      </div>
                      <span className={cn('ml-2 shrink-0 rounded-full px-2 py-0.5 text-xs font-medium', getDarkStatusColor(project.status))}>
                        {project.status.replace('_', ' ')}
                      </span>
                    </div>

                    <p className="mb-4 line-clamp-2 text-xs text-[#8a8375]">{project.description}</p>

                    <div className="space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-[#8a8375]">Budget</span>
                        <span className="font-medium text-[#f4efe6]">{formatCurrency(project.budget)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-[#8a8375]">Earned</span>
                        <span className="font-medium text-[#e3c888]">{formatCurrency(hoursValue)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-[#8a8375]">Hours Logged</span>
                        <span className="font-medium text-[#f4efe6]">{project.hoursLogged}h</span>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="mb-1 flex justify-between text-xs text-[#8a8375]">
                        <span>Task Progress</span>
                        <span>{progress}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/[.08]">
                        <div className="h-full rounded-full bg-[#c6a15b] transition-all" style={{ width: `${progress}%` }} />
                      </div>
                    </div>

                    <div className="mt-3 flex justify-between text-xs text-[#8a8375]">
                      <span>{project.startDate ? formatDate(project.startDate) : ''}</span>
                      <span>{project.endDate ? formatDate(project.endDate) : 'No end date'}</span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1">
                      {project.tags.map(tag => (
                        <span key={tag} className="rounded bg-white/[.06] px-1.5 py-0.5 text-xs text-[#a79f8f]">{tag}</span>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}

          {filtered.length === 0 && (
            <div className="col-span-full rounded-3xl border border-dashed border-white/[.18] bg-[#121214] p-16 text-center">
              <FolderKanban className="mx-auto h-12 w-12 text-[#c6a15b]" />
              <h2 className="mt-5 font-serif text-2xl font-semibold text-[#f4efe6]">No projects found</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#a79f8f]">Create a project and NyxApex will save it securely in your private workspace.</p>
              <Button className={cn('mt-6', goldButton)} onClick={() => setOpen(true)}><Plus className="mr-2 h-4 w-4" />Create project</Button>
            </div>
          )}
        </div>}
      </main>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New project</DialogTitle>
            <DialogDescription>This record will persist in your NyxApex workspace.</DialogDescription>
          </DialogHeader>
          <form className="grid gap-3" onSubmit={create}>
            <Input required placeholder="Project name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            {clients.length ? (
              <Select required value={form.clientId} onChange={e => setForm({ ...form, clientId: e.target.value })}>
                <option value="" disabled>Choose a client</option>
                {clients.map(client => <option key={client.id} value={client.id}>{client.name}{client.company ? ` - ${client.company}` : ''}</option>)}
              </Select>
            ) : (
              <p className="text-sm text-[#a79f8f]">Create a client first, then attach projects to them. <Link href="/clients" className="text-[#c6a15b] hover:text-[#e3c888]">Go to Relationships</Link></p>
            )}
            <Textarea placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <Select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                {['active', 'on_hold', 'completed'].map(x => <option key={x} value={x}>{x.replace('_', ' ')}</option>)}
              </Select>
              <Input type="number" min="0" step="0.01" placeholder="Budget" value={form.budget} onChange={e => setForm({ ...form, budget: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input type="date" aria-label="Start date" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} />
              <Input type="date" aria-label="End date" value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input type="number" min="0" step="0.01" placeholder="Hourly rate" value={form.hourlyRate} onChange={e => setForm({ ...form, hourlyRate: e.target.value })} />
              <Input placeholder="Tags, separated by commas" value={form.tags} onChange={e => setForm({ ...form, tags: e.target.value })} />
            </div>
            {error && <p className="text-sm text-[#f0a196]">{error}</p>}
            <Button type="submit" disabled={!clients.length} className={goldButton}>Save project</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
