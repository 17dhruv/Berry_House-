import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Package, Users, TrendingUp, ArrowRight } from 'lucide-react';

interface Insight {
  id: string;
  type: 'bottleneck' | 'batch' | 'worker' | 'efficiency';
  title: string;
  description: string;
  urgency: 'high' | 'medium' | 'low';
  action?: string;
}

interface AIInsightsPanelProps {
  insights: Insight[];
  onViewDetails: (insightId: string) => void;
  onDismiss: (insightId: string) => void;
}

export function AIInsightsPanel({ insights, onViewDetails, onDismiss }: AIInsightsPanelProps) {
  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'bottleneck': return AlertTriangle;
      case 'batch': return Package;
      case 'worker': return Users;
      case 'efficiency': return TrendingUp;
      default: return TrendingUp;
    }
  };

  const getInsightColor = (urgency: string) => {
    switch (urgency) {
      case 'high': return 'border-red-500/30 bg-red-500/10';
      case 'medium': return 'border-amber-500/30 bg-amber-500/10';
      case 'low': return 'border-blue-500/30 bg-blue-500/10';
      default: return 'border-white/10 bg-white/5';
    }
  };

  const getUrgencyBadge = (urgency: string) => {
    switch (urgency) {
      case 'high': return '🔴 Urgent';
      case 'medium': return '🟡 Attention';
      case 'low': return '🔵 Info';
      default: return '';
    }
  };

  if (insights.length === 0) {
    return (
      <Card className="glass">
        <CardContent className="p-6">
          <div className="text-center py-8">
            <TrendingUp className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-white/90 mb-2">All Systems Optimal</h3>
            <p className="text-sm text-white/40">
              No AI insights at the moment. Running smoothly!
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="glass">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white/90">AI Insights</h3>
          <span className="text-xs text-white/40">{insights.length} active</span>
        </div>

        <div className="space-y-3">
          {insights.map((insight) => {
            const Icon = getInsightIcon(insight.type);
            return (
              <div
                key={insight.id}
                className={`p-4 rounded-xl border ${getInsightColor(insight.urgency)} transition-all hover:scale-[1.02]`}
              >
                <div className="flex items-start space-x-3">
                  <div className="p-2 rounded-lg bg-white/5">
                    <Icon className="w-4 h-4 text-white/60" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm font-medium text-white truncate">{insight.title}</p>
                      <span className="text-xs text-white/40 ml-2 whitespace-nowrap">
                        {getUrgencyBadge(insight.urgency)}
                      </span>
                    </div>
                    <p className="text-xs text-white/60 mb-2">{insight.description}</p>

                    {insight.action && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-xs text-blue-400 hover:text-blue-300"
                        onClick={() => onViewDetails(insight.id)}
                      >
                        {insight.action}
                        <ArrowRight className="w-3 h-3 ml-1" />
                      </Button>
                    )}
                  </div>

                  <button
                    onClick={() => onDismiss(insight.id)}
                    className="text-white/20 hover:text-white/40 transition-colors"
                  >
                    ×
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 pt-4 border-t border-white/10">
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-xs text-white/40 hover:text-white/60"
          >
            View all insights →
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
