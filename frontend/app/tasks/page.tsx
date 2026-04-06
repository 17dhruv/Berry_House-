'use client';

import { Header } from '@/components/layout/header';
import { Sidebar } from '@/components/layout/sidebar';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';
import { tasksApi } from '@/lib/api';
import { getStatusColor, formatDuration } from '@/lib/utils';
import { CheckCircle, Clock, User, Package } from 'lucide-react';

export default function TasksPage() {
  const { data: tasks, isLoading } = useQuery({
    queryKey: ['tasks'],
    queryFn: async () => {
      const response = await tasksApi.list();
      return response.data;
    },
  });

  const getTaskIcon = (taskType: string) => {
    switch (taskType) {
      case 'pick':
        return <CheckCircle className="w-5 h-5 text-blue-400" />;
      case 'replenish':
        return <Package className="w-5 h-5 text-emerald-400" />;
      default:
        return <Clock className="w-5 h-5 text-white/40" />;
    }
  };

  return (
    <div className="flex min-h-screen bg-[#0f172a]">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Header />
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-white mb-1">Tasks</h1>
                <p className="text-white/40 text-sm">Track and manage warehouse tasks</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {isLoading ? (
                [...Array(4)].map((_, i) => (
                  <div key={i} className="glass-card h-64 animate-pulse" />
                ))
              ) : (
                tasks?.map((task: any) => (
                  <Card key={task.id}>
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-6">
                        <div className="flex items-center space-x-4">
                          <div className="p-3 rounded-xl bg-gradient-to-br from-white/10 to-white/5 border border-white/10">
                            {getTaskIcon(task.taskType)}
                          </div>
                          <div>
                            <h3 className="text-lg font-semibold text-white/90">
                              {task.taskType.replace('_', ' ').toUpperCase()}
                            </h3>
                            <p className="text-sm text-white/40">Order: {task.orderId}</p>
                          </div>
                        </div>
                        <Badge className={getStatusColor(task.status)}>
                          {task.status}
                        </Badge>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <p className="text-sm font-medium text-white/60 mb-3">Items to Process</p>
                          <div className="space-y-2">
                            {task.items.map((item: any, idx: number) => (
                              <div key={idx} className="flex items-center justify-between text-sm bg-white/5 px-4 py-3 rounded-xl border border-white/10">
                                <span className="text-white/90 font-medium">{item.sku}</span>
                                <span className="text-white/50">Qty: {item.quantity}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-sm pt-4 border-t border-white/10">
                          {task.estimatedDurationSeconds && (
                            <div className="flex items-center text-white/50">
                              <Clock className="w-4 h-4 mr-2" />
                              Est: {formatDuration(task.estimatedDurationSeconds)}
                            </div>
                          )}
                          {task.workerId && (
                            <div className="flex items-center text-blue-400">
                              <User className="w-4 h-4 mr-2" />
                              Assigned to worker
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
