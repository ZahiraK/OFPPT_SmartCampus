import { useMemo } from 'react';
import {
  LayoutDashboard,
  Calendar,
  ClipboardCheck,
  GraduationCap,
  BookOpen,
  FileText,
  MapPin,
  Search,
  Users,
  UserCog,
  Upload,
  UserX,
  Wrench,
  PartyPopper,
  MessageSquareWarning,
  Cpu,
} from 'lucide-react';
import { getEstablishment, type EstablishmentFeatures } from '@/lib/establishments';
import { t } from '@/lib/i18n';
import type { EstablishmentId, Role } from '@/types';
import type { ElementType } from 'react';

export type NavItem = {
  to: string;
  label: string;
  icon: ElementType;
  feature?: keyof EstablishmentFeatures;
  /** Afficher uniquement pour cet établissement */
  establishmentId?: EstablishmentId;
};

const ALL_NAV: Record<Role, NavItem[]> = {
  stagiaire: [
    { to: '/stagiaire/dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { to: '/stagiaire/edt', label: t.nav.edt, icon: Calendar },
    { to: '/stagiaire/presence', label: t.nav.presence, icon: ClipboardCheck },
    { to: '/stagiaire/notes', label: t.nav.notes, icon: GraduationCap },
    { to: '/stagiaire/cours', label: t.nav.cours, icon: BookOpen },
    { to: '/stagiaire/evenements', label: t.nav.evenements, icon: PartyPopper, feature: 'evenements' },
    { to: '/stagiaire/demandes', label: t.nav.demandes, icon: FileText },
    { to: '/stagiaire/fablab', label: t.nav.fablab, icon: Cpu, feature: 'fablab' },
    { to: '/stagiaire/terrain', label: t.nav.terrain, icon: MapPin, feature: 'terrains' },
    { to: '/stagiaire/lost-found', label: t.nav.lostFound, icon: Search, feature: 'lostFound' },
  ],
  formateur: [
    { to: '/formateur/dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { to: '/formateur/edt', label: t.nav.edt, icon: Calendar },
    { to: '/formateur/presence', label: t.nav.presenceSession, icon: ClipboardCheck },
    { to: '/formateur/notes', label: t.nav.notes, icon: GraduationCap },
    { to: '/formateur/reclamations', label: t.nav.reclamationsNotes, icon: MessageSquareWarning },
    { to: '/formateur/upload', label: t.nav.uploadCours, icon: Upload },
    { to: '/formateur/absences', label: t.nav.absences, icon: UserX },
  ],
  admin: [
    { to: '/admin/dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { to: '/admin/edt-builder', label: t.nav.edtBuilder, icon: Wrench },
    { to: '/admin/demandes', label: t.nav.demandes, icon: FileText },
    { to: '/admin/terrains', label: t.nav.terrains, icon: MapPin, feature: 'terrains' },
    { to: '/admin/absences', label: t.nav.absences, icon: UserX },
    { to: '/admin/evenements', label: t.nav.evenements, icon: PartyPopper, feature: 'evenements' },
    { to: '/admin/stagiaires', label: t.nav.stagiaires, icon: Users },
  ],
  chefpole: [
    { to: '/chefpole/dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { to: '/chefpole/edt', label: t.nav.edtGestion, icon: Calendar },
    { to: '/chefpole/affectations', label: t.nav.affectations, icon: UserCog },
  ],
  gestionnaire: [
    { to: '/gestionnaire/dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    {
      to: '/gestionnaire/edt',
      label: t.nav.edtGestion,
      icon: Calendar,
      establishmentId: 'ofppt',
    },
    {
      to: '/gestionnaire/affectations',
      label: t.nav.affectations,
      icon: UserCog,
      establishmentId: 'ofppt',
    },
    { to: '/gestionnaire/demandes', label: t.nav.demandesAttestation, icon: FileText },
    { to: '/gestionnaire/absences', label: 'Historique absences', icon: ClipboardCheck },
    { to: '/gestionnaire/justifications', label: 'Justificatifs absences', icon: UserX },
  ],
};

export function getNavForRole(role: Role, establishmentId: EstablishmentId): NavItem[] {
  const { features } = getEstablishment(establishmentId);
  return ALL_NAV[role].filter((item) => {
    if (item.establishmentId && item.establishmentId !== establishmentId) return false;
    return !item.feature || features[item.feature];
  });
}

export function useEstablishmentNav(role: Role, establishmentId: EstablishmentId) {
  return useMemo(() => getNavForRole(role, establishmentId), [role, establishmentId]);
}
