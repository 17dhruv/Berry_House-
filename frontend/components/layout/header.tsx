import { Bell, Search, Settings, User, Activity, Bot } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/lib/store';
import { AISidebar } from '@/components/ai-agent/ai-sidebar';
import { useState } from 'react';

export function Header() {
  const { isAIAgentOpen, openAIAgent, closeAIAgent, userRole } = useAppStore();
  const [isAnimating, setIsAnimating] = useState(false);

  const handleAIButtonClick = () => {
    setIsAnimating(true);
    openAIAgent();
    setTimeout(() => setIsAnimating(false), 300);
  };

  return (
    <>
      <header className="glass sticky top-0 z-50 border-b border-white/5">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500/20 to-violet-500/20 border border-white/10 flex items-center justify-center">
                <Activity className="w-5 h-5 text-blue-400" />
              </div>
              <h1 className="text-xl font-bold text-white tracking-tight">WOS</h1>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-white/40" />
              <input
                type="text"
                placeholder="Search..."
                className="glass-input pl-10 pr-4 py-2 rounded-xl text-sm w-64"
              />
            </div>

            <Button variant="ghost" size="sm" className="relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-blue-500 rounded-full"></span>
            </Button>

            <Button variant="ghost" size="sm">
              <Settings className="w-5 h-5" />
            </Button>

            <Button variant="ghost" size="sm">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500/20 to-violet-500/20 border border-white/10 flex items-center justify-center">
                <User className="w-4 h-4 text-white/70" />
              </div>
            </Button>
          </div>
        </div>
      </header>

      {/* Floating AI Button */}
      <button
        onClick={handleAIButtonClick}
        className={`fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-r from-blue-500 to-violet-500 hover:from-blue-600 hover:to-violet-600 shadow-lg shadow-blue-500/25 flex items-center justify-center transition-all duration-300 hover:scale-110 ${isAnimating ? 'animate-pulse' : ''}`}
        aria-label="Open AI Agent"
      >
        <Bot className="w-6 h-6 text-white" />
        <div className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-400 rounded-full border-2 border-[#0f172a] animate-pulse" />
      </button>

      {/* AI Sidebar */}
      <AISidebar
        isOpen={isAIAgentOpen}
        onClose={closeAIAgent}
        userRole={userRole || 'manager'}
      />
    </>
  );
}
