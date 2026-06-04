import { useCallback } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  LayoutDashboard,
  LogOut,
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
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Avatar } from '@/components/ui/Avatar';
import { useAuth } from '@/hooks/useAuth';
import { useCollection } from '@/hooks/useFirestore';
import { useStagiaireGrades } from '@/hooks/useStagiaireGrades';
import {
  isGestionnaireDemande,
  isGradeReclamationForFormateur,
} from '@/lib/demandesService';
import { hasUnreadGrades } from '@/lib/stagiaireGrades';
import { t } from '@/lib/i18n';
import { APP_VERSION, COLLECTIONS } from '@/lib/constants';
import type { Demande, Role } from '@/types';
import logoIcon from '@/assets/logo-icon.png';

const NAV_BY_ROLE: Record<Role, { to: string; label: string; icon: React.ElementType }[]> = {
  stagiaire: [
    { to: '/stagiaire/dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { to: '/stagiaire/edt', label: t.nav.edt, icon: Calendar },
    { to: '/stagiaire/presence', label: t.nav.presence, icon: ClipboardCheck },
    { to: '/stagiaire/notes', label: t.nav.notes, icon: GraduationCap },
    { to: '/stagiaire/cours', label: t.nav.cours, icon: BookOpen },
    { to: '/stagiaire/evenements', label: t.nav.evenementsCmc, icon: PartyPopper },
    { to: '/stagiaire/demandes', label: t.nav.demandes, icon: FileText },
    { to: '/stagiaire/terrain', label: t.nav.terrain, icon: MapPin },
    { to: '/stagiaire/lost-found', label: t.nav.lostFound, icon: Search },
  ],
  formateur: [
    { to: '/formateur/dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { to: '/formateur/presence', label: t.nav.presenceSession, icon: ClipboardCheck },
    { to: '/formateur/notes', label: t.nav.notes, icon: GraduationCap },
    {
      to: '/formateur/reclamations',
      label: t.nav.reclamationsNotes,
      icon: MessageSquareWarning,
    },
    { to: '/formateur/edt', label: t.nav.edt, icon: Calendar },
    { to: '/formateur/upload', label: t.nav.uploadCours, icon: Upload },
    { to: '/formateur/absences', label: t.nav.absences, icon: UserX },
  ],
  admin: [
    { to: '/admin/dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { to: '/admin/edt-builder', label: t.nav.edtBuilder, icon: Wrench },
    { to: '/admin/demandes', label: t.nav.demandes, icon: FileText },
    { to: '/admin/terrains', label: t.nav.terrains, icon: MapPin },
    { to: '/admin/absences', label: t.nav.absences, icon: UserX },
    { to: '/admin/evenements', label: t.nav.evenements, icon: PartyPopper },
    { to: '/admin/stagiaires', label: t.nav.stagiaires, icon: Users },
  ],
  chefpole: [
    { to: '/chefpole/dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { to: '/chefpole/edt', label: t.nav.edtGestion, icon: Calendar },
    { to: '/chefpole/affectations', label: t.nav.affectations, icon: UserCog },
  ],
  gestionnaire: [
    { to: '/gestionnaire/dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { to: '/gestionnaire/demandes', label: t.nav.demandesAttestation, icon: FileText },
  ],
};

interface SidebarProps {
  role: Role;
  displayName: string;
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ role, displayName, open, onClose }: SidebarProps) {
  const items = NAV_BY_ROLE[role];
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { data: publishedGrades } = useStagiaireGrades(role === 'stagiaire');
  const notesUnread = role === 'stagiaire' && hasUnreadGrades(publishedGrades);

  const reclamationFilter = useCallback(
    (d: Demande) =>
      !!user?.uid && isGradeReclamationForFormateur(d, user.uid, user.poleId),
    [user?.uid, user?.poleId]
  );
  const { data: formateurReclamations } = useCollection<Demande>(
    COLLECTIONS.demandes,
    [],
    role === 'formateur' && !!user,
    { postFilter: reclamationFilter }
  );
  const pendingReclamations =
    role === 'formateur'
      ? formateurReclamations.filter((d) => d.status === 'pending').length
      : 0;

  const attestationFilter = useCallback((d: Demande) => isGestionnaireDemande(d), []);
  const { data: gestionnaireDemandes } = useCollection<Demande>(
    COLLECTIONS.demandes,
    [],
    role === 'gestionnaire',
    { postFilter: attestationFilter }
  );
  const pendingAttestations =
    role === 'gestionnaire'
      ? gestionnaireDemandes.filter((d) => d.status === 'pending').length
      : 0;

  const handleLogout = async () => {
    onClose();
    await logout();
    toast.success('Déconnexion réussie');
    navigate('/login', { replace: true });
  };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 bg-neutral-900/40 z-40 lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={cn(
          'fixed top-0 left-0 z-50 h-screen w-[var(--sidebar-width)] bg-white shadow-sidebar flex flex-col transition-transform duration-300',
          'lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        <div className="bg-primary-400 px-5 py-4 min-h-[90px] flex items-center gap-3 shrink-0">
          <img src={logoIcon} alt="CMC" className="w-11 h-11 object-contain bg-white rounded-lg p-1 shrink-0" />
          <div className="flex-1 flex items-center justify-end gap-3">
            <div className="text-right">
              <p className="text-white font-bold text-sm leading-tight">{displayName}</p>
              <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-white/20 text-white text-xs">
                {t.roles[role]}
              </span>
            </div>
            <Avatar name={displayName} size={48} className="ring-2 ring-white/30" />
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto overflow-x-hidden py-2">
          {items.map((item, i) => (
            <div key={item.to}>
              <NavLink
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 h-12 px-5 text-sm font-medium transition-colors',
                    isActive
                      ? 'border-l-[3px] border-primary-400 bg-primary-50 text-primary-400 [&_svg]:text-primary-400'
                      : 'border-l-[3px] border-transparent text-neutral-800 hover:bg-neutral-50 [&_svg]:text-neutral-400'
                  )
                }
              >
                <item.icon size={18} />
                <span className="flex-1">{item.label}</span>
                {item.to === '/stagiaire/notes' && notesUnread && (
                  <span className="w-2 h-2 rounded-full bg-danger shrink-0" title="Notes mises à jour" />
                )}
                {item.to === '/formateur/reclamations' && pendingReclamations > 0 && (
                  <span
                    className="min-w-[1.25rem] h-5 px-1 rounded-full bg-warning text-white text-[10px] font-bold flex items-center justify-center shrink-0"
                    title="Réclamations en attente"
                  >
                    {pendingReclamations}
                  </span>
                )}
                {item.to === '/gestionnaire/demandes' && pendingAttestations > 0 && (
                  <span
                    className="min-w-[1.25rem] h-5 px-1 rounded-full bg-warning text-white text-[10px] font-bold flex items-center justify-center shrink-0"
                    title="Attestations en attente"
                  >
                    {pendingAttestations}
                  </span>
                )}
              </NavLink>
              {i < items.length - 1 && <div className="h-px bg-neutral-100 mx-5" />}
            </div>
          ))}
        </nav>

        <footer className="px-5 py-4 border-t border-neutral-100 space-y-3 shrink-0">
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-3 w-full h-11 px-4 rounded-lg text-sm font-medium text-danger hover:bg-red-50 transition-colors"
          >
            <LogOut size={18} />
            {t.common.logout}
          </button>
          <p className="text-[10px] text-neutral-400">
            {t.nav.version} {APP_VERSION} ·{' '}
            <a href="#" className="hover:text-primary-400">
              {t.nav.confidentiality}
            </a>
          </p>
        </footer>
      </aside>
    </>
  );
}
