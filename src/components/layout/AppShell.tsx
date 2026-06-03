import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { SeedButton } from '@/components/shared/SeedButton';
import type { Role } from '@/types';
import { useAuthStore } from '@/store/authStore';

interface AppShellProps {
  role: Role;
}

export function AppShell({ role }: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const user = useAuthStore((s) => s.user);

  if (!user) return null;

  return (
    <div className="flex min-h-screen">
      <Sidebar
        role={role}
        displayName={user.displayName}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="flex-1 flex flex-col min-w-0 lg:ml-0">
        <Topbar
          displayName={user.displayName}
          photoURL={user.photoURL}
          onMenuClick={() => setSidebarOpen(true)}
        />
        <main className="flex-1 p-4 lg:p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
      <SeedButton />
    </div>
  );
}
