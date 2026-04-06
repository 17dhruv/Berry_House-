'use client';

import { Header } from '@/components/layout/header';
import { Sidebar } from '@/components/layout/sidebar';
import { StatsGrid } from '@/components/dashboard/stats-grid';
import { ZoneMap } from '@/components/dashboard/zone-map';
import { WorkerStatusList } from '@/components/dashboard/worker-status-list';
import { PendingTasksList } from '@/components/dashboard/pending-tasks-list';
import { ThroughputChart } from '@/components/dashboard/throughput-chart';
import { OptimizationControls } from '@/components/dashboard/optimization-controls';
import { useDashboardData } from '@/hooks/use-dashboard-data';

export default function DashboardPage() {
  useDashboardData();

  return (
    <div className="flex min-h-screen bg-[#0f172a]">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Header />
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto p-6 space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-white mb-1">Dashboard</h1>
              <p className="text-white/40 text-sm">Real-time warehouse optimization</p>
            </div>

            <StatsGrid />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <ZoneMap />
              </div>
              <div>
                <WorkerStatusList />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <PendingTasksList />
              <ThroughputChart />
            </div>

            <OptimizationControls />
          </div>
        </main>
      </div>
    </div>
  );
}
