'use client';

import { Header } from '@/components/layout/header';
import { Sidebar } from '@/components/layout/sidebar';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import { workersApi } from '@/lib/api';
import { getStatusColor } from '@/lib/utils';
import { Plus, MapPin, Activity } from 'lucide-react';

export default function WorkersPage() {
  const { data: workers, isLoading } = useQuery({
    queryKey: ['workers'],
    queryFn: async () => {
      const response = await workersApi.list();
      return response.data;
    },
  });

  return (
    <div className="flex min-h-screen bg-[#0f172a]">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Header />
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-white mb-1">Workers</h1>
                <p className="text-white/40 text-sm">Manage your warehouse team</p>
              </div>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Add Worker
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {isLoading ? (
                [...Array(6)].map((_, i) => (
                  <div key={i} className="glass-card h-48 animate-pulse" />
                ))
              ) : (
                workers?.map((worker: any) => (
                  <Card key={worker.id}>
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-6">
                        <div className="flex items-center space-x-4">
                          <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-blue-500/20 to-violet-500/20 border border-white/10 flex items-center justify-center">
                            <span className="text-xl text-blue-400 font-semibold">
                              {worker.name.charAt(0)}
                            </span>
                          </div>
                          <div>
                            <h3 className="text-lg font-semibold text-white/90">{worker.name}</h3>
                            <div className="flex items-center text-sm text-white/40 mt-1">
                              <MapPin className="w-3 h-3 mr-1" />
                              {worker.currentZoneId || 'No zone'}
                            </div>
                          </div>
                        </div>
                        <Badge className={getStatusColor(worker.status)}>
                          {worker.status}
                        </Badge>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-white/50">Efficiency</span>
                          <div className="flex items-center space-x-2">
                            <Activity className="w-4 h-4 text-emerald-400" />
                            <span className="font-medium text-white/90">{Math.round(worker.efficiencyScore * 100)}%</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-sm text-white/50">Skills</span>
                          <div className="flex gap-1">
                            {worker.skills.map((skill: string) => (
                              <Badge key={skill} variant="info" className="text-xs">
                                {skill}
                              </Badge>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-sm text-white/50">Last Active</span>
                          <span className="text-sm text-white/70">
                            {new Date(worker.lastActiveAt).toLocaleTimeString()}
                          </span>
                        </div>
                      </div>

                      <div className="mt-6 pt-4 border-t border-white/10">
                        <Button variant="secondary" size="sm" className="w-full">
                          View Details
                        </Button>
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
