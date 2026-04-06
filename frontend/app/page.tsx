'use client';

import { useState } from 'react';
import { Header } from '@/components/layout/header';
import { Sidebar } from '@/components/layout/sidebar';
import { StatsGrid } from '@/components/dashboard/stats-grid';
import { ZoneMap } from '@/components/dashboard/zone-map';
import { WorkerStatusList } from '@/components/dashboard/worker-status-list';
import { PendingTasksList } from '@/components/dashboard/pending-tasks-list';
import { ThroughputChart } from '@/components/dashboard/throughput-chart';
import { OptimizationControls } from '@/components/dashboard/optimization-controls';
import { AIInsightsPanel } from '@/components/dashboard/ai-insights-panel';
import { InsightDetailsModal } from '@/components/dashboard/insight-details-modal';
import { Toast, showToast } from '@/components/ui/toast';
import { useAppStore } from '@/lib/store';

interface Insight {
  id: string;
  type: 'bottleneck' | 'batch' | 'worker' | 'efficiency';
  title: string;
  description: string;
  urgency: 'high' | 'medium' | 'low';
  action?: string;
  details?: any;
}

export default function DashboardPage() {
  const [insights, setInsights] = useState<Insight[]>([
    {
      id: '1',
      type: 'bottleneck',
      title: 'Zone A congestion imminent',
      description: '5 orders heading to Zone A in the next 15 minutes. Only 2 workers assigned.',
      urgency: 'high',
      action: 'View recommended actions',
      details: {
        prediction: 'Zone A will have 5 active picks within 15 minutes',
        currentLoad: '2 workers in Zone A',
        incomingOrders: 5,
        recommendation: 'Assign 1 more worker to Zone A or redistribute 2 orders',
        ordersAffected: ['ORD-2343', 'ORD-2344', 'ORD-2345', 'ORD-2346', 'ORD-2347'],
        alternativeActions: [
          'Redirect 2 orders to Zone C (has stock of similar items)',
          'Pull available worker John to assist in Zone A',
          'Wait 8 minutes for Sarah/Mike to complete current tasks'
        ],
        ifNoAction: 'Estimated delay: 12-15 minutes for 3 orders'
      }
    },
    {
      id: '2',
      type: 'batch',
      title: 'Batch picking opportunity',
      description: '3 orders in Zone A can be combined into 1 trip. Save 6 minutes.',
      urgency: 'medium',
      action: 'View batch details',
      details: {
        batchId: 'BATCH-001',
        orders: ['ORD-2341', 'ORD-2343', 'ORD-2345'],
        worker: 'Sarah',
        zone: 'A',
        totalItems: 11,
        tripCount: '1 trip instead of 3',
        timeSaved: '6 minutes (2 avoided trips)',
        distanceSaved: '140 meters',
        itemsByOrder: [
          { order: 'ORD-2341', items: ['Mouse (Aisle 1)', 'Hub (Aisle 3)'] },
          { order: 'ORD-2343', items: ['Keyboard (Aisle 5)'] },
          { order: 'ORD-2345', items: ['Stand (Aisle 7)', 'Webcam (Aisle 9)'] }
        ],
        optimizedRoute: 'Aisle 1 → 3 → 5 → 7 → 9 (single pass)',
        benefits: [
          '3 orders completed in 1 trip',
          'Reduced Zone A congestion by 2 fewer trips',
          'Worker time saved: 6 minutes',
          'Battery/equipment savings: 40%'
        ]
      }
    },
    {
      id: '3',
      type: 'worker',
      title: 'Worker available',
      description: 'John in Zone C is idle. 3 orders pending assignment.',
      urgency: 'low',
      action: 'Assign tasks',
      details: {
        worker: 'John',
        zone: 'C',
        efficiency: 85,
        status: 'available',
        pendingOrders: 3,
        suggestedAssignments: [
          { orderId: 'ORD-2351', items: 4, zone: 'C', estimatedTime: 10 },
          { orderId: 'ORD-2352', items: 3, zone: 'C', estimatedTime: 8 },
          { orderId: 'ORD-2353', items: 5, zone: 'C', estimatedTime: 12 }
        ]
      }
    },
  ]);

  const [selectedInsight, setSelectedInsight] = useState<Insight | null>(null);
  const updateWorker = useAppStore((state) => state.updateWorker);

  const handleViewDetails = (insightId: string) => {
    const insight = insights.find(i => i.id === insightId);
    if (insight) {
      setSelectedInsight(insight);
    }
  };

  const handleDismiss = (insightId: string) => {
    setInsights((prev) => prev.filter((i) => i.id !== insightId));
  };

  const handleCloseModal = () => {
    setSelectedInsight(null);
  };

  const handleAction = (insightId: string, action: string) => {
    const insight = insights.find(i => i.id === insightId);
    if (!insight) return;

    // Close modal first
    setSelectedInsight(null);

    switch (insight.type) {
      case 'bottleneck':
        if (action.includes('Redirect')) {
          showToast('success', 'Orders redirected to Zone C', 'ORD-2345 and ORD-2347 reassigned');

          // Update the insight to reflect the action
          setInsights((prev) => {
            const updated = prev.map((i) => {
              if (i.id === insightId && i.details) {
                return {
                  ...i,
                  details: {
                    ...i.details,
                    incomingOrders: i.details.incomingOrders - 2,
                    ordersAffected: i.details.ordersAffected.filter((o: string) => !['ORD-2345', 'ORD-2347'].includes(o))
                  }
                };
              }
              return i;
            });
            // Update urgency if resolved
            return updated.map((i) => {
              if (i.id === insightId && i.details?.incomingOrders <= 3) {
                return { ...i, urgency: 'medium' as const, title: 'Zone A load reduced' };
              }
              return i;
            });
          });
        } else if (action.includes('Pull available worker')) {
          showToast('success', 'John reassigned to Zone A', 'Now assisting with pending orders');

          // Update worker in store
          updateWorker({
            id: '3',
            currentZoneId: 'Zone A',
            status: 'busy',
          });

          // Update the bottleneck insight
          setInsights((prev) => {
            const updated = prev.map((i) => {
              if (i.id === insightId && i.details) {
                return {
                  ...i,
                  details: {
                    ...i.details,
                    currentLoad: '3 workers in Zone A (John reassigned)',
                    recommendation: 'Zone A now has adequate coverage'
                  }
                };
              }
              return i;
            });
            return updated;
          });

          // Remove worker availability insight since John is now busy
          setTimeout(() => {
            setInsights((prev) => prev.filter((i) => i.type !== 'worker'));
          }, 100);
        } else if (action.includes('Wait')) {
          showToast('info', 'Monitoring situation', 'Will re-evaluate when current tasks complete');
        }
        break;

      case 'batch':
        if (action === 'create_batch') {
          showToast('success', `Batch ${insight.details.batchId} created`, `3 orders assigned to Sarah. Saving ${insight.details.timeSaved}`);

          // Remove this insight since it's been handled
          setInsights((prev) => prev.filter((i) => i.id !== insightId));

          // Update worker to busy
          updateWorker({
            id: '1',
            status: 'busy',
          });
        }
        break;

      case 'worker':
        if (action === 'assign_all') {
          const count = insight.details.pendingOrders;
          showToast('success', `Assigned ${count} orders to John`, 'Orders sent to mobile device');

          // Update worker to busy
          updateWorker({
            id: '3',
            status: 'busy',
          });

          // Remove this insight
          setInsights((prev) => prev.filter((i) => i.id !== insightId));
        } else if (action.startsWith('assign_')) {
          const orderId = action.replace('assign_', '');
          const order = insight.details.suggestedAssignments.find((a: any) => a.orderId === orderId);

          // Mark worker as busy immediately when first order is assigned
          updateWorker({
            id: '3',
            status: 'busy',
          });

          showToast('success', `Assigned ${orderId} to John`, `${order.items} items • ${order.estimatedTime} min`);

          // Update the insight by removing the assigned order
          setInsights((prev) => {
            return prev.map((i) => {
              if (i.id === insightId && i.details) {
                const newCount = i.details.pendingOrders - 1;

                // If no more orders, remove this insight entirely
                if (newCount === 0) {
                  // Return null to filter out
                  return null;
                }

                // Otherwise update the insight with remaining orders
                return {
                  ...i,
                  details: {
                    ...i.details,
                    pendingOrders: newCount,
                    suggestedAssignments: i.details.suggestedAssignments.filter((a: any) => a.orderId !== orderId)
                  },
                  description: `John in Zone C is now working. ${newCount} order${newCount > 1 ? 's' : ''} remaining.`
                };
              }
              return i;
            }).filter((i): i is Insight => i !== null);
          });
        }
        break;
    }
  };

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

            {/* AI Insights - Always Visible */}
            <AIInsightsPanel
              insights={insights}
              onViewDetails={handleViewDetails}
              onDismiss={handleDismiss}
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <PendingTasksList />
              <ThroughputChart />
            </div>

            <div id="optimization-section">
              <OptimizationControls />
            </div>
          </div>
        </main>
      </div>

      {/* Toast Notifications */}
      <Toast />

      {/* Insight Details Modal */}
      {selectedInsight && (
        <InsightDetailsModal
          insight={selectedInsight}
          onClose={handleCloseModal}
          onAction={handleAction}
        />
      )}
    </div>
  );
}
