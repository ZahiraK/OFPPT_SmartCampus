import type { ElementType } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  FileCheck,
  FileClock,
  Scale,
  UserX,
  XCircle,
} from 'lucide-react';
import type { NotificationType } from '@/types/notifications';

export type NotificationVisual = {
  label: string;
  icon: ElementType;
  iconBg: string;
  iconColor: string;
  unreadBg: string;
  unreadBorder: string;
  readBg: string;
  badgeClass: string;
};

export const NOTIFICATION_VISUALS: Record<NotificationType, NotificationVisual> = {
  ABSENCE: {
    label: 'Absence',
    icon: UserX,
    iconBg: 'bg-red-100',
    iconColor: 'text-red-600',
    unreadBg: 'bg-red-50',
    unreadBorder: 'border-l-red-500',
    readBg: 'bg-white',
    badgeClass: 'bg-red-100 text-red-700',
  },
  WARNING: {
    label: 'Avertissement',
    icon: AlertTriangle,
    iconBg: 'bg-amber-100',
    iconColor: 'text-amber-600',
    unreadBg: 'bg-amber-50',
    unreadBorder: 'border-l-amber-500',
    readBg: 'bg-white',
    badgeClass: 'bg-amber-100 text-amber-800',
  },
  CONVOCATION: {
    label: 'Convocation',
    icon: Scale,
    iconBg: 'bg-violet-100',
    iconColor: 'text-violet-600',
    unreadBg: 'bg-violet-50',
    unreadBorder: 'border-l-violet-500',
    readBg: 'bg-white',
    badgeClass: 'bg-violet-100 text-violet-700',
  },
  JUSTIFICATION_PENDING: {
    label: 'Justificatif',
    icon: FileClock,
    iconBg: 'bg-sky-100',
    iconColor: 'text-sky-600',
    unreadBg: 'bg-sky-50',
    unreadBorder: 'border-l-sky-500',
    readBg: 'bg-white',
    badgeClass: 'bg-sky-100 text-sky-700',
  },
  JUSTIFICATION_APPROVED: {
    label: 'Validé',
    icon: CheckCircle2,
    iconBg: 'bg-green-100',
    iconColor: 'text-green-600',
    unreadBg: 'bg-green-50',
    unreadBorder: 'border-l-green-500',
    readBg: 'bg-white',
    badgeClass: 'bg-green-100 text-green-700',
  },
  JUSTIFICATION_REJECTED: {
    label: 'Refusé',
    icon: XCircle,
    iconBg: 'bg-rose-100',
    iconColor: 'text-rose-600',
    unreadBg: 'bg-rose-50',
    unreadBorder: 'border-l-rose-500',
    readBg: 'bg-white',
    badgeClass: 'bg-rose-100 text-rose-700',
  },
  ATTESTATION_PROCESSING: {
    label: 'Attestation',
    icon: FileClock,
    iconBg: 'bg-sky-100',
    iconColor: 'text-sky-600',
    unreadBg: 'bg-sky-50',
    unreadBorder: 'border-l-sky-500',
    readBg: 'bg-white',
    badgeClass: 'bg-sky-100 text-sky-700',
  },
  ATTESTATION_APPROVED: {
    label: 'Attestation',
    icon: FileCheck,
    iconBg: 'bg-green-100',
    iconColor: 'text-green-600',
    unreadBg: 'bg-green-50',
    unreadBorder: 'border-l-green-500',
    readBg: 'bg-white',
    badgeClass: 'bg-green-100 text-green-700',
  },
  ATTESTATION_REJECTED: {
    label: 'Attestation',
    icon: XCircle,
    iconBg: 'bg-rose-100',
    iconColor: 'text-rose-600',
    unreadBg: 'bg-rose-50',
    unreadBorder: 'border-l-rose-500',
    readBg: 'bg-white',
    badgeClass: 'bg-rose-100 text-rose-700',
  },
};

export function getNotificationVisual(type: NotificationType): NotificationVisual {
  return NOTIFICATION_VISUALS[type] ?? {
    label: 'Info',
    icon: Bell,
    iconBg: 'bg-primary-100',
    iconColor: 'text-primary-600',
    unreadBg: 'bg-primary-50',
    unreadBorder: 'border-l-primary-400',
    readBg: 'bg-white',
    badgeClass: 'bg-primary-100 text-primary-700',
  };
}

export function formatNotificationTime(date: Date): string {
  const now = Date.now();
  const diff = now - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "À l'instant";
  if (mins < 60) return `Il y a ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `Il y a ${days} j`;
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}
