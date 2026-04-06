import { MetricCard } from '@/components/ui/metric-card';
import { Package, ClipboardCheck, Users, TrendingUp } from 'lucide-react';
import { useAppStore } from '@/lib/store';

export function StatsGrid() {
  const stats = useAppStore((state) => state.stats);

  if (!stats) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="glass-card h-32 animate-pulse">
            <div className="h-4 bg-white/10 rounded w-1/3 mb-4"></div>
            <div className="h-8 bg-white/10 rounded w-1/2"></div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <MetricCard
        title="Orders to Pick"
        value={stats.ordersToPick}
        icon={Package}
        trend={{ value: 12, isPositive: false }}
      />
      <MetricCard
        title="Active Tasks"
        value={stats.activeTasks}
        icon={ClipboardCheck}
        trend={{ value: 8, isPositive: true }}
      />
      <MetricCard
        title="Workers Available"
        value={`${stats.workersAvailable}/${stats.workersTotal}`}
        icon={Users}
      />
      <MetricCard
        title="Throughput Today"
        value={stats.throughputToday.toString()}
        icon={TrendingUp}
        trend={{ value: 15, isPositive: true }}
      />
    </div>
  );
}
