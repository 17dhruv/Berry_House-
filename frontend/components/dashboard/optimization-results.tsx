import { Card, CardContent } from '@/components/ui/card';
import { CheckCircle, Zap, Users, MapPin, Clock, TrendingUp } from 'lucide-react';

interface Task {
  taskId: string;
  orderId: string;
  workerId: string;
  workerName: string;
  zone: string;
  items: number;
  priority: string;
  estimatedTime: number;
  reason: string;
}

interface Decision {
  type: string;
  title?: string;
  description: string;
  impact: string;
  details?: {
    before?: string;
    after?: string;
    reason?: string;
    savings?: string;
    benefits?: string[];
    routes?: {
      worker: string;
      stops: number;
      beforeRoute: string;
      afterRoute: string;
      distanceBefore: string;
      distanceAfter: string;
      timeSaved: string;
      items: {
        aisle: string;
        item: string;
        qty: number;
      }[];
    }[];
    // Bottleneck prediction
    prediction?: string;
    currentLoad?: string;
    incomingOrders?: number;
    recommendation?: string;
    ordersAffected?: string[];
    alternativeActions?: string[];
    ifNoAction?: string;
    // Batch picking
    batch?: {
      batchId: string;
      orders: string[];
      worker: string;
      zone: string;
      totalItems: number;
      tripCount: string;
      timeSaved: string;
      distanceSaved: string;
    };
    itemsByOrder?: {
      order: string;
      items: string[];
    }[];
    optimizedRoute?: string;
  };
}

interface OptimizationResultsProps {
  tasksCreated: number;
  tasks: Task[];
  decisions: Decision[];
  estimatedTimeSaved: number;
  workersUsed: number;
  zonesOptimized: string[];
}

export function OptimizationResults({
  tasksCreated,
  tasks,
  decisions,
  estimatedTimeSaved,
  workersUsed,
  zonesOptimized,
}: OptimizationResultsProps) {
  return (
    <div className="space-y-4 animate-in slide-in-from-bottom-2 duration-500">
      {/* Summary Stats */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="glass border-emerald-500/20">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <CheckCircle className="w-5 h-5 text-emerald-400" />
              <div>
                <p className="text-2xl font-bold text-white">{tasksCreated}</p>
                <p className="text-xs text-white/40">Tasks Created</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass border-blue-500/20">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="w-5 h-5 text-blue-400" />
              <div>
                <p className="text-2xl font-bold text-white">{workersUsed}</p>
                <p className="text-xs text-white/40">Workers Assigned</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass border-violet-500/20">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Clock className="w-5 h-5 text-violet-400" />
              <div>
                <p className="text-2xl font-bold text-white">{Math.floor(estimatedTimeSaved / 60)}m</p>
                <p className="text-xs text-white/40">Time Saved</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass border-amber-500/20">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <TrendingUp className="w-5 h-5 text-amber-400" />
              <div>
                <p className="text-2xl font-bold text-white">35%</p>
                <p className="text-xs text-white/40">Efficiency Gain</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tasks Assigned */}
      <Card className="glass">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-white/90 mb-4 flex items-center">
            <Zap className="w-5 h-5 mr-2 text-violet-400" />
            Assigned Tasks
          </h3>
          <div className="space-y-3">
            {tasks.map((task, index) => (
              <div
                key={task.taskId}
                className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-white/20 transition-colors"
              >
                {/* Header: Order number and priority */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs text-white/30">#{index + 1}</span>
                    <span className="text-base font-semibold text-white">{task.orderId}</span>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                    task.priority === 'high' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                    task.priority === 'medium' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                    'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  }`}>
                    {task.priority === 'high' ? '🔴 Urgent' : task.priority === 'medium' ? '🟡 Normal' : '🟢 Low'}
                  </span>
                </div>

                {/* Task details grid */}
                <div className="grid grid-cols-3 gap-3 mb-3">
                  {/* Items to pick */}
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 rounded-lg bg-blue-500/20 border border-blue-500/30 flex items-center justify-center">
                      <span className="text-blue-400 text-sm font-semibold">{task.items}</span>
                    </div>
                    <div>
                      <p className="text-xs text-white/30">Items</p>
                      <p className="text-xs text-white/60">to pick</p>
                    </div>
                  </div>

                  {/* Zone location */}
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 rounded-lg bg-violet-500/20 border border-violet-500/30 flex items-center justify-center">
                      <span className="text-violet-400 text-sm font-semibold">{task.zone}</span>
                    </div>
                    <div>
                      <p className="text-xs text-white/30">Zone</p>
                      <p className="text-xs text-white/60">location</p>
                    </div>
                  </div>

                  {/* Estimated time */}
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center">
                      <span className="text-emerald-400 text-sm font-semibold">{task.estimatedTime}</span>
                    </div>
                    <div>
                      <p className="text-xs text-white/30">Est.</p>
                      <p className="text-xs text-white/60">minutes</p>
                    </div>
                  </div>
                </div>

                {/* Worker assignment */}
                <div className="flex items-center justify-between pt-3 border-t border-white/5">
                  <div className="flex items-center space-x-2">
                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500/30 to-violet-500/30 border border-white/10 flex items-center justify-center">
                      <span className="text-white/60 text-xs font-medium">{task.workerName.charAt(0)}</span>
                    </div>
                    <div>
                      <p className="text-xs text-white/40">Assigned to</p>
                      <p className="text-sm text-white/80 font-medium">{task.workerName}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-white/30">Why this worker?</p>
                    <p className="text-xs text-blue-400">{task.reason}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Optimization Decisions */}
      <Card className="glass">
        <CardContent className="p-6">
          <h3 className="text-lg font-semibold text-white/90 mb-4 flex items-center">
            <MapPin className="w-5 h-5 mr-2 text-blue-400" />
            What Changed & Why
          </h3>
          <div className="space-y-4">
            {decisions.map((decision, index) => (
              <div
                key={index}
                className={`p-4 rounded-xl border ${
                  decision.type === 'priority_boost'
                    ? 'bg-gradient-to-r from-amber-500/10 to-orange-500/10 border-amber-500/30'
                    : decision.type === 'bottleneck_prediction'
                    ? 'bg-gradient-to-r from-red-500/10 to-pink-500/10 border-red-500/30'
                    : decision.type === 'batch_picking'
                    ? 'bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border-emerald-500/30'
                    : 'bg-gradient-to-r from-blue-500/10 to-violet-500/10 border-white/10'
                }`}
              >
                {/* Title and impact */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-white">
                      {decision.title || decision.type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </p>
                    <p className="text-xs text-white/60 mt-1">{decision.description}</p>
                  </div>
                  <div className="ml-4 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30">
                    <p className="text-xs font-medium text-emerald-400">{decision.impact}</p>
                  </div>
                </div>

                {/* Before/After comparison */}
                {decision.details && (
                  <div className="mt-3 pt-3 border-t border-white/10 space-y-2">
                    {decision.details.before && decision.details.after && (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs text-white/30 mb-1">Before</p>
                          <p className="text-xs text-red-400">{decision.details.before}</p>
                        </div>
                        <div>
                          <p className="text-xs text-white/30 mb-1">After</p>
                          <p className="text-xs text-emerald-400">{decision.details.after}</p>
                        </div>
                      </div>
                    )}

                    {/* Reason for the decision */}
                    {decision.details.reason && (
                      <div className="bg-white/5 rounded-lg p-2 mt-2">
                        <p className="text-xs text-white/30">Why this matters:</p>
                        <p className="text-xs text-white/70 mt-1">{decision.details.reason}</p>
                      </div>
                    )}

                    {/* Benefits list */}
                    {decision.details.benefits && (
                      <div className="mt-2 space-y-1">
                        {decision.details.benefits.map((benefit, benefitIndex) => (
                          <div key={benefitIndex} className="flex items-center space-x-2">
                            <span className="text-emerald-400">✓</span>
                            <p className="text-xs text-white/70">{benefit}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Bottleneck Prediction Details */}
                    {decision.type === 'bottleneck_prediction' && decision.details && (
                      <div className="mt-3 space-y-2">
                        <div className="bg-red-500/10 rounded-lg p-2 border border-red-500/20">
                          <p className="text-xs text-red-300 font-medium">⚠️ {decision.details.prediction}</p>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <p className="text-white/30">Current Load</p>
                            <p className="text-white/70">{decision.details.currentLoad}</p>
                          </div>
                          <div>
                            <p className="text-white/30">Incoming Orders</p>
                            <p className="text-white/70">{decision.details.incomingOrders} orders</p>
                          </div>
                        </div>

                        {decision.details.ordersAffected && (
                          <div>
                            <p className="text-xs text-white/30 mb-1">Orders That Will Be Delayed:</p>
                            <div className="flex flex-wrap gap-1">
                              {decision.details.ordersAffected.map((order, idx) => (
                                <span key={idx} className="text-xs px-2 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/30">
                                  {order}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {decision.details.alternativeActions && (
                          <div className="bg-white/5 rounded-lg p-2">
                            <p className="text-xs text-white/30 mb-1">Recommended Actions:</p>
                            {decision.details.alternativeActions.map((action, idx) => (
                              <div key={idx} className="flex items-center space-x-2 text-xs text-white/70 mt-1">
                                <span className="text-blue-400">{idx + 1}.</span>
                                <span>{action}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {decision.details.ifNoAction && (
                          <div className="flex items-center space-x-2 text-xs text-red-400">
                            <span>⏰</span>
                            <span>{decision.details.ifNoAction}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Batch Picking Details */}
                    {decision.type === 'batch_picking' && decision.details?.batch && (
                      <div className="mt-3 space-y-2">
                        <div className="bg-emerald-500/10 rounded-lg p-3 border border-emerald-500/20">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-medium text-emerald-300">{decision.details.batch.batchId}</p>
                            <span className="text-xs text-emerald-400">{decision.details.batch.zone}</span>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-xs">
                            <div>
                              <p className="text-white/30">Orders</p>
                              <p className="text-white/70">{decision.details.batch.orders.length}</p>
                            </div>
                            <div>
                              <p className="text-white/30">Items</p>
                              <p className="text-white/70">{decision.details.batch.totalItems}</p>
                            </div>
                            <div>
                              <p className="text-white/30">Trips</p>
                              <p className="text-white/70">{decision.details.batch.tripCount}</p>
                            </div>
                          </div>
                        </div>

                        {decision.details.itemsByOrder && (
                          <div className="space-y-1">
                            {decision.details.itemsByOrder.map((itemGroup, idx) => (
                              <div key={idx} className="text-xs bg-white/5 rounded p-2">
                                <p className="text-white/60">{itemGroup.order}</p>
                                {itemGroup.items.map((item, itemIdx) => (
                                  <p key={itemIdx} className="text-white/40 ml-2">• {item}</p>
                                ))}
                              </div>
                            ))}
                          </div>
                        )}

                        {decision.details.optimizedRoute && (
                          <div className="bg-white/5 rounded-lg p-2">
                            <p className="text-xs text-white/30 mb-1">Optimized Route:</p>
                            <p className="text-xs text-emerald-400">{decision.details.optimizedRoute}</p>
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="bg-emerald-500/10 rounded p-2">
                            <p className="text-white/30">Time Saved</p>
                            <p className="text-emerald-400">{decision.details.batch.timeSaved}</p>
                          </div>
                          <div className="bg-emerald-500/10 rounded p-2">
                            <p className="text-white/30">Distance Saved</p>
                            <p className="text-emerald-400">{decision.details.batch.distanceSaved}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Route details - show actual paths */}
                    {decision.details.routes && (
                      <div className="mt-3 space-y-3">
                        {decision.details.routes.map((route, routeIndex) => (
                          <div key={routeIndex} className="bg-white/5 rounded-lg p-3 border border-white/10">
                            {/* Worker header */}
                            <div className="flex items-center justify-between mb-2">
                              <p className="text-xs font-medium text-white">{route.worker}</p>
                              <span className="text-xs text-blue-400">{route.stops} stops</span>
                            </div>

                            {/* Before/After route comparison */}
                            <div className="grid grid-cols-2 gap-2 mb-2">
                              <div>
                                <p className="text-xs text-white/30 mb-1">Before (inefficient)</p>
                                <p className="text-xs text-red-400">{route.beforeRoute}</p>
                                <p className="text-xs text-white/40 mt-1">{route.distanceBefore}</p>
                              </div>
                              <div>
                                <p className="text-xs text-white/30 mb-1">After (optimized)</p>
                                <p className="text-xs text-emerald-400">{route.afterRoute}</p>
                                <p className="text-xs text-white/40 mt-1">{route.distanceAfter}</p>
                              </div>
                            </div>

                            {/* Time saved */}
                            <div className="flex items-center space-x-2 text-xs text-emerald-400">
                              <span>⏱️</span>
                              <span>Saved {route.timeSaved}</span>
                            </div>

                            {/* Items to pick */}
                            <div className="mt-2 pt-2 border-t border-white/10">
                              <p className="text-xs text-white/30 mb-1">Items to pick:</p>
                              <div className="grid grid-cols-2 gap-1">
                                {route.items.map((item, itemIndex) => (
                                  <div key={itemIndex} className="text-xs text-white/60">
                                    Aisle {item.aisle}: {item.item} (x{item.qty})
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Savings */}
                    {decision.details.savings && (
                      <div className="flex items-center space-x-2 text-xs text-amber-400 mt-2">
                        <span>💰</span>
                        <span>{decision.details.savings}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Zones Optimized */}
      <div className="flex items-center justify-center space-x-2 text-sm text-white/40">
        <span>Zones Optimized:</span>
        {zonesOptimized.map((zone) => (
          <span
            key={zone}
            className="px-2 py-1 rounded-lg bg-violet-500/20 border border-violet-500/30 text-violet-400 font-medium"
          >
            {zone}
          </span>
        ))}
      </div>
    </div>
  );
}
