'use client';

import { Header } from '@/components/layout/header';
import { Sidebar } from '@/components/layout/sidebar';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useQuery } from '@tanstack/react-query';
import { ordersApi } from '@/lib/api';
import { getStatusColor, getPriorityColor } from '@/lib/utils';
import { Plus, Search } from 'lucide-react';
import { useState } from 'react';

export default function OrdersPage() {
  const [searchTerm, setSearchTerm] = useState('');

  const { data: orders, isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      const response = await ordersApi.list();
      return response.data;
    },
  });

  const filteredOrders = orders?.filter((order: any) =>
    order.externalId?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex min-h-screen bg-[#0f172a]">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Header />
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-white mb-1">Orders</h1>
                <p className="text-white/40 text-sm">Manage and track all orders</p>
              </div>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                New Order
              </Button>
            </div>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>All Orders</CardTitle>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-white/40" />
                    <input
                      type="text"
                      placeholder="Search orders..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="glass-input pl-10 pr-4 py-2 rounded-xl text-sm w-64"
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="text-center py-8 text-white/40">Loading...</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-white/10">
                          <th className="text-left py-3 px-4 font-medium text-white/60 text-sm">Order ID</th>
                          <th className="text-left py-3 px-4 font-medium text-white/60 text-sm">Status</th>
                          <th className="text-left py-3 px-4 font-medium text-white/60 text-sm">Priority</th>
                          <th className="text-left py-3 px-4 font-medium text-white/60 text-sm">Items</th>
                          <th className="text-left py-3 px-4 font-medium text-white/60 text-sm">Due Date</th>
                          <th className="text-left py-3 px-4 font-medium text-white/60 text-sm">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredOrders?.map((order: any) => (
                          <tr key={order.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                            <td className="py-3 px-4 font-medium text-white/90">{order.externalId || order.id}</td>
                            <td className="py-3 px-4">
                              <Badge className={getStatusColor(order.status)}>
                                {order.status}
                              </Badge>
                            </td>
                            <td className="py-3 px-4">
                              <span className={`px-2 py-1 rounded-lg text-xs font-medium ${getPriorityColor(order.priorityScore)}`}>
                                {order.priorityScore}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-white/70">{order.items.length}</td>
                            <td className="py-3 px-4 text-sm text-white/50">
                              {order.dueAt ? new Date(order.dueAt).toLocaleDateString() : '-'}
                            </td>
                            <td className="py-3 px-4">
                              <Button variant="ghost" size="sm">View</Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
