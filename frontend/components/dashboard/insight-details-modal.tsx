import { X, AlertTriangle, Package, Users, TrendingUp, CheckCircle, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface InsightDetailsModalProps {
  insight: {
    id: string;
    type: 'bottleneck' | 'batch' | 'worker' | 'efficiency';
    title: string;
    description: string;
    urgency: 'high' | 'medium' | 'low';
    details?: any;
  };
  onClose: () => void;
  onAction: (insightId: string, action: string) => void;
}

export function InsightDetailsModal({ insight, onClose, onAction }: InsightDetailsModalProps) {
  const getIcon = () => {
    switch (insight.type) {
      case 'bottleneck': return AlertTriangle;
      case 'batch': return Package;
      case 'worker': return Users;
      case 'efficiency': return TrendingUp;
      default: return TrendingUp;
    }
  };

  const getBgColor = () => {
    switch (insight.urgency) {
      case 'high': return 'from-red-500/20 to-orange-500/20 border-red-500/30';
      case 'medium': return 'from-amber-500/20 to-yellow-500/20 border-amber-500/30';
      case 'low': return 'from-blue-500/20 to-cyan-500/20 border-blue-500/30';
      default: return 'from-blue-500/20 to-violet-500/20 border-white/10';
    }
  };

  const Icon = getIcon();

  const renderBottleneckDetails = () => (
    <div className="space-y-4">
      <div className="bg-red-500/10 rounded-lg p-4 border border-red-500/20">
        <p className="text-sm text-red-300 font-medium flex items-center">
          <AlertTriangle className="w-4 h-4 mr-2" />
          {insight.details.prediction}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white/5 rounded-lg p-3">
          <p className="text-xs text-white/40">Current Load</p>
          <p className="text-lg font-semibold text-white">{insight.details.currentLoad}</p>
        </div>
        <div className="bg-white/5 rounded-lg p-3">
          <p className="text-xs text-white/40">Incoming Orders</p>
          <p className="text-lg font-semibold text-white">{insight.details.incomingOrders} orders</p>
        </div>
      </div>

      <div>
        <p className="text-sm text-white/60 mb-2">Orders That Will Be Delayed:</p>
        <div className="flex flex-wrap gap-2">
          {insight.details.ordersAffected.map((order: string, idx: number) => (
            <span key={idx} className="px-3 py-1.5 rounded-lg bg-red-500/20 text-red-300 border border-red-500/30 text-sm">
              {order}
            </span>
          ))}
        </div>
      </div>

      <div className="bg-white/5 rounded-lg p-4">
        <p className="text-sm text-white/60 mb-3">Recommended Actions:</p>
        <div className="space-y-2">
          {insight.details.alternativeActions.map((action: string, idx: number) => (
            <button
              key={idx}
              onClick={() => onAction(insight.id, action)}
              className="w-full text-left px-3 py-2 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-blue-300 text-sm transition-colors flex items-center justify-between group"
            >
              <span>{action}</span>
              <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center space-x-2 text-sm text-red-400 bg-red-500/10 rounded-lg p-3">
        <AlertTriangle className="w-4 h-4" />
        <span>{insight.details.ifNoAction}</span>
      </div>
    </div>
  );

  const renderBatchDetails = () => (
    <div className="space-y-4">
      <div className="bg-emerald-500/10 rounded-lg p-4 border border-emerald-500/20">
        <div className="flex items-center justify-between mb-2">
          <div>
            <p className="text-sm font-medium text-emerald-300">{insight.details.batchId}</p>
            <p className="text-xs text-white/40">Worker: {insight.details.worker} • Zone: {insight.details.zone}</p>
          </div>
          <span className="text-xs px-2 py-1 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
            {insight.details.zone}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2 text-xs">
          <div>
            <p className="text-white/40">Orders</p>
            <p className="text-white text-sm font-semibold">{insight.details.orders.length}</p>
          </div>
          <div>
            <p className="text-white/40">Items</p>
            <p className="text-white text-sm font-semibold">{insight.details.totalItems}</p>
          </div>
          <div>
            <p className="text-white/40">Trips</p>
            <p className="text-emerald-400 text-sm font-semibold">{insight.details.tripCount}</p>
          </div>
        </div>
      </div>

      <div>
        <p className="text-sm text-white/60 mb-2">Orders in Batch:</p>
        <div className="space-y-2">
          {insight.details.itemsByOrder.map((itemGroup: any, idx: number) => (
            <div key={idx} className="bg-white/5 rounded-lg p-3 border border-white/10">
              <p className="text-sm text-white font-medium mb-1">{itemGroup.order}</p>
              {itemGroup.items.map((item: string, itemIdx: number) => (
                <p key={itemIdx} className="text-xs text-white/50 ml-2">• {item}</p>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white/5 rounded-lg p-3">
        <p className="text-xs text-white/40 mb-1">Optimized Route:</p>
        <p className="text-sm text-emerald-400 font-mono">{insight.details.optimizedRoute}</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-emerald-500/10 rounded-lg p-3 border border-emerald-500/20">
          <p className="text-xs text-white/40">Time Saved</p>
          <p className="text-lg font-semibold text-emerald-400">{insight.details.timeSaved}</p>
        </div>
        <div className="bg-emerald-500/10 rounded-lg p-3 border border-emerald-500/20">
          <p className="text-xs text-white/40">Distance Saved</p>
          <p className="text-lg font-semibold text-emerald-400">{insight.details.distanceSaved}</p>
        </div>
      </div>

      <div className="bg-white/5 rounded-lg p-3">
        <p className="text-xs text-white/40 mb-2">Benefits:</p>
        <div className="space-y-1">
          {insight.details.benefits.map((benefit: string, idx: number) => (
            <div key={idx} className="flex items-center space-x-2 text-sm text-white/70">
              <CheckCircle className="w-3 h-3 text-emerald-400 flex-shrink-0" />
              <span>{benefit}</span>
            </div>
          ))}
        </div>
      </div>

      <Button
        onClick={() => onAction(insight.id, 'create_batch')}
        className="w-full bg-emerald-500 hover:bg-emerald-600"
      >
        Create This Batch
      </Button>
    </div>
  );

  const renderWorkerDetails = () => (
    <div className="space-y-4">
      <div className="bg-blue-500/10 rounded-lg p-4 border border-blue-500/20">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500/30 to-violet-500/30 border border-white/10 flex items-center justify-center">
            <span className="text-white font-semibold text-lg">{insight.details.worker.charAt(0)}</span>
          </div>
          <div>
            <p className="text-lg font-semibold text-white">{insight.details.worker}</p>
            <p className="text-sm text-white/60">Zone {insight.details.zone} • {insight.details.efficiency}% efficiency</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white/5 rounded-lg p-3">
          <p className="text-xs text-white/40">Status</p>
          <p className="text-sm font-semibold text-emerald-400">Available</p>
        </div>
        <div className="bg-white/5 rounded-lg p-3">
          <p className="text-xs text-white/40">Pending Orders</p>
          <p className="text-sm font-semibold text-white">{insight.details.pendingOrders}</p>
        </div>
      </div>

      <div>
        <p className="text-sm text-white/60 mb-2">Suggested Assignments:</p>
        <div className="space-y-2">
          {insight.details.suggestedAssignments.map((assignment: any, idx: number) => (
            <div
              key={idx}
              onClick={() => onAction(insight.id, `assign_${assignment.orderId}`)}
              className="bg-white/5 hover:bg-white/10 rounded-lg p-3 border border-white/10 cursor-pointer transition-colors"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-white">{assignment.orderId}</p>
                  <p className="text-xs text-white/50">{assignment.items} items • Zone {assignment.zone}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-white/40">Est. Time</p>
                  <p className="text-sm text-white">{assignment.estimatedTime} min</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Button
        onClick={() => onAction(insight.id, 'assign_all')}
        className="w-full"
      >
        Assign All Orders to {insight.details.worker}
      </Button>
    </div>
  );

  const renderContent = () => {
    switch (insight.type) {
      case 'bottleneck': return renderBottleneckDetails();
      case 'batch': return renderBatchDetails();
      case 'worker': return renderWorkerDetails();
      default: return <p className="text-white/60">No details available.</p>;
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 transition-opacity"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="relative w-full max-w-2xl bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl border border-white/10 shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-300"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className={`flex items-center justify-between p-6 border-b border-white/10 bg-gradient-to-r ${getBgColor()}`}>
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-white/10">
                <Icon className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">{insight.title}</h2>
                <p className="text-sm text-white/60">{insight.description}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-white/10 transition-colors text-white/60 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 max-h-[60vh] overflow-y-auto">
            {renderContent()}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between p-6 border-t border-white/10 bg-black/20">
            <p className="text-xs text-white/40">
              {insight.urgency === 'high' && '⚠️ Requires immediate attention'}
              {insight.urgency === 'medium' && '📋 Plan to address soon'}
              {insight.urgency === 'low' && 'ℹ️ Informational'}
            </p>
            <Button variant="ghost" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
