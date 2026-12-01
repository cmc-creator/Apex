'use client';
import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Play, Pause, Square, Clock } from 'lucide-react';

interface TimeTrackerProps {
  projectName: string;
  onSave?: (hours: number) => void;
}

export default function TimeTracker({ projectName, onSave }: TimeTrackerProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => setSeconds(s => s + 1), 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isRunning]);

  const formatTime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  const handleStop = () => {
    setIsRunning(false);
    if (seconds > 0 && onSave) {
      onSave(parseFloat((seconds / 3600).toFixed(2)));
    }
    setSeconds(0);
  };

  return (
    <Card className="border-[#c6a15b]/25 bg-[#121214] shadow-none">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#c6a15b]" />
            <div>
              <p className="text-xs font-medium text-[#c6a15b]">Time Tracker</p>
              <p className="text-xs text-[#a79f8f]">{projectName}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-2xl font-bold text-[#f4efe6]">{formatTime(seconds)}</span>
            <Button size="icon" variant="ghost" className="h-8 w-8 text-[#e3c888] hover:bg-white/[.06] hover:text-[#f0d492]" onClick={() => setIsRunning(!isRunning)}>
              {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </Button>
            <Button size="icon" variant="ghost" className="h-8 w-8 text-[#e3c888] hover:bg-white/[.06] hover:text-[#f0d492]" onClick={handleStop} disabled={seconds === 0}>
              <Square className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
