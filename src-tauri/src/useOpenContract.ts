import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useBranch } from "@/contexts/BranchContext";

export function useContracts() {
  const { branchId } = useBranch();
  const [contracts, setContracts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchContracts = async () => {
    if (!branchId) return;

    setLoading(true);

    const { data, error } = await supabase
      .from("contracts")
      .select("*")
      .eq("status", "open")
      .order("updated_at", { ascending: false });

    if (!error) setContracts(data ?? []);
    setLoading(false);
  };

  const closeContract = async (contractId: string) => {
    await supabase
      .from("contracts")
      .update({
        status: "closed",
        closed_at: new Date().toISOString(),
        sync_version: 2,
      })
      .eq("id", contractId)
      .eq("status", "open");

    await fetchContracts();
  };

  useEffect(() => {
    fetchContracts();
  }, [branchId]);

  return {
    contracts,
    loading,
    closeContract,
    refresh: fetchContracts,
  };
}
