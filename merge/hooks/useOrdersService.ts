/**
 * USE ORDERS HOOK
 * React hook wrapper for OrderService with loading state
 */

import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import { OrderService, type OrderFormData, type OrderFilters } from '@/services/orders';
import type { Order } from '@/types/system';

export function useOrders() {
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);

  const fetchOrders = useCallback(async (filters?: OrderFilters) => {
    setLoading(true);
    const result = await OrderService.list(filters);
    setLoading(false);

    if (result.success && result.data) {
      setOrders(result.data);
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  const createOrder = useCallback(async (data: OrderFormData) => {
    setLoading(true);
    const result = await OrderService.create(data);
    setLoading(false);

    if (result.success) {
      toast.success('Order created successfully');
      // Refresh list
      await fetchOrders();
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, [fetchOrders]);

  const updateOrder = useCallback(async (id: string, data: Partial<OrderFormData>) => {
    setLoading(true);
    const result = await OrderService.update(id, data);
    setLoading(false);

    if (result.success) {
      toast.success('Order updated successfully');
      // Update local state
      setOrders(prev => 
        prev.map(o => o.id === id ? { ...o, ...result.data } : o)
      );
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  const updateStatus = useCallback(async (id: string, status: string) => {
    setLoading(true);
    const result = await OrderService.updateStatus(id, status);
    setLoading(false);

    if (result.success) {
      toast.success('Status updated successfully');
      // Update local state
      setOrders(prev => 
        prev.map(o => o.id === id ? { ...o, status } : o)
      );
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  const deleteOrder = useCallback(async (id: string) => {
    setLoading(true);
    const result = await OrderService.delete(id);
    setLoading(false);

    if (result.success) {
      toast.success('Order deleted successfully');
      // Update local state
      setOrders(prev => prev.filter(o => o.id !== id));
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  const getOrder = useCallback(async (id: string) => {
    setLoading(true);
    const result = await OrderService.get(id);
    setLoading(false);

    if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  const getActiveOrders = useCallback(async () => {
    setLoading(true);
    const result = await OrderService.getActive();
    setLoading(false);

    if (result.success && result.data) {
      setOrders(result.data);
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  const getLateOrders = useCallback(async () => {
    setLoading(true);
    const result = await OrderService.getLate();
    setLoading(false);

    if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  const recordPayment = useCallback(async (orderId: string, amount: number) => {
    setLoading(true);
    const result = await OrderService.recordPayment(orderId, amount);
    setLoading(false);

    if (result.success) {
      toast.success('Payment recorded successfully');
      // Update local state with new amounts
      if (result.data) {
        setOrders(prev => 
          prev.map(o => o.id === orderId ? { ...o, ...result.data } : o)
        );
      }
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  return {
    loading,
    orders,
    fetchOrders,
    createOrder,
    updateOrder,
    updateStatus,
    deleteOrder,
    getOrder,
    getActiveOrders,
    getLateOrders,
    recordPayment,
  };
}
