import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, LogOut, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';
import { NotifBell } from '@/components/shared/NotifBell';
import { Avatar } from '@/components/ui/Avatar';
import { useAuth } from '@/hooks/useAuth';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import logoIcon from '@/assets/logo-icon.png';

interface TopbarProps {
  displayName: string;
  photoURL?: string;
  onMenuClick: () => void;
}

export function Topbar({ displayName, photoURL, onMenuClick }: TopbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    toast.success('Déconnexion réussie');
    navigate('/login', { replace: true });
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
        <img src={logoIcon} alt="CMC" className="w-9 h-9 object-contain" />
        <span className="text-primary-400 font-bold text-lg">{t.appName}</span>
      </div>
      <div className="lg:hidden flex-1 flex items-center justify-center gap-2">
        <img src={logoIcon} alt="CMC" className="w-8 h-8 object-contain" />
        <span className="text-primary-400 font-bold text-base">{t.appName}</span>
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
            <ChevronDown size={16} className={cn('hidden sm:block text-neutral-400 transition-transform', menuOpen && 'rotate-180')} />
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
