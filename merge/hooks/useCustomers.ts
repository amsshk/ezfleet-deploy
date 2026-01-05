/**
 * USE CUSTOMERS HOOK
 * React hook wrapper for CustomerService with loading state
 */

import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import { CustomerService, type CustomerFormData, type CustomerFilters } from '@/services/customers';
import type { CustomerProfile } from '@/types/system';

export function useCustomers() {
  const [loading, setLoading] = useState(false);
  const [customers, setCustomers] = useState<CustomerProfile[]>([]);

  const fetchCustomers = useCallback(async (filters?: CustomerFilters) => {
    setLoading(true);
    const result = await CustomerService.list(filters);
    setLoading(false);

    if (result.success && result.data) {
      setCustomers(result.data);
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  const createCustomer = useCallback(async (data: CustomerFormData) => {
    setLoading(true);
    const result = await CustomerService.create(data);
    setLoading(false);

    if (result.success) {
      toast.success(`${data.type === 'company' ? 'Company' : 'Customer'} created successfully`);
      // Refresh list
      await fetchCustomers();
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, [fetchCustomers]);

  const updateCustomer = useCallback(async (id: string, data: Partial<CustomerFormData>) => {
    setLoading(true);
    const result = await CustomerService.update(id, data);
    setLoading(false);

    if (result.success) {
      toast.success('Customer updated successfully');
      // Update local state
      setCustomers(prev => 
        prev.map(c => c.id === id ? { ...c, ...result.data } : c)
      );
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  const deleteCustomer = useCallback(async (id: string) => {
    setLoading(true);
    const result = await CustomerService.delete(id);
    setLoading(false);

    if (result.success) {
      toast.success('Customer deleted successfully');
      // Update local state
      setCustomers(prev => prev.filter(c => c.id !== id));
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  const getCustomer = useCallback(async (id: string) => {
    setLoading(true);
    const result = await CustomerService.get(id);
    setLoading(false);

    if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  const blacklistCustomer = useCallback(async (id: string, reason: string) => {
    setLoading(true);
    const result = await CustomerService.blacklist(id, reason);
    setLoading(false);

    if (result.success) {
      toast.success('Customer added to blacklist');
      // Update local state
      setCustomers(prev => 
        prev.map(c => c.id === id ? { ...c, is_blacklisted: true, blacklist_reason: reason } : c)
      );
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  const unblacklistCustomer = useCallback(async (id: string) => {
    setLoading(true);
    const result = await CustomerService.unblacklist(id);
    setLoading(false);

    if (result.success) {
      toast.success('Customer removed from blacklist');
      // Update local state
      setCustomers(prev => 
        prev.map(c => c.id === id ? { ...c, is_blacklisted: false, blacklist_reason: null } : c)
      );
    } else if (result.error) {
      toast.error(result.error);
    }

    return result;
  }, []);

  return {
    loading,
    customers,
    fetchCustomers,
    createCustomer,
    updateCustomer,
    deleteCustomer,
    getCustomer,
    blacklistCustomer,
    unblacklistCustomer,
  };
}
