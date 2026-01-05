import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface BlacklistResult {
  isBlacklisted: boolean;
  reason?: string;
  riskLevel?: string;
  status?: string;
  notes?: string;
}

export function useBlacklistCheck() {
  const [checking, setChecking] = useState(false);
  const { toast } = useToast();

  const checkBlacklist = async (idNumber?: string, passport?: string, drivingLicense?: string): Promise<BlacklistResult> => {
    if (!idNumber?.trim() && !passport?.trim() && !drivingLicense?.trim()) {
      return { isBlacklisted: false };
    }

    setChecking(true);
    try {
      // Check by ID number (primary check)
      if (idNumber?.trim()) {
        const { data: idData } = await supabase
          .from("customer_blacklist")
          .select("*")
          .eq("customer_id_number", idNumber)
          .eq("is_active", true)
          .maybeSingle();
        
        if (idData) {
          toast({
            title: "🚨 Customer Blocked - High Priority",
            description: `This customer is blacklisted (${idData.risk_level?.toUpperCase()} RISK). Reason: ${idData.reason}`,
            variant: "destructive",
          });
          return {
            isBlacklisted: true,
            reason: idData.reason,
            riskLevel: idData.risk_level,
            status: idData.status,
            notes: idData.notes
          };
        }
      }

      // Check by passport if provided
      if (passport?.trim()) {
        const { data: passportData } = await supabase
          .from("customer_blacklist")
          .select("*")
          .eq("passport_number", passport)
          .eq("is_active", true)
          .maybeSingle();
        
        if (passportData) {
          toast({
            title: "🚨 Customer Blocked - Passport Match",
            description: `Passport matches blacklisted customer (${passportData.risk_level?.toUpperCase()} RISK). Reason: ${passportData.reason}`,
            variant: "destructive",
          });
          return {
            isBlacklisted: true,
            reason: passportData.reason,
            riskLevel: passportData.risk_level,
            status: passportData.status,
            notes: passportData.notes
          };
        }
      }

      // Check by driving license if provided
      if (drivingLicense?.trim()) {
        const { data: licenseData } = await supabase
          .from("customer_blacklist")
          .select("*")
          .eq("driving_license", drivingLicense)
          .eq("is_active", true)
          .maybeSingle();
        
        if (licenseData) {
          toast({
            title: "🚨 Customer Blocked - License Match",
            description: `Driving license matches blacklisted customer (${licenseData.risk_level?.toUpperCase()} RISK). Reason: ${licenseData.reason}`,
            variant: "destructive",
          });
          return {
            isBlacklisted: true,
            reason: licenseData.reason,
            riskLevel: licenseData.risk_level,
            status: licenseData.status,
            notes: licenseData.notes
          };
        }
      }

      return { isBlacklisted: false };
    } catch (error: any) {
      console.error("Blacklist check error:", error);
      toast({
        title: "Blacklist Check Warning",
        description: "Unable to verify blacklist status. Please check manually.",
        variant: "destructive",
      });
      return { isBlacklisted: false };
    } finally {
      setChecking(false);
    }
  };

  return { checkBlacklist, checking };
}
