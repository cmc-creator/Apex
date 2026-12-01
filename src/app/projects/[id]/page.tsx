'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Project, TaskStatus } from '@/lib/types';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import TaskList from '@/components/TaskList';
import TimeTracker from '@/components/TimeTracker';
import { formatCurrency, formatDate, getDarkStatusColor } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { ArrowLeft, CheckCircle, Circle } from 'lucide-react';
import Link from 'next/link';

type ApiClient = { id: string; name: string; company: string; email: string; status: string; tags: string[] };

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [client, setClient] = useState<ApiClient | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    async function load() {
      const response = await fetch(`/api/projects/${params.id}`);
      if (response.status === 401) { router.replace('/login'); return; }
      if (!response.ok) { setNotFound(true); return; }
      const result = await response.json();
      setProject(result.project);
      const clientsRes = await fetch('/api/clients');
      if (clientsRes.ok) {
        const clientsJson = await clientsRes.json();
        setClient((clientsJson.clients ?? []).find((c: ApiClient) => c.id === result.project.clientId) ?? null);
      }
    }
    load();
  }, [params.id, router]);

  async function patchProject(updates: Partial<Project>, previous: Project) {
    const response = await fetch(`/api/projects/${previous.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updates) });
    if (!response.ok) { setProject(previous); return; }
    const result = await response.json();
    setProject(result.project);
  }

  const handleTaskStatusChange = (taskId: string, status: TaskStatus) => {
    if (!project) return;
    const updatedTasks = project.tasks.map(t => t.id === taskId ? { ...t, status } : t);
    const previous = project;
    setProject({ ...project, tasks: updatedTasks });
    patchProject({ tasks: updatedTasks }, previous);
  };

  const handleTimeSave = (hours: number) => {
    if (!project) return;
    const previous = project;
    const hoursLogged = Math.round((project.hoursLogged + hours) * 100) / 100;
    setProject({ ...project, hoursLogged });
    patchProject({ hoursLogged }, previous);
  };

  if (notFound) return (
    <div className="grid flex-1 place-items-center p-8">
      <div className="text-center">
        <h1 className="font-serif text-3xl font-semibold text-[#f4efe6]">Project not found</h1>
        <p className="mt-2 text-sm text-[#a79f8f]">This project does not exist in your workspace.</p>
        <Link href="/projects" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-[#c6a15b] hover:text-[#e3c888]"><ArrowLeft className="h-4 w-4" /> Back to Projects</Link>
      </div>
    </div>
  );

  if (!project) return (
    <div className="flex flex-1 items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#c6a15b] border-t-transparent" />
    </div>
  );

  const totalTasks = project.tasks.length;
  const doneTasks = project.tasks.filter(t => t.status === 'done').length;
  const progress = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
  const completedMilestones = project.milestones.filter(m => m.completed).length;
  const statCard = 'border-white/[.08] bg-[#121214] shadow-none';

  return (
    <div className="flex-1">
      <div className="border-b border-white/[.08] bg-[#0b0b0c] px-4 py-4 sm:px-6">
        <button onClick={() => router.back()} className="mb-3 flex items-center gap-2 text-sm text-[#a79f8f] transition-colors hover:text-[#f4efe6]">
          <ArrowLeft className="h-4 w-4" /> Back to Projects
        </button>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-serif text-2xl font-semibold tracking-wide text-[#f4efe6]">{project.name}</h1>
              <span className={cn('rounded-full px-2.5 py-0.5 text-sm font-medium', getDarkStatusColor(project.status))}>
                {project.status.replace('_', ' ')}
              </span>
            </div>
            <p className="mt-0.5 text-[#a79f8f]">{client?.name}{client?.company ? ` · ${client.company}` : ''}</p>
            <p className="mt-1 text-xs text-[#8a8375]">{project.startDate ? formatDate(project.startDate) : ''}{project.endDate ? ` - ${formatDate(project.endDate)}` : ''}</p>
          </div>
          <div className="text-right">
            <p className="font-serif text-2xl font-semibold text-[#f4efe6]">{formatCurrency(project.budget)}</p>
            <p className="text-sm text-[#a79f8f]">{formatCurrency(project.hourlyRate)}/hr · {project.hoursLogged}h logged</p>
          </div>
        </div>
      </div>

      <main className="space-y-6 p-4 sm:p-6">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <Card className={statCard}>
            <CardContent className="p-4">
              <p className="text-xs text-[#8a8375]">Task Progress</p>
              <p className="mt-1 font-serif text-2xl font-semibold text-[#f4efe6]">{progress}%</p>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/[.08]">
                <div className="h-full rounded-full bg-[#c6a15b] transition-all" style={{ width: `${progress}%` }} />
              </div>
              <p className="mt-1 text-xs text-[#8a8375]">{doneTasks}/{totalTasks} tasks done</p>
            </CardContent>
          </Card>
          <Card className={statCard}>
            <CardContent className="p-4">
              <p className="text-xs text-[#8a8375]">Hours Logged</p>
              <p className="mt-1 font-serif text-2xl font-semibold text-[#f4efe6]">{project.hoursLogged}h</p>
              <p className="mt-2 text-xs text-[#8a8375]">{formatCurrency(project.hoursLogged * project.hourlyRate)} earned</p>
            </CardContent>
          </Card>
          <Card className={statCard}>
            <CardContent className="p-4">
              <p className="text-xs text-[#8a8375]">Milestones</p>
              <p className="mt-1 font-serif text-2xl font-semibold text-[#f4efe6]">{completedMilestones}/{project.milestones.length}</p>
              <p className="mt-2 text-xs text-[#8a8375]">completed</p>
            </CardContent>
          </Card>
          <Card className={statCard}>
            <CardContent className="p-4">
              <p className="text-xs text-[#8a8375]">Budget Remaining</p>
              <p className="mt-1 font-serif text-2xl font-semibold text-[#f4efe6]">
                {formatCurrency(project.budget - (project.hoursLogged * project.hourlyRate))}
              </p>
              <p className="mt-2 text-xs text-[#8a8375]">of {formatCurrency(project.budget)}</p>
            </CardContent>
          </Card>
        </div>

        <TimeTracker projectName={project.name} onSave={handleTimeSave} />

        <Tabs defaultValue="tasks">
          <TabsList className="bg-white/[.05] text-[#a79f8f]">
            <TabsTrigger value="tasks" className="data-[state=active]:bg-[#c6a15b]/[0.13] data-[state=active]:text-[#f0d492] focus-visible:ring-[#c6a15b]">Tasks ({totalTasks})</TabsTrigger>
            <TabsTrigger value="milestones" className="data-[state=active]:bg-[#c6a15b]/[0.13] data-[state=active]:text-[#f0d492] focus-visible:ring-[#c6a15b]">Milestones ({project.milestones.length})</TabsTrigger>
            <TabsTrigger value="notes" className="data-[state=active]:bg-[#c6a15b]/[0.13] data-[state=active]:text-[#f0d492] focus-visible:ring-[#c6a15b]">Notes</TabsTrigger>
          </TabsList>

          <TabsContent value="tasks">
            <Card className={statCard}>
              <CardContent className="p-4">
                <TaskList tasks={project.tasks} onStatusChange={handleTaskStatusChange} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="milestones">
            <Card className={statCard}>
              <CardContent className="p-4">
                <div className="space-y-3">
                  {project.milestones.map(milestone => (
                    <div key={milestone.id} className="flex items-center gap-3 rounded-lg border border-white/[.08] p-3">
                      {milestone.completed
                        ? <CheckCircle className="h-5 w-5 shrink-0 text-emerald-400" />
                        : <Circle className="h-5 w-5 shrink-0 text-white/20" />
                      }
                      <div className="flex-1">
                        <p className={cn('text-sm font-medium text-[#f4efe6]', milestone.completed && 'text-[#8a8375] line-through')}>
                          {milestone.title}
                        </p>
                        <p className="text-xs text-[#8a8375]">Due: {milestone.dueDate ? formatDate(milestone.dueDate) : 'No date'}</p>
                      </div>
                      {milestone.completed && (
                        <span className="rounded-full bg-emerald-400/10 px-2 py-0.5 text-xs text-emerald-300">Completed</span>
                      )}
                    </div>
                  ))}
                  {project.milestones.length === 0 && <p className="py-8 text-center text-sm text-[#8a8375]">No milestones yet</p>}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notes">
            <Card className={statCard}>
              <CardContent className="p-6">
                <p className="whitespace-pre-wrap text-[#e8e2d4]">{project.notes || 'No notes yet.'}</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
