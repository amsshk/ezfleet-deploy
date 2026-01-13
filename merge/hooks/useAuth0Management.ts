import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface Auth0User {
  user_id?: string;
  email?: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  nickname?: string;
  picture?: string;
  connection?: string;
  password?: string;
  verify_email?: boolean;
  blocked?: boolean;
  email_verified?: boolean;
  app_metadata?: Record<string, any>;
  user_metadata?: Record<string, any>;
}

interface Auth0Role {
  id: string;
  name: string;
  description?: string;
}

interface Auth0Permission {
  permission_name: string;
  resource_server_identifier: string;
}

export const useAuth0Management = () => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const callAuth0API = async (action: string, data: any = {}) => {
    setLoading(true);
    try {
      const { data: result, error } = await supabase.functions.invoke('auth0-management', {
        body: { action, ...data },
      });

      if (error) throw error;

      if (!result.success) {
        throw new Error(result.error || 'Auth0 API request failed');
      }

      return result.data;
    } catch (error) {
      console.error(`Auth0 ${action} error:`, error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'An error occurred',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const getUsers = async (page = 0, perPage = 50) => {
    return await callAuth0API('getUsers', { page, perPage });
  };

  const getUser = async (userId: string) => {
    return await callAuth0API('getUser', { userId });
  };

  const createUser = async (user: Auth0User) => {
    return await callAuth0API('createUser', { user });
  };

  const updateUser = async (userId: string, updates: Partial<Auth0User>) => {
    return await callAuth0API('updateUser', { userId, updates });
  };

  const deleteUser = async (userId: string) => {
    return await callAuth0API('deleteUser', { userId });
  };

  const searchUsers = async (query: string, page = 0, perPage = 50) => {
    return await callAuth0API('searchUsers', { query, page, perPage });
  };

  const getUserRoles = async (userId: string) => {
    return await callAuth0API('getUserRoles', { userId });
  };

  const assignRoles = async (userId: string, roles: string[]) => {
    return await callAuth0API('assignRoles', { userId, roles });
  };

  const removeRoles = async (userId: string, roles: string[]) => {
    return await callAuth0API('removeRoles', { userId, roles });
  };

  const getRoles = async (page = 0, perPage = 50) => {
    return await callAuth0API('getRoles', { page, perPage });
  };

  const getPermissions = async (userId: string) => {
    return await callAuth0API('getPermissions', { userId });
  };

  const assignPermissions = async (userId: string, permissions: Auth0Permission[]) => {
    return await callAuth0API('assignPermissions', { userId, permissions });
  };

  const removePermissions = async (userId: string, permissions: Auth0Permission[]) => {
    return await callAuth0API('removePermissions', { userId, permissions });
  };

  return {
    loading,
    getUsers,
    getUser,
    createUser,
    updateUser,
    deleteUser,
    searchUsers,
    getUserRoles,
    assignRoles,
    removeRoles,
    getRoles,
    getPermissions,
    assignPermissions,
    removePermissions,
  };
};
