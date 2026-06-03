import { useState } from 'react';

export interface Notification {
  id: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: Date;
}

const MOCK_NOTIFICATIONS: Notification[] = [
  {
    id: '1',
    title: 'Nouvelle note',
    message: 'Une note a été publiée pour le module Développement Web',
    read: false,
    createdAt: new Date(),
  },
  {
    id: '2',
    title: 'Demande mise à jour',
    message: 'Votre demande administratif est en cours de traitement',
    read: false,
    createdAt: new Date(Date.now() - 3600000),
  },
  {
    id: '3',
    title: 'EDT publié',
    message: "L'emploi du temps de la semaine prochaine est disponible",
    read: true,
    createdAt: new Date(Date.now() - 86400000),
  },
];

export function useNotifications() {
  const [notifications, setNotifications] = useState(MOCK_NOTIFICATIONS);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const markRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  return { notifications, unreadCount, markAllRead, markRead };
}
