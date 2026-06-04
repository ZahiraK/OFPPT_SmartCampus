import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  filterNotificationsForRole,
  loadNotifications,
  saveNotifications,
  type AppNotification,
} from '@/lib/notificationStore';
import { useAuth } from '@/hooks/useAuth';
import type { Role } from '@/types';

export type Notification = AppNotification;

export function useNotifications(forRole?: Role) {
  const { user } = useAuth();
  const role = forRole ?? user?.role;

  const [allNotifications, setAllNotifications] = useState<Notification[]>(() =>
    loadNotifications()
  );

  const notifications = useMemo(
    () => filterNotificationsForRole(allNotifications, role),
    [allNotifications, role]
  );

  const refresh = useCallback(() => setAllNotifications(loadNotifications()), []);

  useEffect(() => {
    const onUpdate = () => refresh();
    window.addEventListener('cmc-notifications-updated', onUpdate);
    return () => window.removeEventListener('cmc-notifications-updated', onUpdate);
  }, [refresh]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = () => {
    const visibleIds = new Set(notifications.map((n) => n.id));
    const next = allNotifications.map((n) =>
      visibleIds.has(n.id) ? { ...n, read: true } : n
    );
    saveNotifications(next);
    setAllNotifications(next);
  };

  const markRead = (id: string) => {
    const next = allNotifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    saveNotifications(next);
    setAllNotifications(next);
  };

  return { notifications, unreadCount, markAllRead, markRead };
}
