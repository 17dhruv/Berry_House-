import { create } from 'zustand';
import { Order, Worker, Task, DashboardStats } from '@/types';

interface AppState {
  // Auth state
  isAuthenticated: boolean;
  tenantId: string | null;
  setAuth: (isAuthenticated: boolean, tenantId: string | null) => void;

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
}

export const useAppStore = create<AppState>((set) => ({
  // Auth state
  isAuthenticated: false,
  tenantId: null,
  setAuth: (isAuthenticated, tenantId) => set({ isAuthenticated, tenantId }),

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
}));
