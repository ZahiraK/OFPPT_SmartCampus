import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, ChevronRight } from 'lucide-react';
import { useNotifications } from '@/hooks/useNotifications';
import { getNotificationVisual, formatNotificationTime } from '@/lib/notificationUi';
import { cn } from '@/lib/utils';
import { Spinner } from '@/components/ui/Spinner';
import type { AppNotification } from '@/types/notifications';

function NotificationItem({
  notification,
  onClick,
}: {
  notification: AppNotification;
  onClick: () => void;
}) {
  const visual = getNotificationVisual(notification.type);
  const Icon = visual.icon;
  const isUnread = !notification.read;

  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className={cn(
          'w-full text-left flex gap-3 px-3 py-3 border-l-4 transition-colors',
          isUnread ? visual.unreadBorder : 'border-l-transparent',
          isUnread ? visual.unreadBg : visual.readBg,
          'hover:brightness-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-inset'
        )}
      >
        <div
          className={cn(
            'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm',
            visual.iconBg,
            isUnread && 'ring-2 ring-white'
          )}
        >
          <Icon size={20} className={visual.iconColor} strokeWidth={2.25} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
            <span
              className={cn(
                'text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded',
                visual.badgeClass
              )}
            >
              {visual.label}
            </span>
            {isUnread && (
              <span className="text-[10px] font-semibold text-primary-600">Nouveau</span>
            )}
            <span className="text-[10px] text-neutral-400 ml-auto shrink-0">
              {formatNotificationTime(notification.createdAt)}
            </span>
          </div>
          <p
            className={cn(
              'text-sm leading-snug',
              isUnread ? 'font-bold text-neutral-900' : 'font-medium text-neutral-700'
            )}
          >
            {notification.title}
          </p>
          <p className="text-xs text-neutral-600 mt-1 line-clamp-2">{notification.message}</p>
          {notification.linkTo && (
            <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary-500 mt-1.5">
              Ouvrir
              <ChevronRight size={14} />
            </span>
          )}
        </div>

        {isUnread && (
          <span
            className="w-2.5 h-2.5 rounded-full bg-primary-500 shrink-0 mt-2 ring-2 ring-white shadow-sm"
            aria-hidden
          />
        )}
      </button>
    </li>
  );
}

export function NotifBell() {
  const navigate = useNavigate();
  const { notifications, unreadCount, markRead, markAllRead, loading } = useNotifications();
  const [open, setOpen] = useState(false);

  const handleNotifClick = (n: AppNotification) => {
    markRead(n.id);
    if (n.linkTo) {
      setOpen(false);
      navigate(n.linkTo);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={
          unreadCount > 0
            ? `Notifications, ${unreadCount} non lue${unreadCount > 1 ? 's' : ''}`
            : 'Notifications'
        }
        className={cn(
          'relative p-2 rounded-lg transition-colors',
          open ? 'bg-primary-50 text-primary-600' : 'hover:bg-neutral-50 text-neutral-600',
          unreadCount > 0 && !open && 'text-primary-600'
        )}
      >
        <Bell size={20} className={unreadCount > 0 ? 'fill-primary-100' : undefined} />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[1.125rem] h-[1.125rem] px-1 bg-danger text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white shadow-sm">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden />
          <div
            className="absolute right-0 top-full mt-2 w-[22rem] sm:w-96 bg-white rounded-2xl shadow-card-hover border border-neutral-200 z-50 overflow-hidden"
            role="dialog"
            aria-label="Panneau notifications"
          >
            <div className="flex items-center justify-between gap-3 px-4 py-3.5 bg-gradient-to-r from-primary-500 to-primary-400 text-white">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
                  <Bell size={18} />
                </div>
                <div>
                  <p className="font-bold text-sm leading-tight">Notifications</p>
                  {unreadCount > 0 ? (
                    <p className="text-xs text-white/85">
                      {unreadCount} non lue{unreadCount > 1 ? 's' : ''}
                    </p>
                  ) : (
                    <p className="text-xs text-white/75">Tout est à jour</p>
                  )}
                </div>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void markAllRead()}
                  className="shrink-0 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 transition-colors"
                >
                  Tout lire
                </button>
              )}
            </div>

            <ul className="max-h-[min(24rem,70vh)] overflow-y-auto divide-y divide-neutral-100">
              {loading ? (
                <li className="flex justify-center py-10">
                  <Spinner size={28} />
                </li>
              ) : notifications.length === 0 ? (
                <li className="px-6 py-10 text-center">
                  <div className="w-12 h-12 rounded-full bg-neutral-100 flex items-center justify-center mx-auto mb-3">
                    <Bell size={22} className="text-neutral-400" />
                  </div>
                  <p className="text-sm font-medium text-neutral-700">Aucune notification</p>
                  <p className="text-xs text-neutral-500 mt-1">
                    Les absences et alertes apparaîtront ici.
                  </p>
                </li>
              ) : (
                notifications.map((n) => (
                  <NotificationItem
                    key={n.id}
                    notification={n}
                    onClick={() => handleNotifClick(n)}
                  />
                ))
              )}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
