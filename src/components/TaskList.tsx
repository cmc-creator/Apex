'use client';
import { Task, TaskStatus } from '@/lib/types';
import { getDarkStatusColor, formatDate } from '@/lib/utils';
import { Check, Clock, Circle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TaskListProps {
  tasks: Task[];
  onStatusChange?: (taskId: string, status: TaskStatus) => void;
}

const statusIcons: Record<TaskStatus, React.ElementType> = {
  todo: Circle,
  in_progress: Clock,
  done: Check,
};

export default function TaskList({ tasks, onStatusChange }: TaskListProps) {
  const nextStatus: Record<TaskStatus, TaskStatus> = {
    todo: 'in_progress',
    in_progress: 'done',
    done: 'todo',
  };

  return (
    <div className="space-y-2">
      {tasks.map(task => {
        const Icon = statusIcons[task.status];
        return (
          <div key={task.id} className={cn(
            'flex items-start gap-3 rounded-lg border border-white/[.08] p-3 transition-colors',
            task.status === 'done' ? 'bg-white/[.04]' : 'bg-white/[.02]'
          )}>
            <button
              onClick={() => onStatusChange?.(task.id, nextStatus[task.status])}
              className={cn(
                'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                task.status === 'done' ? 'border-emerald-400 bg-emerald-400 text-[#0b0b0c]' :
                task.status === 'in_progress' ? 'border-sky-400 text-sky-400' :
                'border-white/25 text-white/25'
              )}
            >
              <Icon className="h-3 w-3" />
            </button>
            <div className="min-w-0 flex-1">
              <p className={cn('text-sm font-medium text-[#f4efe6]', task.status === 'done' && 'text-[#8a8375] line-through')}>
                {task.title}
              </p>
              {task.description && (
                <p className="mt-0.5 text-xs text-[#a79f8f]">{task.description}</p>
              )}
              <div className="mt-1.5 flex items-center gap-3">
                <span className={cn('rounded-full px-1.5 py-0.5 text-xs font-medium', getDarkStatusColor(task.status))}>
                  {task.status.replace('_', ' ')}
                </span>
                <span className="text-xs text-[#8a8375]">{task.dueDate ? formatDate(task.dueDate) : ''}</span>
                {task.timeLogged > 0 && (
                  <span className="text-xs text-[#8a8375]">{task.timeLogged}h logged</span>
                )}
              </div>
            </div>
          </div>
        );
      })}
      {tasks.length === 0 && (
        <p className="py-8 text-center text-sm text-[#8a8375]">No tasks yet</p>
      )}
    </div>
  );
}
