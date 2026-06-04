import { doc, setDoc, Timestamp } from 'firebase/firestore';
import { db, isDemoMode } from '@/lib/firebase';
import { COLLECTIONS } from '@/lib/constants';
import { getDemoCollection } from '@/lib/demoData';
import { loadStoredDemandes, saveStoredDemandes, reviveDates } from '@/lib/demoStorage';
import { createNotification } from '@/services/notificationService';
import type { Demande, GradeReclamationMeta } from '@/types';
import type { NotificationType } from '@/types/notifications';

export interface CreateDemandeInput {
  stagiaireId: string;
  stagiaireName?: string;
  type: string;
  message: string;
  gradeReclamation?: GradeReclamationMeta;
  formateurId?: string;
  groupeId?: string;
  poleId?: string;
}

export interface UpdateDemandeInput {
  status?: Demande['status'];
  formateurReply?: string;
  adminReply?: string;
  gestionnaireReply?: string;
}

/** Demandes administratives traitées par le gestionnaire (ex. attestation) */
export function isAttestationDemande(d: Demande): boolean {
  return d.type === 'Attestation';
}

export function isGestionnaireDemande(d: Demande): boolean {
  return isAttestationDemande(d) && !d.gradeReclamation;
}

export function getAttestationDemandes(): Demande[] {
  return getAllDemandes()
    .filter(isGestionnaireDemande)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function countPendingAttestationDemandes(): number {
  return getAttestationDemandes().filter((d) => d.status === 'pending').length;
}

function getAllDemandes(): Demande[] {
  const base = getDemoCollection<Demande>(COLLECTIONS.demandes);
  if (!isDemoMode) return base;
  const stored = reviveDates<Demande>(loadStoredDemandes<Demande>(), ['createdAt']);
  const map = new Map(base.map((d) => [d.id, d]));
  for (const d of stored) map.set(d.id, d);
  return [...map.values()];
}

export function getDemandesForStagiaire(stagiaireId: string): Demande[] {
  return getAllDemandes()
    .filter((d) => d.stagiaireId === stagiaireId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function isGradeReclamationForFormateur(
  d: Demande,
  formateurId: string,
  poleId?: string
): boolean {
  if (d.type !== 'Réclamation' || !d.gradeReclamation) return false;
  if (d.formateurId) return d.formateurId === formateurId;
  return !!poleId && d.poleId === poleId;
}

export function getGradeReclamationsForFormateur(
  formateurId: string,
  poleId?: string
): Demande[] {
  return getAllDemandes()
    .filter((d) => isGradeReclamationForFormateur(d, formateurId, poleId))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function countPendingGradeReclamations(
  formateurId: string,
  poleId?: string
): number {
  return getGradeReclamationsForFormateur(formateurId, poleId).filter(
    (d) => d.status === 'pending'
  ).length;
}

export async function createDemande(input: CreateDemandeInput): Promise<Demande> {
  const id = `dem-${Date.now()}`;
  const demande: Demande = {
    id,
    stagiaireId: input.stagiaireId,
    stagiaireName: input.stagiaireName,
    type: input.type,
    message: input.message.trim(),
    status: 'pending',
    createdAt: new Date(),
    gradeReclamation: input.gradeReclamation,
    formateurId: input.formateurId,
    groupeId: input.groupeId,
    poleId: input.poleId,
  };

  if (isDemoMode) {
    const stored = loadStoredDemandes<Demande>();
    saveStoredDemandes([
      ...stored,
      {
        ...demande,
        createdAt: demande.createdAt.toISOString(),
      },
    ]);
    window.dispatchEvent(new Event('cmc-demandes-updated'));
    return demande;
  }

  await setDoc(doc(db, COLLECTIONS.demandes, id), {
    ...demande,
    createdAt: Timestamp.fromDate(demande.createdAt),
  });
  return demande;
}

async function notifyAttestationStatusChange(
  demande: Demande,
  previousStatus: Demande['status']
): Promise<void> {
  if (!isGestionnaireDemande(demande) || demande.status === previousStatus) return;

  const linkTo = '/stagiaire/demandes';
  const reply = demande.gestionnaireReply?.trim();

  let type: NotificationType;
  let title: string;
  let message: string;

  switch (demande.status) {
    case 'closed':
      type = 'ATTESTATION_APPROVED';
      title = 'Attestation acceptée';
      message = reply
        ? `Votre demande d'attestation a été acceptée. ${reply}`
        : "Votre demande d'attestation de scolarité a été acceptée.";
      break;
    case 'rejected':
      type = 'ATTESTATION_REJECTED';
      title = 'Attestation refusée';
      message = reply
        ? `Votre demande d'attestation a été refusée. ${reply}`
        : "Votre demande d'attestation a été refusée.";
      break;
    case 'processing':
      type = 'ATTESTATION_PROCESSING';
      title = 'Demande en cours';
      message =
        "Votre demande d'attestation est prise en charge par le gestionnaire.";
      break;
    default:
      return;
  }

  await createNotification({
    userId: demande.stagiaireId,
    type,
    title,
    message,
    linkTo,
    relatedStudentId: demande.stagiaireId,
  });
}

function persistDemandeUpdate(demande: Demande): void {
  const stored = loadStoredDemandes<Record<string, unknown>>();
  const serialized: Record<string, unknown> = {
    ...demande,
    createdAt:
      demande.createdAt instanceof Date
        ? demande.createdAt.toISOString()
        : demande.createdAt,
  };
  const idx = stored.findIndex((s) => s.id === demande.id);
  if (idx >= 0) stored[idx] = serialized;
  else stored.push(serialized);
  saveStoredDemandes(stored);
  window.dispatchEvent(new Event('cmc-demandes-updated'));
}

export async function updateDemande(
  id: string,
  patch: UpdateDemandeInput
): Promise<Demande | null> {
  const all = getAllDemandes();
  const existing = all.find((d) => d.id === id);
  if (!existing) return null;

  const previousStatus = existing.status;
  const updated: Demande = {
    ...existing,
    ...patch,
    formateurReply: patch.formateurReply?.trim() ?? existing.formateurReply,
    adminReply: patch.adminReply?.trim() ?? existing.adminReply,
    gestionnaireReply: patch.gestionnaireReply?.trim() ?? existing.gestionnaireReply,
  };

  if (isDemoMode) {
    persistDemandeUpdate(updated);
  } else {
    await setDoc(
      doc(db, COLLECTIONS.demandes, id),
      {
        ...updated,
        createdAt: Timestamp.fromDate(
          updated.createdAt instanceof Date ? updated.createdAt : new Date(updated.createdAt)
        ),
      },
      { merge: true }
    );
  }

  await notifyAttestationStatusChange(updated, previousStatus);
  return updated;
}
