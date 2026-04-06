import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Play, Pause, RefreshCw, Zap } from 'lucide-react';
import { optimizationApi } from '@/lib/api';

export function OptimizationControls() {
  const handleRunOptimization = async () => {
    try {
      await optimizationApi.run();
    } catch (error) {
      console.error('Failed to run optimization:', error);
    }
  };

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="p-3 rounded-xl bg-gradient-to-br from-violet-500/20 to-blue-500/20 border border-white/10">
              <Zap className="w-6 h-6 text-violet-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white/90">AI Optimization</h3>
              <p className="text-sm text-white/40 mt-1">Last run: 2 minutes ago</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 text-sm">
              <span className="text-white/40">Auto-Mode:</span>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
                <span className="text-emerald-400 font-medium">ON</span>
              </div>
            </div>
            <Button
              onClick={handleRunOptimization}
              className="flex items-center space-x-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Run Now</span>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
