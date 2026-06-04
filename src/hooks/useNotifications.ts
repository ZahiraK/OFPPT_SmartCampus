import { useCallback, useEffect, useState } from 'react';
import { resolveStagiaireId } from '@/lib/stagiaireId';
import { useAuthStore } from '@/store/authStore';
import {
  fetchNotificationsForUser,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/services/notificationService';
import type { AppNotification } from '@/types/notifications';

export type { AppNotification as Notification };

export function useNotifications() {
  const user = useAuthStore((s) => s.user);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const list = await fetchNotificationsForUser(
        user.uid,
        user.role,
        resolveStagiaireId(user)
      );
      setNotifications(list);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refresh();
    const onUpdated = () => void refresh();
    window.addEventListener('cmc-notifications-updated', onUpdated);
    const id = window.setInterval(() => void refresh(), 15000);
    return () => {
      clearInterval(id);
      window.removeEventListener('cmc-notifications-updated', onUpdated);
    };
  }, [refresh]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = async () => {
    if (!user) return;
    await markAllNotificationsRead(user.uid, user.role, resolveStagiaireId(user));
    await refresh();
  };

  const markRead = async (id: string) => {
    await markNotificationRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  return { notifications, unreadCount, markAllRead, markRead, loading, refresh };
}
