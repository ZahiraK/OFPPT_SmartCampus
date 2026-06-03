import { TrendingUp, TrendingDown } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/utils';

export interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  trend?: { value: string; up: boolean };
  iconBg?: string;
}

export function StatCard({ icon, label, value, trend, iconBg = 'bg-primary-100 text-primary-500' }: StatCardProps) {
  return (
    <Card>
      <div className="flex items-start gap-4">
        <div className={cn('w-12 h-12 rounded-full flex items-center justify-center shrink-0', iconBg)}>
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-neutral-500">{label}</p>
          <p className="text-2xl font-bold text-neutral-800 mt-0.5">{value}</p>
          {trend && (
            <p className={cn('text-xs mt-1 flex items-center gap-1', trend.up ? 'text-success' : 'text-danger')}>
              {trend.up ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
              {trend.value}
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}
