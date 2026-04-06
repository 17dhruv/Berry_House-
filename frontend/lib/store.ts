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

  // Dashboard stats - initialized with mock data
  stats: {
    ordersToPick: 147,
    activeTasks: 23,
    workersAvailable: 12,
    workersTotal: 15,
    throughputToday: 892,
    avgEfficiency: 0.87,
  },
  setStats: (stats) => set({ stats }),

  // Orders - initialized with mock data
  orders: [
    {
      id: '1',
      tenantId: 'tenant-1',
      externalId: 'ORD-2341',
      status: 'assigned',
      priorityScore: 85,
      items: [],
      createdAt: new Date().toISOString(),
      dueAt: new Date(Date.now() + 3600000).toISOString(),
    },
    {
      id: '2',
      tenantId: 'tenant-1',
      externalId: 'ORD-2342',
      status: 'pending',
      priorityScore: 65,
      items: [],
      createdAt: new Date().toISOString(),
      dueAt: new Date(Date.now() + 7200000).toISOString(),
    },
    {
      id: '3',
      tenantId: 'tenant-1',
      externalId: 'ORD-2343',
      status: 'in_progress',
      priorityScore: 45,
      items: [],
      createdAt: new Date().toISOString(),
      dueAt: new Date(Date.now() + 5400000).toISOString(),
    },
  ],
  setOrders: (orders) => set({ orders }),
  updateOrder: (order) =>
    set((state) => ({
      orders: state.orders.map((o) => (o.id === order.id ? order : o)),
    })),

  // Workers - initialized with mock data
  workers: [
    {
      id: '1',
      tenantId: 'tenant-1',
      name: 'John Smith',
      status: 'busy',
      currentZoneId: 'Zone A',
      skills: ['forklift', 'hazardous'],
      efficiencyScore: 0.92,
      lastActiveAt: new Date().toISOString(),
    },
    {
      id: '2',
      tenantId: 'tenant-1',
      name: 'Sara Johnson',
      status: 'available',
      currentZoneId: 'Zone B',
      skills: ['picking'],
      efficiencyScore: 0.88,
      lastActiveAt: new Date().toISOString(),
    },
    {
      id: '3',
      tenantId: 'tenant-1',
      name: 'Mike Wilson',
      status: 'busy',
      currentZoneId: 'Zone C',
      skills: ['forklift', 'picking'],
      efficiencyScore: 0.85,
      lastActiveAt: new Date().toISOString(),
    },
  ],
  setWorkers: (workers) => set({ workers }),
  updateWorker: (worker) =>
    set((state) => ({
      workers: state.workers.map((w) =>
        w.id === worker.id ? { ...w, ...worker } : w
      ),
    })),

  // Tasks - initialized with mock data
  tasks: [
    {
      id: '1',
      tenantId: 'tenant-1',
      orderId: 'ORD-2341',
      workerId: 'worker-1',
      status: 'assigned',
      taskType: 'pick',
      items: [
        { sku: 'SKU-001', quantity: 5, fromLocation: 'A-12-3' },
        { sku: 'SKU-002', quantity: 3, fromLocation: 'A-15-2' },
      ],
      estimatedDurationSeconds: 480,
      routeCoordinates: {},
      assignedAt: new Date().toISOString(),
    },
    {
      id: '2',
      tenantId: 'tenant-1',
      orderId: 'ORD-2342',
      status: 'pending',
      taskType: 'pick',
      items: [
        { sku: 'SKU-003', quantity: 2, fromLocation: 'B-08-1' },
      ],
      estimatedDurationSeconds: 300,
      routeCoordinates: {},
    },
  ],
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
