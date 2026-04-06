// Core domain types
export interface Tenant {
  id: string;
  name: string;
  planType: 'starter' | 'pro' | 'enterprise';
  settings: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface Zone {
  id: string;
  tenantId: string;
  name: string;
  zoneType: 'picking' | 'staging' | 'receiving';
  priority: number;
  metadata: Record<string, unknown>;
}

export interface InventoryLocation {
  id: string;
  tenantId: string;
  zoneId?: string;
  sku: string;
  quantity: number;
  position: {
    aisle?: string;
    bay?: string;
    shelf?: string;
    bin?: string;
  };
  lastCountedAt?: string;
}

export type OrderStatus = 'pending' | 'assigned' | 'in_progress' | 'completed';

export interface OrderItem {
  sku: string;
  quantity: number;
  zoneId?: string;
}

export interface Order {
  id: string;
  tenantId: string;
  externalId?: string;
  status: OrderStatus;
  priorityScore: number;
  items: OrderItem[];
  createdAt: string;
  dueAt?: string;
}

export type WorkerStatus = 'available' | 'busy' | 'offline';

export interface Worker {
  id: string;
  tenantId: string;
  name: string;
  status: WorkerStatus;
  currentZoneId?: string;
  skills: string[];
  efficiencyScore: number;
  lastActiveAt: string;
}

export type TaskStatus = 'pending' | 'assigned' | 'in_progress' | 'completed';
export type TaskType = 'pick' | 'replenish' | 'cycle_count';

export interface TaskItem {
  sku: string;
  quantity: number;
  fromLocation?: string;
  toLocation?: string;
}

export interface Task {
  id: string;
  tenantId: string;
  orderId: string;
  workerId?: string;
  status: TaskStatus;
  taskType: TaskType;
  items: TaskItem[];
  estimatedDurationSeconds?: number;
  actualDurationSeconds?: number;
  routeCoordinates?: unknown;
  assignedAt?: string;
  startedAt?: string;
  completedAt?: string;
}

export interface OptimizationRun {
  id: string;
  tenantId: string;
  algorithmVersion: string;
  inputParams: Record<string, unknown>;
  outputSummary: Record<string, unknown>;
  tasksCreated: number;
  estimatedTimeSavedSeconds: number;
  ranAt: string;
}

export interface DashboardMetric {
  time: string;
  tenantId: string;
  metricName: string;
  metricValue: number;
  tags: Record<string, unknown>;
}

export interface DashboardStats {
  ordersToPick: number;
  activeTasks: number;
  workersAvailable: number;
  workersTotal: number;
  throughputToday: number;
  avgEfficiency: number;
}
