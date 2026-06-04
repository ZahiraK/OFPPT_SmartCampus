import { useEffect, useState } from 'react';
import { refreshStoredEdtSchedules } from '@/lib/edtScheduleService';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { ScrollToTop } from '@/components/shared/ScrollToTop';
import { useEstablishmentThemeSync } from '@/hooks/useEstablishmentId';
import { useChefSundayEdtReminder } from '@/hooks/useChefSundayEdtReminder';
import type { Role } from '@/types';
import { useAuthStore } from '@/store/authStore';

interface AppShellProps {
  role: Role;
}

export function AppShell({ role }: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const user = useAuthStore((s) => s.user);
  useEstablishmentThemeSync();

  useChefSundayEdtReminder(role === 'chefpole');

  useEffect(() => {
    refreshStoredEdtSchedules();
  }, []);

  if (!user) return null;

  return (
    <div className="min-h-screen">
      <Sidebar
        role={role}
        displayName={user.displayName}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="flex flex-col min-h-screen min-w-0 lg:ml-[var(--sidebar-width)]">
        <Topbar
          displayName={user.displayName}
          photoURL={user.photoURL}
          onMenuClick={() => setSidebarOpen(true)}
        />
        <main className="flex-1 p-4 lg:p-6">
          <ScrollToTop />
          <Outlet />
        </main>
      </div>
    </div>
  );
}
