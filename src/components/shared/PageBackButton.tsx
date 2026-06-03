import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { t } from '@/lib/i18n';

interface PageBackButtonProps {
  /** Route de secours si l'historique est vide */
  fallbackTo: string;
  label?: string;
  className?: string;
}

export function PageBackButton({ fallbackTo, label, className }: PageBackButtonProps) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (window.history.length > 2) {
      navigate(-1);
    } else {
      navigate(fallbackTo);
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
