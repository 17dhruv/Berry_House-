import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAppStore } from '@/lib/store';
import { getStatusColor, formatDuration } from '@/lib/utils';
import { Clock, Package } from 'lucide-react';

export function PendingTasksList() {
  const tasks = useAppStore((state) => state.tasks);
  const orders = useAppStore((state) => state.orders);

  const pendingTasks = tasks.filter((t) => t.status === 'pending' || t.status === 'assigned');

  const getOrderExternalId = (orderId: string) => {
    return orders.find((o) => o.id === orderId)?.externalId || orderId;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Pending Tasks</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {pendingTasks.length === 0 ? (
            <p className="text-white/40 text-sm text-center py-8">No pending tasks</p>
          ) : (
            pendingTasks.slice(0, 5).map((task) => (
              <div
                key={task.id}
                className="glass p-4 rounded-xl hover:bg-white/5 transition-all duration-300 cursor-pointer group"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20">
                      <Package className="w-4 h-4 text-blue-400" />
                    </div>
                    <div>
                      <h4 className="font-medium text-white/90 group-hover:text-white transition-colors">
                        {getOrderExternalId(task.orderId)}
                      </h4>
                      <p className="text-sm text-white/40 capitalize">{task.taskType.replace('_', ' ')}</p>
                    </div>
                  </div>
                  <Badge className={getStatusColor(task.status)}>
                    {task.status}
                  </Badge>
                </div>
                <div className="flex items-center space-x-4 text-sm text-white/50">
                  <span className="flex items-center space-x-1">
                    <Package className="w-3 h-3" />
                    <span>{task.items.length} items</span>
                  </span>
                  {task.estimatedDurationSeconds && (
                    <span className="flex items-center space-x-1">
                      <Clock className="w-3 h-3" />
                      <span>{formatDuration(task.estimatedDurationSeconds)}</span>
                    </span>
                  )}
                  {task.workerId && (
                    <span className="text-blue-400">Assigned</span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
