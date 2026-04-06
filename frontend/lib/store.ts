import { create } from 'zustand';
import { Order, Worker, Task, DashboardStats } from '@/types';

interface AppState {
  // Auth state
  isAuthenticated: boolean;
  tenantId: string | null;
  userRole: 'manager' | 'worker' | null;
  setAuth: (isAuthenticated: boolean, tenantId: string | null, userRole?: 'manager' | 'worker' | null) => void;

  // Dashboard stats
  stats: DashboardStats | null;
  setStats: (stats: DashboardStats) => void;

  // Orders
  orders: Order[];
  setOrders: (orders: Order[]) => void;
  updateOrder: (order: Order) => void;

  // Workers
  workers: Worker[];
  setWorkers: (workers: Worker[]) => void;
  updateWorker: (worker: Worker) => void;

  // Tasks
  tasks: Task[];
  setTasks: (tasks: Task[]) => void;
  updateTask: (task: Task) => void;

  // Loading states
  isLoading: boolean;
  setLoading: (loading: boolean) => void;

  // AI Agent state
  isAIAgentOpen: boolean;
  agentStatus: 'idle' | 'processing' | 'error';
  openAIAgent: () => void;
  closeAIAgent: () => void;
  setAgentStatus: (status: 'idle' | 'processing' | 'error') => void;
}

export const useAppStore = create<AppState>((set) => ({
  // Auth state
  isAuthenticated: false,
  tenantId: null,
  userRole: null,
  setAuth: (isAuthenticated, tenantId, userRole) =>
    set({ isAuthenticated, tenantId, userRole: userRole || null }),

  // Dashboard stats
  stats: null,
  setStats: (stats) => set({ stats }),

  // Orders
  orders: [],
  setOrders: (orders) => set({ orders }),
  updateOrder: (order) =>
    set((state) => ({
      orders: state.orders.map((o) => (o.id === order.id ? order : o)),
    })),

  // Workers
  workers: [],
  setWorkers: (workers) => set({ workers }),
  updateWorker: (worker) =>
    set((state) => ({
      workers: state.workers.map((w) => (w.id === worker.id ? worker : w)),
    })),

  // Tasks
  tasks: [],
  setTasks: (tasks) => set({ tasks }),
  updateTask: (task) =>
    set((state) => ({
      tasks: state.tasks.map((t) => (t.id === task.id ? task : t)),
    })),

  // Loading states
  isLoading: false,
  setLoading: (isLoading) => set({ isLoading }),

  // AI Agent state
  isAIAgentOpen: false,
  agentStatus: 'idle',
  openAIAgent: () => set({ isAIAgentOpen: true }),
  closeAIAgent: () => set({ isAIAgentOpen: false }),
  setAgentStatus: (status) => set({ agentStatus: status }),
}));

// Convenience hook for AI agent state
export const useAIAgentStore = () => useAppStore((state) => ({
  isAIAgentOpen: state.isAIAgentOpen,
  agentStatus: state.agentStatus,
  userRole: state.userRole || 'manager',
  openAIAgent: state.openAIAgent,
  closeAIAgent: state.closeAIAgent,
  setAgentStatus: state.setAgentStatus,
}));
