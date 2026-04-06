'use client';

import { useState, useRef, useEffect } from 'react';
import { X, Send, Bot, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/lib/store';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface AISidebarProps {
  isOpen: boolean;
  onClose: () => void;
  userRole: 'manager' | 'worker';
}

export function AISidebar({ isOpen, onClose, userRole }: AISidebarProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: `Hi! I'm your WOS AI assistant. I can help you with:\n\n• 📦 Inventory monitoring & stock alerts\n• 🚀 Order optimization\n• 👥 Worker assignments\n• 📊 Analytics insights\n\nHow can I help you today?`,
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const agentStatus = useAppStore((state) => state.agentStatus);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen]);

  const handleSuggestionClick = (suggestion: string) => {
    setInput(suggestion);
    // Auto-send after a short delay
    setTimeout(() => {
      const messageToSend = input || suggestion;
      setInput('');
      processMessage(messageToSend);
    }, 100);
  };

  const processMessage = async (messageText: string) => {
    setIsTyping(true);

    try {
      const response = await fetch('http://localhost:8000/api/v1/agent/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': 'wos-ai-sk-wos-ai-service-key-2024-drizzy',
        },
        body: JSON.stringify({
          message: messageText,
          userId: 'user-123',
          userRole: userRole,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to get response from AI service');
      }

      const data = await response.json();

      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.response,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, aiResponse]);
    } catch (error) {
      console.error('Error calling AI service:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Sorry, I encountered an error connecting to the AI service. Please make sure the backend is running on port 8000.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    const messageToSend = input;
    setInput('');

    await processMessage(messageToSend);
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 transition-opacity"
        onClick={onClose}
      />

      {/* Sidebar */}
      <div className="fixed right-0 top-0 h-full w-96 glass border-l border-white/10 z-50 flex flex-col animate-slide-in">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/10">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500/20 to-violet-500/20 border border-white/10 flex items-center justify-center">
              <Bot className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">AI Assistant</h2>
              <p className="text-xs text-white/40">
                {agentStatus === 'processing' ? 'Processing...' : 'Online'}
              </p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                  message.role === 'user'
                    ? 'bg-gradient-to-r from-blue-500/20 to-violet-500/20 text-white'
                    : 'bg-white/5 text-white/80 border border-white/10'
                }`}
              >
                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                <p className="text-xs text-white/40 mt-2">
                  {message.timestamp.toLocaleTimeString()}
                </p>
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-white/5 border border-white/10 rounded-2xl px-4 py-3">
                <div className="flex items-center space-x-2">
                  <Loader2 className="w-4 h-4 text-white/40 animate-spin" />
                  <p className="text-sm text-white/40">Thinking...</p>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-6 border-t border-white/10">
          <div className="flex items-center space-x-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask me anything..."
              className="flex-1 glass-input px-4 py-3 rounded-xl text-sm"
            />
            <Button
              onClick={handleSend}
              disabled={!input.trim() || isTyping}
              className="px-4"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>

          <div className="flex items-center justify-center space-x-4 mt-4 text-xs text-white/30">
            <span>⚡ Powered by AI</span>
            <span>•</span>
            <span>Role: {userRole}</span>
          </div>

          {/* Inventory Quick Actions */}
          {userRole === 'manager' && (
            <div className="mt-3 pt-3 border-t border-white/5">
              <p className="text-xs text-white/40 mb-2 text-center">📦 Inventory Quick Actions</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleSuggestionClick('Check stock status')}
                  className="text-xs px-2 py-1.5 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-blue-400 transition-colors text-left"
                >
                  📊 Stock Status
                </button>
                <button
                  onClick={() => handleSuggestionClick('Low stock alert')}
                  className="text-xs px-2 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 transition-colors text-left"
                >
                  ⚠️ Low Stock
                </button>
                <button
                  onClick={() => handleSuggestionClick('Create reorder list')}
                  className="text-xs px-2 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 transition-colors text-left"
                >
                  📋 Reorder List
                </button>
                <button
                  onClick={() => handleSuggestionClick('When will SKU-002 run out?')}
                  className="text-xs px-2 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 text-amber-400 transition-colors text-left"
                >
                  🔍 SKU Lookup
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
