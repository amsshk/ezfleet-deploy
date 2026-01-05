import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { toast } from "sonner";

interface PricingRequest {
  vehicleType: string;
  baseRate: number;
  startDate: string;
  endDate: string;
  vehicleCategories?: string[];
  includeVat?: boolean;
}

interface PricingResponse {
  basePrice: number;
  numberOfDays: number;
  durationMultiplier: number;
  seasonMultiplier: number;
  vehicleTypeMultiplier: number;
  subtotal: number;
  vatRate: number;
  vatAmount: number;
  totalPrice: number;
  breakdown: {
    baseCost: number;
    durationDiscount: number;
    seasonalAdjustment: number;
    vehicleTypePremium: number;
    subtotal: number;
    vat: number;
  };
}

export const useRentalPricing = () => {
  const [loading, setLoading] = useState(false);
  const [pricing, setPricing] = useState<PricingResponse | null>(null);

  const calculatePrice = async (request: PricingRequest): Promise<PricingResponse | null> => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase.functions.invoke("calculate-rental-price", {
        body: request,
      });

      if (error) throw error;

      setPricing(data);
      return data;
    } catch (error: any) {
      console.error("Error calculating price:", error);
      toast.error(error.message || "Failed to calculate price");
      return null;
    } finally {
      setLoading(false);
    }
  };

  return { calculatePrice, pricing, loading };
};
