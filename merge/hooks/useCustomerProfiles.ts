import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { toast } from "sonner";

export interface CustomerProfile {
  id: string;
  ref_id?: string;
  type: 'individual' | 'company';
  name_en: string;
  name_ar?: string;
  mobile?: string;
  email?: string;
  nationality?: string;
  emirates_id?: string;
  driving_license?: string;
  license_expiry?: string;
  date_of_birth?: string;
  gender?: string;
  is_blacklisted: boolean;
  blacklist_reason?: string;
  created_at?: string;
  updated_at?: string;
}

interface ProfileFilters {
  type?: 'individual' | 'company';
  is_blacklisted?: boolean;
  search?: string;
}

export const useCustomerProfiles = () => {
  const [loading, setLoading] = useState(false);

  const addProfile = async (profile: Omit<CustomerProfile, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('customer_profiles')
        .insert(profile)
        .select()
        .single();

      if (error) throw error;
      toast.success(`${profile.type === 'company' ? 'Company' : 'Customer'} added successfully`);
      return data;
    } catch (error: any) {
      console.error('Error adding profile:', error);
      toast.error(error.message || 'Failed to add profile');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (id: string, updates: Partial<CustomerProfile>) => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('customer_profiles')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      toast.success('Profile updated successfully');
      return data;
    } catch (error: any) {
      console.error('Error updating profile:', error);
      toast.error(error.message || 'Failed to update profile');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const getProfile = async (id: string) => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('customer_profiles')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      return data;
    } catch (error: any) {
      console.error('Error fetching profile:', error);
      toast.error(error.message || 'Failed to fetch profile');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const listProfiles = async (filters?: ProfileFilters) => {
    try {
      setLoading(true);
      let query = supabase.from('customer_profiles').select('*');

      if (filters?.type) {
        query = query.eq('type', filters.type);
      }

      if (filters?.is_blacklisted !== undefined) {
        query = query.eq('is_blacklisted', filters.is_blacklisted);
      }

      if (filters?.search) {
        query = query.or(
          `name_en.ilike.%${filters.search}%,name_ar.ilike.%${filters.search}%,email.ilike.%${filters.search}%,mobile.ilike.%${filters.search}%,emirates_id.ilike.%${filters.search}%`
        );
      }

      query = query.order('created_at', { ascending: false }).limit(10000);

      const { data, error } = await query;

      if (error) throw error;
      return data || [];
    } catch (error: any) {
      console.error('Error listing profiles:', error);
      toast.error(error.message || 'Failed to list profiles');
      return [];
    } finally {
      setLoading(false);
    }
  };

  const deleteProfile = async (id: string) => {
    try {
      setLoading(true);
      const { error } = await supabase
        .from('customer_profiles')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success('Profile deleted successfully');
      return true;
    } catch (error: any) {
      console.error('Error deleting profile:', error);
      toast.error(error.message || 'Failed to delete profile');
      return false;
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    addProfile,
    updateProfile,
    getProfile,
    listProfiles,
    deleteProfile,
  };
};
