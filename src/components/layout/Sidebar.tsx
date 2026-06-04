import { useCallback } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { LogOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Avatar } from '@/components/ui/Avatar';
import { useAuth } from '@/hooks/useAuth';
import { useCollection } from '@/hooks/useFirestore';
import { useStagiaireGrades } from '@/hooks/useStagiaireGrades';
import { useEstablishmentNav } from '@/hooks/useEstablishmentNav';
import { useEstablishmentId } from '@/hooks/useEstablishmentId';
import {
  isGestionnaireDemande,
  isGradeReclamationForFormateur,
} from '@/lib/demandesService';
import { hasUnreadGrades } from '@/lib/stagiaireGrades';
import { getEstablishment } from '@/lib/establishments';
import { useEstablishmentStore } from '@/store/establishmentStore';
import { t } from '@/lib/i18n';
import { APP_VERSION, COLLECTIONS } from '@/lib/constants';
import type { Demande, Role } from '@/types';

interface SidebarProps {
  role: Role;
  displayName: string;
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ role, displayName, open, onClose }: SidebarProps) {
  const { user, logout } = useAuth();
  const establishmentId = useEstablishmentId();
  const isOfppt = establishmentId === 'ofppt';
  const config = getEstablishment(establishmentId);
  const items = useEstablishmentNav(role, establishmentId);
  const navigate = useNavigate();
  const { clearEstablishment } = useEstablishmentStore();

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
    clearEstablishment();
    toast.success('Déconnexion réussie');
    navigate('/', { replace: true });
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
        <div className="px-5 py-4 min-h-[90px] flex items-center gap-3 shrink-0 bg-primary-400">
          <img
            src={config.logo}
            alt={config.logoAlt}
            className={cn(
              'object-contain bg-white rounded-lg shrink-0',
              isOfppt ? 'h-11 w-auto max-w-[76px] px-1.5 py-1' : 'w-11 h-11 p-1'
            )}
          />
          <div className="flex-1 flex items-center justify-end gap-3 min-w-0">
            <div className="text-right min-w-0">
              <p className="text-white font-bold text-sm leading-tight truncate">{displayName}</p>
              <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-white/20 text-white text-xs">
                {t.roles[role]}
              </span>
            </div>
            <Avatar name={displayName} size={48} className="ring-2 ring-white/30 shrink-0" />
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
                      ? 'border-l-[3px] border-primary-400 bg-primary-50 text-primary-600 [&_svg]:text-primary-500'
                      : 'border-l-[3px] border-transparent text-neutral-800 hover:bg-primary-50/50 [&_svg]:text-neutral-400'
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
          <p className="text-[10px] text-neutral-400 leading-snug">
            {config.appName} · {t.nav.version} {APP_VERSION}
          </p>
        </footer>
      </aside>
    </>
  );
}
