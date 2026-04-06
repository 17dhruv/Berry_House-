import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Play, Pause, RefreshCw, Zap, CheckCircle, AlertCircle, X } from 'lucide-react';
import { optimizationApi } from '@/lib/api';
import { OptimizationResults } from './optimization-results';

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
  description: string;
  impact: string;
}

export function OptimizationControls() {
  const [isRunning, setIsRunning] = useState(false);
  const [lastStatus, setLastStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<{
    tasksCreated: number;
    tasks: Task[];
    decisions: Decision[];
    estimatedTimeSaved: number;
    workersUsed: number;
    zonesOptimized: string[];
  } | null>(null);
  const [showResults, setShowResults] = useState(false);

  const handleRunOptimization = async () => {
    setIsRunning(true);
    setError(null);
    setLastStatus('Starting optimization...');
    setShowResults(false);

    try {
      const response = await optimizationApi.run();
      const runId = response.data.runId;

      setLastStatus('Optimization in progress...');

      // Poll for status
      const pollInterval = setInterval(async () => {
        try {
          const statusResponse = await optimizationApi.getStatus(runId);
          const status = statusResponse.data;

          if (status.status === 'completed') {
            clearInterval(pollInterval);
            setIsRunning(false);
            setLastStatus('Completed!');
            setResults({
              tasksCreated: status.tasksCreated,
              tasks: status.tasks || [],
              decisions: status.decisions || [],
              estimatedTimeSaved: status.estimatedTimeSaved,
              workersUsed: status.workersUsed || 0,
              zonesOptimized: status.zonesOptimized || [],
            });
            setShowResults(true);
            setTimeout(() => setLastStatus(null), 3000);
          } else if (status.status === 'failed') {
            clearInterval(pollInterval);
            setIsRunning(false);
            setError('Optimization failed');
          }
        } catch (err) {
          clearInterval(pollInterval);
          setIsRunning(false);
          setError('Failed to check status');
        }
      }, 500);

    } catch (error) {
      console.error('Failed to run optimization:', error);
      setIsRunning(false);
      setError('Failed to start optimization');
      setLastStatus(null);
    }
  };

  const handleCloseResults = () => {
    setShowResults(false);
  };

  return (
    <>
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className={`p-3 rounded-xl bg-gradient-to-br from-violet-500/20 to-blue-500/20 border border-white/10 ${isRunning ? 'animate-pulse' : ''}`}>
                <Zap className="w-6 h-6 text-violet-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white/90">AI Optimization</h3>
                <div className="flex items-center space-x-2 mt-1">
                  {error && (
                    <>
                      <AlertCircle className="w-3 h-3 text-red-400" />
                      <p className="text-sm text-red-400">{error}</p>
                    </>
                  )}
                  {lastStatus && !error && (
                    <>
                      {isRunning ? (
                        <RefreshCw className="w-3 h-3 text-blue-400 animate-spin" />
                      ) : (
                        <CheckCircle className="w-3 h-3 text-emerald-400" />
                      )}
                      <p className="text-sm text-white/60">{lastStatus}</p>
                    </>
                  )}
                  {!lastStatus && !error && results && (
                    <p className="text-sm text-emerald-400">
                      Created {results.tasksCreated} tasks
                      {showResults && (
                        <button
                          onClick={handleCloseResults}
                          className="ml-2 text-white/40 hover:text-white/60"
                        >
                          (Hide)
                        </button>
                      )}
                    </p>
                  )}
                  {!lastStatus && !error && !results && (
                    <p className="text-sm text-white/40">Click Run Now to optimize</p>
                  )}
                </div>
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
                disabled={isRunning}
                className="flex items-center space-x-2"
              >
                {isRunning ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Running...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4" />
                    <span>Run Now</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {showResults && results && (
        <div className="relative">
          <button
            onClick={handleCloseResults}
            className="absolute top-4 right-4 p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/40 hover:text-white/60 transition-colors z-10"
          >
            <X className="w-4 h-4" />
          </button>
          <OptimizationResults {...results} />
        </div>
      )}
    </>
  );
}
