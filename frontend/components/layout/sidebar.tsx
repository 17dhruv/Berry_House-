import {
  LayoutDashboard,
  Package,
  Users,
  ClipboardList,
  Settings,
  BarChart3,
  Warehouse,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/orders', label: 'Orders', icon: Package },
  { href: '/workers', label: 'Workers', icon: Users },
  { href: '/tasks', label: 'Tasks', icon: ClipboardList },
  { href: '/inventory', label: 'Inventory', icon: Warehouse },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 glass border-r border-white/5 min-h-screen p-4 flex flex-col">
      <div className="p-4 mb-6">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500/20 to-violet-500/20 border border-white/10 flex items-center justify-center">
            <span className="text-white font-bold text-lg">W</span>
          </div>
          <div>
            <span className="text-lg font-bold text-white tracking-tight">WOS</span>
            <p className="text-xs text-white/40">Platform</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 group',
                isActive
                  ? 'bg-gradient-to-r from-blue-500/20 to-violet-500/20 text-white border border-white/10'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              )}
            >
              <Icon className={cn(
                'w-5 h-5 transition-colors',
                isActive ? 'text-blue-400' : 'text-white/40 group-hover:text-white/60'
              )} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 mt-auto">
        <div className="glass-card p-4 text-center">
          <p className="text-xs text-white/40 mb-2">System Status</p>
          <div className="flex items-center justify-center space-x-2">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
            <span className="text-sm text-white/70">Online</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
