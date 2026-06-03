import { useState } from 'react';
import { Bell } from 'lucide-react';
import { useNotifications } from '@/hooks/useNotifications';
import { cn } from '@/lib/utils';

export function NotifBell() {
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="relative p-2 rounded-lg hover:bg-neutral-50 text-neutral-600"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-4 h-4 bg-danger text-white text-[10px] font-bold rounded-full flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-card-hover border border-neutral-100 z-50 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-100">
              <span className="font-semibold text-neutral-800 text-sm">Notifications</span>
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs text-primary-400 hover:text-primary-500"
              >
                Tout marquer lu
              </button>
            </div>
            <ul className="max-h-72 overflow-y-auto">
              {notifications.map((n) => (
                <li
                  key={n.id}
                  onClick={() => markRead(n.id)}
                  className={cn(
                    'px-4 py-3 border-b border-neutral-50 cursor-pointer hover:bg-neutral-50',
                    !n.read && 'bg-primary-50/30'
                  )}
                >
                  <p className="text-sm font-medium text-neutral-800">{n.title}</p>
                  <p className="text-xs text-neutral-500 mt-0.5">{n.message}</p>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
