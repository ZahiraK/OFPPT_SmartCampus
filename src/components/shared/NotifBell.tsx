import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useNotifications } from '@/hooks/useNotifications';
import { cn } from '@/lib/utils';

export function NotifBell() {
  const navigate = useNavigate();
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);

  const handleNotifClick = (id: string, linkTo?: string) => {
    markRead(id);
    if (linkTo) {
      setOpen(false);
      navigate(linkTo);
    }
  };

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
              {notifications.length === 0 ? (
                <li className="px-4 py-6 text-center text-sm text-neutral-500">
                  Aucune notification
                </li>
              ) : (
                notifications.map((n) => (
                  <li
                    key={n.id}
                    onClick={() => handleNotifClick(n.id, n.linkTo)}
                    className={cn(
                      'px-4 py-3 border-b border-neutral-50 cursor-pointer hover:bg-neutral-50',
                      !n.read && 'bg-primary-50/30'
                    )}
                  >
                    <p className="text-sm font-medium text-neutral-800">{n.title}</p>
                    <p className="text-xs text-neutral-500 mt-0.5">{n.message}</p>
                    {n.linkTo && (
                      <p className="text-[10px] text-primary-500 mt-1 font-medium">
                        Ouvrir →
                      </p>
                    )}
                  </li>
                ))
              )}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
