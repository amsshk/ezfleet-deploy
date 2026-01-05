import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { toast } from "sonner";

interface Customer {
  name_en: string;
  email?: string;
  mobile?: string;
  name_ar?: string;
  emirates_id?: string;
  driving_license?: string;
  nationality?: string;
  gender?: string;
  date_of_birth?: string;
  type?: string;
  license_expiry?: string;
}

interface CustomerFilters {
  type?: string;
  is_blacklisted?: boolean;
}

export const useCustomerManagement = () => {
  const [loading, setLoading] = useState(false);

  const addCustomer = async (customer: Customer) => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase.functions.invoke("manage-customer", {
        body: { action: "add", customer },
      });

      if (error) throw error;

      if (data.success) {
        toast.success(data.message || "Customer registered successfully");
        return data.customer;
      } else {
        toast.error(data.error || "Failed to register customer");
        return null;
      }
    } catch (error: any) {
      console.error("Error adding customer:", error);
      toast.error(error.message || "Failed to register customer");
      return null;
    } finally {
      setLoading(false);
    }
  };

  const updateCustomer = async (customerId: string, customer: Partial<Customer>) => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase.functions.invoke("manage-customer", {
        body: { action: "update", customerId, customer },
      });

      if (error) throw error;

      if (data.success) {
        toast.success(data.message || "Customer updated successfully");
        return data.customer;
      } else {
        toast.error(data.error || "Failed to update customer");
        return null;
      }
    } catch (error: any) {
      console.error("Error updating customer:", error);
      toast.error(error.message || "Failed to update customer");
      return null;
    } finally {
      setLoading(false);
    }
  };

  const getCustomer = async (customerId: string) => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase.functions.invoke("manage-customer", {
        body: { action: "get", customerId },
      });

      if (error) throw error;
      return data.customer;
    } catch (error: any) {
      console.error("Error fetching customer:", error);
      toast.error(error.message || "Failed to fetch customer");
      return null;
    } finally {
      setLoading(false);
    }
  };

  const listCustomers = async (filters?: CustomerFilters) => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase.functions.invoke("manage-customer", {
        body: { action: "list", filters },
      });

      if (error) throw error;
      return data.customers || [];
    } catch (error: any) {
      console.error("Error listing customers:", error);
      toast.error(error.message || "Failed to fetch customers");
      return [];
    } finally {
      setLoading(false);
    }
  };

  const searchCustomers = async (searchQuery: string) => {
    try {
      setLoading(true);
      
      if (!searchQuery || searchQuery.trim().length === 0) {
        return [];
      }

      const { data, error } = await supabase.functions.invoke("manage-customer", {
        body: { action: "search", searchQuery },
      });

      if (error) throw error;
      return data.customers || [];
    } catch (error: any) {
      console.error("Error searching customers:", error);
      toast.error(error.message || "Failed to search customers");
      return [];
    } finally {
      setLoading(false);
    }
  };

  return {
    addCustomer,
    updateCustomer,
    getCustomer,
    listCustomers,
    searchCustomers,
    loading,
  };
};
