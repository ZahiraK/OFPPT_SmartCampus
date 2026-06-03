import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, LogOut, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { NotifBell } from '@/components/shared/NotifBell';
import { Avatar } from '@/components/ui/Avatar';
import { useAuth } from '@/hooks/useAuth';
import { useEstablishmentId } from '@/hooks/useEstablishmentId';
import { getEstablishment } from '@/lib/establishments';
import { useEstablishmentStore } from '@/store/establishmentStore';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';

interface TopbarProps {
  displayName: string;
  photoURL?: string;
  onMenuClick: () => void;
}

export function Topbar({ displayName, photoURL, onMenuClick }: TopbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const { clearEstablishment } = useEstablishmentStore();
  const establishmentId = useEstablishmentId();
  const config = getEstablishment(establishmentId);
  const isOfppt = establishmentId === 'ofppt';

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    clearEstablishment();
    toast.success('Déconnexion réussie');
    navigate('/', { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 h-[60px] bg-white border-b border-neutral-100 shadow-sm flex items-center px-4 lg:px-6 shrink-0">
      <button
        type="button"
        onClick={onMenuClick}
        className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-neutral-50 text-neutral-600"
      >
        <Menu size={22} />
      </button>

      <div className="hidden lg:flex items-center gap-3 ml-2">
        <img
          src={config.logo}
          alt={config.logoAlt}
          className={cn(
            'object-contain',
            isOfppt ? 'h-9 w-auto max-w-[130px]' : 'w-9 h-9'
          )}
        />
        <span className="text-primary-400 font-bold text-lg">{config.appName}</span>
      </div>

      <div className="lg:hidden flex-1 flex items-center justify-center gap-2 min-w-0">
        <img
          src={config.logo}
          alt={config.logoAlt}
          className={cn(
            'object-contain shrink-0',
            isOfppt ? 'h-8 w-auto max-w-[100px]' : 'w-8 h-8'
          )}
        />
        <span className="text-primary-400 font-bold text-base truncate">{config.appName}</span>
      </div>

      <div className="flex items-center gap-2 ml-auto">
        <NotifBell />
        <div className="relative pl-2 border-l border-neutral-100">
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-neutral-50 transition-colors"
          >
            <Avatar name={displayName} src={photoURL} size={32} />
            <span className="hidden sm:block text-sm font-medium text-neutral-700 max-w-[120px] truncate text-left">
              {displayName}
            </span>
            <ChevronDown
              size={16}
              className={cn(
                'hidden sm:block text-neutral-400 transition-transform',
                menuOpen && 'rotate-180'
              )}
            />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-xl shadow-card-hover border border-neutral-100 z-50 py-1 overflow-hidden">
                <div className="px-4 py-3 border-b border-neutral-100">
                  <p className="text-sm font-semibold text-neutral-800 truncate">{displayName}</p>
                  {user && (
                    <p className="text-xs text-neutral-500 mt-0.5">{t.roles[user.role]}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2 w-full px-4 py-2.5 text-sm font-medium text-danger hover:bg-red-50 transition-colors"
                >
                  <LogOut size={16} />
                  {t.common.logout}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
