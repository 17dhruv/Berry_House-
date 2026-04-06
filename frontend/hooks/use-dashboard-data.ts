'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { analyticsApi, ordersApi, tasksApi, workersApi } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import { socketClient } from '@/lib/socket';

export function useDashboardData() {
  const setStats = useAppStore((state) => state.setStats);
  const setOrders = useAppStore((state) => state.setOrders);
  const setTasks = useAppStore((state) => state.setTasks);
  const setWorkers = useAppStore((state) => state.setWorkers);

  // Fetch dashboard stats
  const { data: stats } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const response = await analyticsApi.getDashboard();
      return response.data;
    },
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Fetch orders
  const { data: orders } = useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      const response = await ordersApi.list();
      return response.data;
    },
    refetchInterval: 30000,
  });

  // Fetch tasks
  const { data: tasks } = useQuery({
    queryKey: ['tasks'],
    queryFn: async () => {
      const response = await tasksApi.list();
      return response.data;
    },
    refetchInterval: 15000, // Refetch every 15 seconds
  });

  // Fetch workers
  const { data: workers } = useQuery({
    queryKey: ['workers'],
    queryFn: async () => {
      const response = await workersApi.list();
      return response.data;
    },
    refetchInterval: 30000,
  });

  // Update store when data changes
  useEffect(() => {
    if (stats) setStats(stats);
  }, [stats, setStats]);

  useEffect(() => {
    if (orders) setOrders(orders);
  }, [orders, setOrders]);

  useEffect(() => {
    if (tasks) setTasks(tasks);
  }, [tasks, setTasks]);

  useEffect(() => {
    if (workers) setWorkers(workers);
  }, [workers, setWorkers]);

  // Setup WebSocket connection
  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    const tenantId = localStorage.getItem('tenant_id');

    if (token && tenantId) {
      socketClient.connect(token, tenantId);
      socketClient.subscribe(['tasks', 'orders', 'workers']);

      socketClient.on('task_assigned', (data) => {
        console.log('Task assigned:', data);
      });

      socketClient.on('order_updated', (data) => {
        console.log('Order updated:', data);
      });

      socketClient.on('worker_heartbeat', (data) => {
        console.log('Worker heartbeat:', data);
      });
    }

    return () => {
      socketClient.disconnect();
    };
  }, [setTasks, setOrders, setWorkers]);
}
