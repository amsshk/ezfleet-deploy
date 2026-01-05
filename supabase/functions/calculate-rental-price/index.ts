import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// UAE VAT Rate
const UAE_VAT_RATE = 0.05; // 5%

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

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const request: PricingRequest = await req.json();
    console.log("Calculating price for:", request);

    const startDate = new Date(request.startDate);
    const endDate = new Date(request.endDate);
    const numberOfDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));

    if (numberOfDays <= 0) {
      throw new Error("End date must be after start date");
    }

    // Duration-based multiplier (longer rentals get discounts)
    let durationMultiplier = 1.0;
    if (numberOfDays >= 30) {
      durationMultiplier = 0.7; // 30% discount for monthly
    } else if (numberOfDays >= 7) {
      durationMultiplier = 0.85; // 15% discount for weekly
    } else if (numberOfDays >= 3) {
      durationMultiplier = 0.95; // 5% discount for 3+ days
    }

    // Seasonal multiplier (peak/off-peak pricing)
    const month = startDate.getMonth() + 1; // 1-12
    let seasonMultiplier = 1.0;
    
    // Peak season: December to March (winter tourism season in UAE)
    if (month >= 12 || month <= 3) {
      seasonMultiplier = 1.3; // 30% premium
    }
    // High season: April, November
    else if (month === 4 || month === 11) {
      seasonMultiplier = 1.15; // 15% premium
    }
    // Off-peak: May to October (summer)
    else {
      seasonMultiplier = 0.9; // 10% discount
    }

    // Vehicle type multiplier (based on categories)
    let vehicleTypeMultiplier = 1.0;
    const categories = request.vehicleCategories || [];
    
    if (categories.includes("luxury") || categories.includes("sports")) {
      vehicleTypeMultiplier = 1.5; // 50% premium for luxury/sports
    } else if (categories.includes("suv") || categories.includes("premium")) {
      vehicleTypeMultiplier = 1.3; // 30% premium for SUVs
    } else if (categories.includes("economy") || categories.includes("compact")) {
      vehicleTypeMultiplier = 0.85; // 15% discount for economy
    }

    // Calculate pricing breakdown
    const baseCost = request.baseRate * numberOfDays;
    const durationDiscount = baseCost * (1 - durationMultiplier);
    const seasonalAdjustment = baseCost * (seasonMultiplier - 1);
    const vehicleTypePremium = baseCost * (vehicleTypeMultiplier - 1);

    // Calculate subtotal (before VAT)
    const subtotal = Math.round(
      request.baseRate * 
      numberOfDays * 
      durationMultiplier * 
      seasonMultiplier * 
      vehicleTypeMultiplier
    );

    // Calculate VAT (5% UAE VAT)
    const includeVat = request.includeVat !== false; // Default to true
    const vatAmount = includeVat ? Math.round(subtotal * UAE_VAT_RATE) : 0;
    const totalPrice = subtotal + vatAmount;

    const response: PricingResponse = {
      basePrice: request.baseRate,
      numberOfDays,
      durationMultiplier,
      seasonMultiplier,
      vehicleTypeMultiplier,
      subtotal,
      vatRate: UAE_VAT_RATE,
      vatAmount,
      totalPrice,
      breakdown: {
        baseCost: Math.round(baseCost),
        durationDiscount: Math.round(durationDiscount),
        seasonalAdjustment: Math.round(seasonalAdjustment),
        vehicleTypePremium: Math.round(vehicleTypePremium),
        subtotal,
        vat: vatAmount,
      },
    };

    console.log("Pricing calculated:", response);

    return new Response(JSON.stringify(response), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error calculating price:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
