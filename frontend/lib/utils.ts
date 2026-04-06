import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDuration(seconds?: number): string {
  if (!seconds) return '-';
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
}

export function getPriorityColor(score: number): string {
  if (score >= 80) return 'text-red-400 bg-red-500/10 border border-red-500/20';
  if (score >= 50) return 'text-amber-400 bg-amber-500/10 border border-amber-500/20';
  return 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20';
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    pending: 'bg-white/5 text-white/60 border border-white/10',
    assigned: 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
    in_progress: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
    completed: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    available: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    busy: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
    offline: 'bg-white/5 text-white/40 border border-white/10',
  };
  return colors[status] || 'bg-white/5 text-white/60 border border-white/10';
}
