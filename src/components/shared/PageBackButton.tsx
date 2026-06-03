import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { t } from '@/lib/i18n';

interface PageBackButtonProps {
  /** Route de secours si l'historique est vide */
  fallbackTo: string;
  label?: string;
  className?: string;
  /** Toujours aller à fallbackTo (ex. quitter une page sans dépendre de l'historique) */
  alwaysFallback?: boolean;
}

export function PageBackButton({
  fallbackTo,
  label,
  className,
  alwaysFallback = false,
}: PageBackButtonProps) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (alwaysFallback || window.history.length <= 2) {
      navigate(fallbackTo);
    } else {
      navigate(-1);
    }
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={handleBack}
      className={className ?? 'mb-4 -ml-2'}
    >
      <ArrowLeft size={18} className="mr-1.5 shrink-0" />
      {label ?? t.common.back}
    </Button>
  );
}
