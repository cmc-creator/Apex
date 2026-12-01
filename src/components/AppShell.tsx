'use client';
import { usePathname } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import AIAssistant from '@/components/AIAssistant';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === '/login' || pathname === '/signup') {
    return <>{children}</>;
  }
  return (
    <>
      <div className="flex min-h-screen bg-transparent">
        <Sidebar />
        <div className="flex-1 ml-72 flex flex-col min-h-screen">
          {children}
        </div>
      </div>
      <AIAssistant />
    </>
  );
}
