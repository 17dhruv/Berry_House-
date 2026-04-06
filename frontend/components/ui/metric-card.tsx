import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  className?: string;
}

export function MetricCard({ title, value, icon: Icon, trend, className }: MetricCardProps) {
  return (
    <div className={className}>
      <div className="glass-card p-6 h-full">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-white/50 uppercase tracking-wider">{title}</p>
            <p className="mt-3 text-4xl font-bold text-white tracking-tight">{value}</p>
            {trend && (
              <p className={`mt-2 text-sm flex items-center ${trend.isPositive ? 'text-emerald-400' : 'text-red-400'}`}>
                <span className="mr-1">{trend.isPositive ? '↑' : '↓'}</span>
                {Math.abs(trend.value)}% from yesterday
              </p>
            )}
          </div>
          <div className="p-3 rounded-xl bg-gradient-to-br from-white/10 to-white/5 border border-white/10">
            <Icon className="w-6 h-6 text-white/70" />
          </div>
        </div>
      </div>
    </div>
  );
}
