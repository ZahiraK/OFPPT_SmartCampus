import type { Role } from '@/types';

export type NotificationType =
  | 'ABSENCE'
  | 'WARNING'
  | 'CONVOCATION'
  | 'JUSTIFICATION_PENDING'
  | 'JUSTIFICATION_APPROVED'
  | 'JUSTIFICATION_REJECTED'
  | 'ATTESTATION_PROCESSING'
  | 'ATTESTATION_APPROVED'
  | 'ATTESTATION_REJECTED';

export interface AppNotification {
  id: string;
  userId: string;
  targetRole?: Role;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  relatedSessionId?: string;
  relatedPresenceId?: string;
  relatedStudentId?: string;
  linkTo?: string;
  createdAt: Date;
}

export type JustificationStatus = 'pending' | 'approved' | 'rejected';

export interface Justification {
  id: string;
  stagiaireId: string;
  stagiaireName?: string;
  sessionId: string;
  presenceId: string;
  moduleName?: string;
  fileURL: string;
  note: string;
  status: JustificationStatus;
  createdAt: Date;
  reviewedBy?: string;
  reviewedAt?: Date;
  reviewNote?: string;
}
