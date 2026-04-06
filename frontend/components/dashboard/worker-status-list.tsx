import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAppStore } from '@/lib/store';
import { getStatusColor } from '@/lib/utils';
import { Wifi, Activity } from 'lucide-react';

export function WorkerStatusList() {
  const workers = useAppStore((state) => state.workers);
  const activeWorkers = workers.filter((w) => w.status !== 'offline');

  return (
    <Card>
      <CardHeader>
        <CardTitle>Active Workers</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {activeWorkers.length === 0 ? (
            <p className="text-white/40 text-sm text-center py-8">No active workers</p>
          ) : (
            activeWorkers.map((worker) => (
              <div
                key={worker.id}
                className="glass p-4 rounded-xl hover:bg-white/5 transition-all duration-300 group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500/20 to-violet-500/20 border border-white/10 flex items-center justify-center group-hover:scale-105 transition-transform">
                      <span className="text-blue-400 font-semibold">
                        {worker.name.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-white/90">{worker.name}</p>
                      <p className="text-sm text-white/40">
                        {worker.currentZoneId || 'No zone'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="flex items-center space-x-1 text-emerald-400">
                      <Wifi className="w-3 h-3" />
                      <Activity className="w-3 h-3 animate-pulse" />
                    </div>
                    <Badge className={getStatusColor(worker.status)}>
                      {worker.status}
                    </Badge>
                    <span className="text-sm text-white/60 bg-white/5 px-2 py-1 rounded-lg">
                      {Math.round(worker.efficiencyScore * 100)}%
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
