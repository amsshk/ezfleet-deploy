import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface FieldMapping {
  required: string[];
  optional: string[];
  transformers?: Record<string, (value: any) => any>;
}

// Map entity types to actual database table names
const entityToTable: Record<string, string> = {
  bank_transactions: 'bank_transactions',
  vehicles: 'vehicles',
  customers: 'customer_profiles',
  contracts: 'rentals',
  rentals: 'rentals',
  fines: 'fines',
  financial_transactions: 'rental_payments',
  staff: 'staff',
  orders: 'orders',
  invoices: 'invoices',
  branches: 'branches',
  cashbox_transactions: 'cashbox_transactions',
  vehicle_maintenance: 'vehicle_maintenance_log',
  blacklists: 'blacklists',
};

// Map entity types to staging table names
const entityToStagingTable: Record<string, string> = {
  bank_transactions: 'csv_staging.bank_transactions_staging',
  vehicles: 'csv_staging.vehicles_staging',
  customers: 'csv_staging.customer_profiles_staging',
  contracts: 'csv_staging.rentals_staging',
  rentals: 'csv_staging.rentals_staging',
  fines: 'csv_staging.fines_staging',
  financial_transactions: 'csv_staging.rental_payments_staging',
  staff: 'csv_staging.staff_staging',
  orders: 'csv_staging.orders_staging',
  invoices: 'csv_staging.invoices_staging',
  branches: 'csv_staging.branches_staging',
  cashbox_transactions: 'csv_staging.cashbox_transactions_staging',
  vehicle_maintenance: 'csv_staging.vehicle_maintenance_log_staging',
  blacklists: 'csv_staging.blacklists_staging',
};

const entityMappings: Record<string, FieldMapping> = {
  bank_transactions: {
    required: ['transaction_date', 'description'],
    optional: ['amount', 'amount_in', 'amount_out', 'balance_after', 'reference_number', 'category', 'subcategory', 'merchant_name', 'notes', 'account_id'],
    transformers: {
      transaction_date: (val: any) => new Date(val).toISOString(),
      amount: (val: any) => parseFloat(val),
      amount_in: (val: any) => val ? parseFloat(val) : 0,
      amount_out: (val: any) => val ? parseFloat(val) : 0,
      balance_after: (val: any) => val ? parseFloat(val) : null,
    }
  },
  vehicles: {
    required: ['plate_number', 'make', 'model', 'year'],
    optional: ['color', 'vin', 'chassis_number', 'fuel_type', 'transmission', 'seats', 'daily_rate', 'weekly_rate', 'monthly_rate', 'mileage', 'odometer', 'current_location', 'status', 'notes', 'reference_number', 'categories', 'license_expiry_date', 'insurance_expiry_date', 'expected_return_date', 'latest_return_date'],
    transformers: {
      year: (val: any) => parseInt(val),
      seats: (val: any) => val ? parseInt(val) : null,
      daily_rate: (val: any) => val ? parseFloat(val) : null,
      weekly_rate: (val: any) => val ? parseFloat(val) : null,
      monthly_rate: (val: any) => val ? parseFloat(val) : null,
      mileage: (val: any) => val ? parseInt(val) : null,
      odometer: (val: any) => val ? parseInt(val) : null,
      license_expiry_date: (val: any) => val ? val.split(' ')[0] : null,
      insurance_expiry_date: (val: any) => val ? val.split(' ')[0] : null,
      expected_return_date: (val: any) => val ? new Date(val).toISOString() : null,
      latest_return_date: (val: any) => val ? new Date(val).toISOString() : null,
      status: (val: any) => {
        if (!val) return 'available';
        const normalized = String(val).toLowerCase().trim();
        const statusMap: Record<string, string> = {
          'available': 'available',
          'rented': 'rented',
          'maintenance': 'maintenance',
          'reserved': 'reserved',
          'sold': 'sold',
        };
        return statusMap[normalized] || 'available';
      },
      categories: (val: any) => val ? [String(val).trim()] : null,
    }
  },
  customers: {
    required: ['name_en'],
    optional: ['name_ar', 'email', 'mobile', 'emirates_id', 'driving_license', 'nationality', 'gender', 'date_of_birth', 'license_expiry', 'type', 'ref_id'],
    transformers: {
      date_of_birth: (val: any) => val ? new Date(val).toISOString().split('T')[0] : null,
      license_expiry: (val: any) => val ? new Date(val).toISOString().split('T')[0] : null,
      type: (val: any) => {
        const normalized = val ? String(val).toLowerCase().trim() : 'individual';
        // Ensure it's a valid type
        return ['individual', 'company'].includes(normalized) ? normalized : 'individual';
      },
    }
  },
  contracts: {
    required: ['rental_number', 'pickup_date', 'expected_return'],
    optional: ['vehicle_id', 'customer_id', 'daily_rate', 'total_amount', 'deposit', 'paid_amount', 'status', 'notes', 'salesman', 'return_date'],
    transformers: {
      pickup_date: (val: any) => new Date(val).toISOString(),
      expected_return: (val: any) => new Date(val).toISOString(),
      return_date: (val: any) => val ? new Date(val).toISOString() : null,
      daily_rate: (val: any) => val ? parseFloat(val) : null,
      total_amount: (val: any) => val ? parseFloat(val) : null,
      deposit: (val: any) => val ? parseFloat(val) : null,
      paid_amount: (val: any) => val ? parseFloat(val) : null,
    }
  },
  rentals: {
    required: [],
    optional: ['rental_number', 'vehicle_id', 'customer_id', 'daily_rate', 'total_amount', 'deposit', 'paid_amount', 'status', 'notes', 'salesman', 'return_date', 'pickup_date', 'expected_return', 'plate_no', 'name', 'mobile', 'order_open_time', 'expected_return_date', 'completed_on', 'invoice_amount', 'paid', 'security_deposit'],
    transformers: {
      pickup_date: (val: any) => val ? new Date(val).toISOString() : null,
      order_open_time: (val: any) => val ? new Date(val).toISOString() : null,
      expected_return: (val: any) => val ? new Date(val).toISOString() : null,
      expected_return_date: (val: any) => val ? new Date(val).toISOString() : null,
      return_date: (val: any) => val ? new Date(val).toISOString() : null,
      completed_on: (val: any) => val ? new Date(val).toISOString() : null,
      daily_rate: (val: any) => {
        if (!val) return null;
        const match = String(val).match(/[\d.]+/);
        return match ? parseFloat(match[0]) : null;
      },
      total_amount: (val: any) => val ? parseFloat(val) : null,
      invoice_amount: (val: any) => val ? parseFloat(val) : null,
      deposit: (val: any) => val ? parseFloat(val) : null,
      security_deposit: (val: any) => val ? parseFloat(val) : null,
      paid_amount: (val: any) => val ? parseFloat(val) : null,
      paid: (val: any) => val ? parseFloat(val) : null,
      status: (val: any) => {
        if (!val) return 'active';
        const normalized = String(val).toLowerCase().trim();
        if (normalized.includes('active')) return 'active';
        if (normalized.includes('completed') || normalized.includes('closed')) return 'completed';
        if (normalized.includes('cancel')) return 'cancelled';
        if (normalized.includes('late') || normalized.includes('overdue')) return 'late';
        return 'active';
      },
    }
  },
  fines: {
    required: [], // Made all fields optional for smart import
    optional: ['vehicle_id', 'plate_number', 'authority', 'amount', 'fine_type', 'emirate', 'fine_number', 'location', 'description', 'violation_date', 'due_date', 'speed_limit', 'actual_speed', 'notes', 'status'],
    transformers: {
      amount: (val: any) => {
        if (!val) return 0;
        const cleaned = String(val).replace(/[^0-9.-]/g, '');
        return parseFloat(cleaned) || 0;
      },
      violation_date: (val: any) => val ? new Date(val).toISOString() : null,
      due_date: (val: any) => val ? new Date(val).toISOString() : null,
      speed_limit: (val: any) => val ? parseInt(val) : null,
      actual_speed: (val: any) => val ? parseInt(val) : null,
      fine_type: (val: any) => {
        if (!val) return 'other';
        const normalized = String(val).toLowerCase().trim();
        const typeMap: Record<string, string> = {
          'traffic': 'traffic',
          'salik': 'salik',
          'darb': 'darb',
          'parking': 'parking',
          'toll': 'salik',
          'speed': 'traffic',
          'red light': 'traffic',
          'redlight': 'traffic',
        };
        return typeMap[normalized] || 'other';
      },
      emirate: (val: any) => {
        if (!val) return 'dubai';
        const normalized = String(val).toLowerCase().trim().replace(/\s+/g, '_');
        const emirateMap: Record<string, string> = {
          'dubai': 'dubai',
          'dxb': 'dubai',
          'abu_dhabi': 'abu_dhabi',
          'abu dhabi': 'abu_dhabi',
          'abudhabi': 'abu_dhabi',
          'ad': 'abu_dhabi',
          'sharjah': 'sharjah',
          'shj': 'sharjah',
          'ajman': 'ajman',
          'rak': 'ras_al_khaimah',
          'ras_al_khaimah': 'ras_al_khaimah',
          'ras al khaimah': 'ras_al_khaimah',
          'fujairah': 'fujairah',
          'uaq': 'umm_al_quwain',
          'umm_al_quwain': 'umm_al_quwain',
          'umm al quwain': 'umm_al_quwain',
        };
        return emirateMap[normalized] || 'dubai';
      },
      status: (val: any) => {
        if (!val) return 'pending';
        const normalized = String(val).toLowerCase().trim();
        const statusMap: Record<string, string> = {
          'pending': 'pending',
          'paid': 'paid',
          'disputed': 'disputed',
          'waived': 'waived',
          'overdue': 'overdue',
          'unpaid': 'pending',
          'open': 'pending',
          'closed': 'paid',
        };
        return statusMap[normalized] || 'pending';
      },
    }
  },
  financial_transactions: {
    required: ['amount'],
    optional: ['rental_id', 'customer_id', 'payment_method', 'notes', 'created_by', 'created_at', 'customer_name', 'rental_number', 'vehicle_info', 'transaction_date', 'transaction_type', 'transaction_number', 'invoice_id', 'is_refund'],
    transformers: {
      amount: (val: any) => {
        if (!val) return 0;
        const cleaned = String(val).replace(/[^0-9.-]/g, '');
        return parseFloat(cleaned) || 0;
      },
      created_at: (val: any) => val ? new Date(val).toISOString() : null,
      transaction_date: (val: any) => val ? new Date(val).toISOString() : null,
      is_refund: (val: any) => val === 'true' || val === '1' || val === true || String(val).toLowerCase() === 'yes',
      transaction_type: (val: any) => {
        if (!val) return 'payment';
        const normalized = String(val).toLowerCase().trim();
        if (normalized.includes('refund')) return 'refund';
        if (normalized.includes('hold') || normalized.includes('deposit')) return 'hold';
        if (normalized.includes('invoice')) return 'invoice';
        return 'payment';
      },
    }
  },
  staff: {
    required: [],
    optional: ['id', 'name_english', 'name_arabic', 'nationality', 'category', 'status'],
    transformers: {}
  },
  orders: {
    required: [],
    optional: ['id', 'name', 'mobile', 'plate_no', 'make_model', 'daily_rate', 'amount', 'status', 'salesman', 'order_type', 'invoice_amount', 'discount', 'paid', 'remaining', 'advance_payment', 'security_deposit', 'expiry_date', 'reference', 'nationality', 'order_open_time', 'expected_return_date', 'return_location', 'follow_up_date', 'completed_on', 'completed_by', 'date_added', 'author', 'recent_note', 'number_of_days'],
    transformers: {
      daily_rate: (val: any) => {
        if (!val) return null;
        // Handle "Weekly700.00" format - extract number
        const match = String(val).match(/[\d.]+/);
        return match ? parseFloat(match[0]) : null;
      },
      amount: (val: any) => val ? parseFloat(val) : null,
      invoice_amount: (val: any) => val ? parseFloat(val) : null,
      discount: (val: any) => val ? parseFloat(val) : null,
      paid: (val: any) => val ? parseFloat(val) : null,
      remaining: (val: any) => val ? parseFloat(val) : null,
      advance_payment: (val: any) => val ? parseFloat(val) : null,
      security_deposit: (val: any) => val ? parseFloat(val) : null,
      number_of_days: (val: any) => val ? parseInt(val) : null,
      order_open_time: (val: any) => val ? new Date(val).toISOString() : null,
      expected_return_date: (val: any) => val ? new Date(val).toISOString() : null,
      follow_up_date: (val: any) => val ? new Date(val).toISOString() : null,
      completed_on: (val: any) => val ? new Date(val).toISOString() : null,
      date_added: (val: any) => val ? new Date(val).toISOString() : null,
      expiry_date: (val: any) => val ? new Date(val).toISOString().split('T')[0] : null,
    }
  },
  invoices: {
    required: [],
    optional: ['id', 'name', 'mobile', 'amount', 'paid', 'remaining', 'invoice_status', 'salesman'],
    transformers: {
      amount: (val: any) => val ? parseFloat(val) : null,
      paid: (val: any) => val ? parseFloat(val) : null,
      remaining: (val: any) => val ? parseFloat(val) : null,
    }
  },
  branches: {
    required: ['name'],
    optional: ['name_ar', 'location', 'phone', 'email', 'is_active', 'monthly_fee', 'subscription_status'],
    transformers: {
      is_active: (val: any) => val === 'true' || val === '1' || val === true,
      monthly_fee: (val: any) => val ? parseFloat(val) : null,
    }
  },
  cashbox_transactions: {
    required: ['description'],
    optional: ['ref_id', 'direction', 'amount_in', 'amount_out', 'fees', 'payment_method', 'category', 'subcategory', 'transaction_date', 'date_added', 'author', 'notes', 'order_reference', 'customer_name', 'vehicle_info', 'net_amount'],
    transformers: {
      amount_in: (val: any) => {
        if (!val) return 0;
        const cleaned = String(val).replace(/[^0-9.-]/g, '');
        return parseFloat(cleaned) || 0;
      },
      amount_out: (val: any) => {
        if (!val) return 0;
        const cleaned = String(val).replace(/[^0-9.-]/g, '').replace('-', '');
        return parseFloat(cleaned) || 0;
      },
      fees: (val: any) => {
        if (!val) return 0;
        const cleaned = String(val).replace(/[^0-9.-]/g, '').replace('-', '');
        return parseFloat(cleaned) || 0;
      },
      net_amount: (val: any) => {
        if (!val) return null;
        const cleaned = String(val).replace(/[^0-9.-]/g, '');
        return parseFloat(cleaned) || null;
      },
      transaction_date: (val: any) => val ? new Date(val).toISOString() : null,
      date_added: (val: any) => val ? new Date(val).toISOString() : null,
      direction: (val: any) => {
        if (!val) return null;
        const normalized = String(val).toLowerCase().trim();
        if (normalized.includes('cb+') || normalized.includes('in') || normalized === '+') return 'in';
        if (normalized.includes('cb-') || normalized.includes('out') || normalized === '-') return 'out';
        return normalized;
      },
      author: (val: any) => val ? String(val).trim() : null,
      category: (val: any) => {
        if (!val) return null;
        const normalized = String(val).toLowerCase().trim();
        // Normalize petty cash variations
        if (normalized.includes('petty') || normalized.includes('petty cash') || normalized.includes('pettycash')) {
          return 'petty_cash';
        }
        return String(val).trim();
      },
    }
  },
  vehicle_maintenance: {
    required: [],
    optional: ['vehicle_id', 'odometer_reading', 'note', 'status_change', 'log_date', 'created_by', 'battery', 'battery_warranty', 'brake_disc_skimming', 'brake_pads', 'comprehensive_inspection', 'engine_oil', 'engine_oil_filter', 'engine_spark_plugs', 'glass_wiper', 'internal_external_polish', 'manual_car_wash', 'mechanical_electrical_faults', 'transmission_oil', 'tyres', 'wheels_alignment'],
    transformers: {
      odometer_reading: (val: any) => val ? parseInt(String(val).replace(/[^0-9]/g, '')) : null,
      log_date: (val: any) => val ? new Date(val).toISOString() : new Date().toISOString(),
    }
  },
  blacklists: {
    required: [],
    optional: ['type', 'name', 'passport', 'driving_license', 'identity_card', 'reason', 'source', 'status', 'date_added', 'author'],
    transformers: {
      date_added: (val: any) => val ? new Date(val).toISOString() : new Date().toISOString(),
      status: (val: any) => {
        if (!val) return 'active';
        const normalized = String(val).toLowerCase().trim();
        if (normalized.includes('active') || normalized.includes('pending') || normalized.includes('blocked')) return 'active';
        if (normalized.includes('inactive') || normalized.includes('solved') || normalized.includes('resolved')) return 'inactive';
        return 'active';
      },
    }
  }
};

async function fixDataWithAI(data: any[], entityType: string, errors: any[], headers: string[]): Promise<any[]> {
  const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
  if (!LOVABLE_API_KEY) {
    console.log('No AI key, skipping AI fixes');
    return data;
  }

  try {
    const problemRows = errors.map(err => ({
      row: err.row,
      error: err.error,
      data: err.data
    }));

    const systemPrompt = `You are a data validation expert. Fix CSV import data for ${entityType}.

CRITICAL RULES:
1. Return ONLY valid JSON: { "fixes": [{ "row": number, "fixed": object, "changes": string }] }
2. For bank_transactions with missing amounts:
   - Check if there's a debit/credit column and use that value
   - Check if amount is in a different column (value, amt, transaction_amount)
   - Look for numeric values in the description
   - If truly no amount info exists, skip that row (don't add to fixes)
3. Other fixes:
   - Invalid dates: convert to ISO format (YYYY-MM-DDTHH:mm:ss.sssZ)
   - Invalid numbers: extract numeric values, remove currency symbols/commas
   - Empty descriptions: use "Transaction" as default
   - Missing dates: use current date
4. ONLY include rows in fixes array that you can actually fix
5. Preserve all original fields`;

    const userPrompt = `CSV Headers: ${headers.join(', ')}

Fix these ${entityType} rows (ONLY return fixes for rows you can actually fix):
${JSON.stringify(problemRows.slice(0, 50), null, 2)}

Remember: If a row has no amount data anywhere, DON'T include it in fixes.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      console.error('AI fix failed:', response.status);
      return data;
    }

    const aiResponse = await response.json();
    let content = aiResponse.choices[0].message.content;
    
    // Extract JSON from markdown
    if (content.includes("```json")) {
      content = content.split("```json")[1].split("```")[0].trim();
    } else if (content.includes("```")) {
      content = content.split("```")[1].split("```")[0].trim();
    }
    
    const result = JSON.parse(content);
    
    // Apply fixes to data
    const fixedData = [...data];
    if (result.fixes && Array.isArray(result.fixes)) {
      for (const fix of result.fixes) {
        const rowIndex = fix.row - 2; // Adjust for 0-index and header
        if (rowIndex >= 0 && rowIndex < fixedData.length && fix.fixed) {
          fixedData[rowIndex] = { ...fixedData[rowIndex], ...fix.fixed };
          console.log(`AI fixed row ${fix.row}: ${fix.changes}`);
        }
      }
    }
    
    return fixedData;
  } catch (error) {
    console.error('AI fix error:', error);
    return data;
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const formData = await req.formData();
    const file = formData.get('file') as File;
    const entityType = formData.get('entity_type') as string;
    const accountId = formData.get('account_id') as string | null;
    const userId = formData.get('user_id') as string;
    const useAiFix = formData.get('use_ai_fix') === 'true';
    const useStaging = formData.get('use_staging') === 'true';

    if (!file || !entityType) {
      throw new Error('Missing file or entity_type');
    }

    console.log(`Processing import for ${entityType}, file: ${file.name}, staging: ${useStaging}`);

    // Get entity mapping
    const mapping = entityMappings[entityType];
    if (!mapping) {
      throw new Error(`Unsupported entity type: ${entityType}`);
    }

    // Parse file based on extension
    const fileBuffer = await file.arrayBuffer();
    let data: any[] = [];
    let csvHeaders: string[] = [];
    
    if (file.name.endsWith('.csv')) {
    // Parse CSV
      const text = new TextDecoder().decode(fileBuffer);
      const lines = text.split('\n').filter(l => l.trim());
      if (lines.length === 0) {
        throw new Error('File is empty');
      }
      
      // Smart header normalization with entity-specific legacy column support
      const normalizeHeader = (header: string, entityType: string): string => {
        // Remove quotes, trim, lowercase, and clean up special characters
        const normalized = header.trim().toLowerCase()
          .replace(/\s+/g, '_')
          .replace(/['"]/g, '')
          .replace(/[()]/g, '')
          .replace(/-/g, '_')
          .replace(/__+/g, '_')
          .replace(/^_|_$/g, '');
        
        // Entity-specific mappings that should NOT be applied globally
        // Orders entity keeps its native field names
        const ordersExclusions = ['name', 'plate_no', 'mobile', 'nationality', 'status', 'amount', 'paid', 'remaining'];
        
        // Skip mapping for orders entity's native fields
        if (entityType === 'orders' && ordersExclusions.includes(normalized)) {
          console.log(`Orders entity: keeping native field "${normalized}"`);
          return normalized;
        }
        
        // Comprehensive mapping of legacy column names to standard field names
        const headerMappings: Record<string, string> = {
          // Transaction fields
          'value': 'amount',
          'amt': 'amount',
          'transaction_amount': 'amount',
          'trans_amount': 'amount',
          'debit': 'amount_out',
          'credit': 'amount_in',
          'amount_in_': 'amount_in',
          'amount_out_': 'amount_out',
          'balance': 'balance_after',
          'closing_balance': 'balance_after',
          'running_balance': 'balance_after',
          'date': 'transaction_date',
          'trans_date': 'transaction_date',
          'transaction_dt': 'transaction_date',
          'txn_date': 'transaction_date',
          'value_date': 'transaction_date',
          'posting_date': 'transaction_date',
          'desc': 'description',
          'details': 'description',
          'particulars': 'description',
          'narration': 'description',
          'remarks': 'description',
          'ref': 'reference_number',
          'reference': 'reference_number',
          'ref_no': 'reference_number',
          'txn_ref': 'reference_number',
          'merchant': 'merchant_name',
          'merchant_name': 'merchant_name',
          
          // Customer fields (NOT applied to orders)
          'name': 'name_en',
          'name_english': 'name_en',
          'name_arabic': 'name_ar',
          'customer_name': 'name_en',
          'fullname': 'name_en',
          'full_name': 'name_en',
          'full_name_english': 'name_en',
          'customer_full_name': 'name_en',
          'english_name': 'name_en',
          'arabic_name': 'name_ar',
          'email_address': 'email',
          'e_mail': 'email',
          'customer_email': 'email',
          'phone': 'mobile',
          'phone_number': 'mobile',
          'mobile_number': 'mobile',
          'contact': 'mobile',
          'contact_number': 'mobile',
          'cell': 'mobile',
          'telephone': 'mobile',
          'phone_primery': 'mobile',
          'phone_primary': 'mobile',
          'phone_secondary': 'mobile_secondary',
          'primary_phone': 'mobile',
          'secondary_phone': 'mobile_secondary',
          'emirates_id': 'emirates_id',
          'eid': 'emirates_id',
          'id_number': 'emirates_id',
          'national_id': 'emirates_id',
          'identity_card': 'emirates_id',
          'identity_card_number': 'emirates_id',
          'passport': 'passport_number',
          'passport_no': 'passport_number',
          'driving_license_number': 'driving_license',
          'license_number': 'driving_license',
          'dl': 'driving_license',
          'dl_number': 'driving_license',
          'license': 'driving_license',
          'license_expiry': 'license_expiry',
          'dl_expiry': 'license_expiry',
          'dob': 'date_of_birth',
          'birth_date': 'date_of_birth',
          'birthdate': 'date_of_birth',
          'profile_category': 'type',
          'customer_type': 'type',
          'category': 'type',
          
          // Vehicle fields (plate_no NOT applied to orders)
          'plate': 'plate_number',
          'plate_no': 'plate_number',
          'registration': 'plate_number',
          'reg_no': 'plate_number',
          'registration_number': 'plate_number',
          'vehicle_make': 'make',
          'manufacturer': 'make',
          'brand': 'make',
          'vehicle_model': 'model',
          'model_year': 'year',
          'manufacture_year': 'year',
          'yr': 'year',
          'colour': 'color',
          'vehicle_color': 'color',
          'chassis': 'chassis_number',
          'chassis_no': 'chassis_number',
          'fuel': 'fuel_type',
          'gearbox': 'transmission',
          'transmission_type': 'transmission',
          'rate_per_day': 'daily_rate',
          'rental_rate': 'daily_rate',
          'price': 'daily_rate',
          'km': 'mileage',
          'kilometers': 'mileage',
          'insurance_expiry': 'insurance_expiry_date',
          'insurance_exp': 'insurance_expiry_date',
          'mulkiya_expiry': 'license_expiry_date',
          'registration_expiry': 'license_expiry_date',
          'license_expiry_date': 'license_expiry_date',
          'location': 'current_location',
          'parking': 'current_location',
          'vehicle_category': 'categories',
          'latest_return_date': 'latest_return_date',
          
          // Order fields
          'order_type': 'order_type',
          'daily_rate': 'daily_rate',
          'invoice_amount': 'invoice_amount',
          'discount': 'discount',
          'advance_payment': 'advance_payment',
          'security_deposit': 'security_deposit',
          'expiry_date': 'expiry_date',
          'make_model': 'make_model',
          'make/model': 'make_model',
          'order_open_time': 'order_open_time',
          'expected_return_date': 'expected_return_date',
          'return_location': 'return_location',
          'follow_up_date': 'follow_up_date',
          'followup_date': 'follow_up_date',
          'completed_on': 'completed_on',
          'completed_by': 'completed_by',
          'date_added': 'date_added',
          'author': 'author',
          'recent_note': 'recent_note',
          'number_of_days': 'number_of_days',
          'no_of_days': 'number_of_days',
          'days': 'number_of_days',
          'salesman': 'salesman',
          'sales_person': 'salesman',
          'agent': 'salesman',
          
          // Rental fields
          'contract_number': 'rental_number',
          'contract_no': 'rental_number',
          'rental_no': 'rental_number',
          'booking_number': 'rental_number',
          'reservation_number': 'rental_number',
          'start_date': 'pickup_date',
          'pickup': 'pickup_date',
          'pick_up_date': 'pickup_date',
          'from_date': 'pickup_date',
          'end_date': 'expected_return',
          'return_date': 'expected_return',
          'dropoff_date': 'expected_return',
          'drop_off_date': 'expected_return',
          'to_date': 'expected_return',
          'total': 'total_amount',
          'grand_total': 'total_amount',
          'deposit_amount': 'deposit',
          'amount_paid': 'paid_amount',
          'payment': 'paid_amount',
          'booked_by': 'salesman',
          
          // Staff fields
          'staff_id': 'id',
          'employee_id': 'id',
          'emp_id': 'id',
          'department': 'category',
          'role': 'category',
          'position': 'category',
          'job': 'category',
          'nation': 'nationality',
          'country': 'nationality',
          
          // Fine fields
          'vehicle_plate': 'plate_number',
          'fine_amount': 'amount',
          'penalty': 'amount',
          'violation': 'fine_type',
          'offense': 'fine_type',
          'offence': 'fine_type',
          'offense_date': 'violation_date',
          'fine_date': 'violation_date',
          'ticket_number': 'fine_number',
          'ticket_no': 'fine_number',
          'fine_no': 'fine_number',
          'issuing_authority': 'authority',
          'issued_by': 'authority',
          'place': 'location',
          'violation_location': 'location',
          
          // Invoice fields
          'invoice_status': 'invoice_status',
          'due_date': 'due_date',
          'invoice_date': 'invoice_date',
          'vehicle_details': 'vehicle_details',
          'traffic_fines': 'traffic_fines',
          'taxable_amount': 'taxable_amount',
          'tax_amount': 'tax_amount',
          'remaining_rental': 'remaining_rental',
          
          // Branch fields
          'branch_name': 'name',
          'branch': 'name',
          'address': 'location',
          'active': 'is_active',
          
          // Cashbox fields (unique mappings only)
          '_': 'direction',
          'fees_': 'fees',
          
          // Payment/Financial transaction fields
          'payment_amount': 'amount',
          'paid_amount': 'amount',
          'payment_date': 'created_at',
          'pay_date': 'created_at',
          'transaction_date': 'created_at',
          'receipt_date': 'created_at',
          'payment_type': 'payment_method',
          'pay_method': 'payment_method',
          'mode_of_payment': 'payment_method',
          'payment_mode': 'payment_method',
          'received_by': 'created_by',
          'collected_by': 'created_by',
          'cashier': 'created_by',
          'receipt_no': 'notes',
          'receipt_number': 'notes',
          'contract_id': 'rental_id',
          'contract_reference': 'rental_number',
          'order_id': 'rental_id',
          'order_reference': 'rental_number',
          'client_name': 'customer_name',
          'payer_name': 'customer_name',
          'payer': 'customer_name',
          'vehicle': 'vehicle_info',
          'car': 'vehicle_info',
          'car_details': 'vehicle_info',
          
          // Petty cash / cashbox specific fields
          'petty_cash': 'category',
          'pettycash': 'category',
          'cash_type': 'category',
          'net': 'net_amount',
          'net_total': 'net_amount',
          'in': 'amount_in',
          'out': 'amount_out',
          'cash_in': 'amount_in',
          'cash_out': 'amount_out',
          'income': 'amount_in',
          'expense': 'amount_out',
          'receipt': 'amount_in',
          
          // Vehicle maintenance fields (vehicle is already mapped above for vehicle_info, handled specially in processing)
          'odometer': 'odometer_reading',
          'battery_warranty': 'battery_warranty',
          'brake_disc_skimming': 'brake_disc_skimming',
          'brake_pads': 'brake_pads',
          'comprehensive_inspection': 'comprehensive_inspection',
          'engine_oil': 'engine_oil',
          'engine_oil_filter': 'engine_oil_filter',
          'engine_spark_plugs': 'engine_spark_plugs',
          'glass_wiper': 'glass_wiper',
          'internal__external_polish': 'internal_external_polish',
          'internal_external_polish': 'internal_external_polish',
          'manual_car_wash': 'manual_car_wash',
          'mechanical__electrical_faults': 'mechanical_electrical_faults',
          'mechanical_electrical_faults': 'mechanical_electrical_faults',
          'transmission_oil': 'transmission_oil',
          'tyers': 'tyres',
          'tyres': 'tyres',
          'wheels_balancing__wheels_alignment': 'wheels_alignment',
          'wheels_balancing_wheels_alignment': 'wheels_alignment',
          'current_status': 'status_change',
        };
        
        const mapped = headerMappings[normalized] || normalized;
        if (mapped !== normalized) {
          console.log(`Header mapped: "${header}" -> "${normalized}" -> "${mapped}"`);
        }
        return mapped;
      };
      
      csvHeaders = lines[0].split(',').map(h => normalizeHeader(h, entityType));
      
      data = lines.slice(1).map(line => {
        // Handle quoted values and commas within quotes
        const values: string[] = [];
        let current = '';
        let inQuotes = false;
        
        for (let i = 0; i < line.length; i++) {
          const char = line[i];
          if (char === '"') {
            inQuotes = !inQuotes;
          } else if (char === ',' && !inQuotes) {
            values.push(current.trim());
            current = '';
          } else {
            current += char;
          }
        }
        values.push(current.trim()); // Add last value
        
        const row: any = {};
        csvHeaders.forEach((header, i) => {
          const value = values[i]?.replace(/^["']|["']$/g, '') || null;
          row[header] = value;
        });
        return row;
      }).filter(row => Object.values(row).some(v => v)); // Filter empty rows
    } else if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
      throw new Error('Excel files are not supported yet. Please convert to CSV format.');
    } else {
      throw new Error('Unsupported file format. Please use CSV files.');
    }

    console.log(`Parsed ${data.length} rows`);
    console.log(`Headers found:`, csvHeaders);
    console.log(`Sample row:`, data[0]);

    // First pass: collect validation errors
    const validationErrors: any[] = [];
    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      const rowNumber = i + 2;
      
      // Special handling for bank_transactions - amount can be calculated
      let missingFields = mapping.required.filter(field => !row[field]);
      
      if (entityType === 'bank_transactions' && missingFields.includes('amount')) {
        // Check if we have amount_in or amount_out to calculate from
        if (row.amount_in || row.amount_out) {
          missingFields = missingFields.filter(f => f !== 'amount');
        }
      }
      
      if (missingFields.length > 0) {
        validationErrors.push({
          row: rowNumber,
          error: `Missing required fields: ${missingFields.join(', ')}`,
          data: row
        });
      }
    }

    // Use AI to fix errors if requested and errors exist
    let processedData = data;
    let aiFixesApplied = 0;
    if (useAiFix && validationErrors.length > 0 && validationErrors.length < data.length) {
      console.log(`Attempting AI fix for ${validationErrors.length} problematic rows`);
      processedData = await fixDataWithAI(data, entityType, validationErrors, csvHeaders);
      aiFixesApplied = validationErrors.length;
    }

    // Determine target table (staging or production)
    const targetTable = useStaging 
      ? entityToStagingTable[entityType] 
      : entityToTable[entityType] || entityType;

    // If using staging, clear existing staging data for this entity first
    if (useStaging) {
      const stagingTable = entityToStagingTable[entityType];
      if (stagingTable) {
        // Use raw SQL via RPC to truncate staging table
        console.log(`Clearing staging table: ${stagingTable}`);
        const { error: truncateError } = await supabase.rpc('truncate_staging_table', {
          table_name: stagingTable
        });
        if (truncateError) {
          console.log(`Note: Could not clear staging table (may not exist or no function): ${truncateError.message}`);
        }
      }
    }

    // Second pass: validate and prepare data for batch insert
    const errors: any[] = [];
    const validRows: any[] = [];
    const rowIndices: number[] = [];

    for (let i = 0; i < processedData.length; i++) {
      const row = processedData[i];
      const rowNumber = i + 2;

      try {
        // Re-check required fields after AI fix
        const missingFields = mapping.required.filter(field => !row[field]);
        if (missingFields.length > 0) {
          throw new Error(`Missing required fields: ${missingFields.join(', ')}`);
        }

        // Build insert object
        const insertData: any = {};
        
        // Add all fields (required + optional)
        [...mapping.required, ...mapping.optional].forEach(field => {
          if (row[field] !== undefined && row[field] !== null && row[field] !== '') {
            // Apply transformer if exists
            if (mapping.transformers && mapping.transformers[field]) {
              insertData[field] = mapping.transformers[field](row[field]);
            } else {
              insertData[field] = row[field];
            }
          }
        });

        // Calculate amount from amount_in/amount_out if not provided directly
        if (entityType === 'bank_transactions') {
          if (!insertData.amount) {
            const amountIn = parseFloat(row.amount_in) || parseFloat(row['amount_in_+']) || 0;
            const amountOut = parseFloat(row.amount_out) || 0;
            insertData.amount = amountIn - amountOut;
          }
          // Remove fields that don't exist in the bank_transactions table
          delete insertData.amount_in;
          delete insertData.amount_out;
          delete insertData.fees;
          delete insertData.bank_account;
          delete insertData.payment_method;
          delete insertData.type;
          delete insertData.author;
          delete insertData.date_added;
          delete insertData.ref_id;
          delete insertData['+/'];
          delete insertData['amount_in_+'];
        }

        // Add account_id for bank_transactions
        if (entityType === 'bank_transactions' && accountId) {
          insertData.account_id = accountId;
        }

        // Auto-detect company type from file name for customers
        if (entityType === 'customers') {
          // If file name contains 'compan', set type to company
          if (file.name.toLowerCase().includes('compan') && !insertData.type) {
            insertData.type = 'company';
          }
          // Default to 'individual' if no type specified
          if (!insertData.type) {
            insertData.type = 'individual';
          }
        }

        // Handle vehicles - map recent_note to notes and set default branch
        if (entityType === 'vehicles') {
          // Map recent_note to notes if notes not already set
          if (row.recent_note && !insertData.notes) {
            insertData.notes = row.recent_note;
          }
          // Assign to Head Office branch if no branch specified
          if (!insertData.branch_id) {
            insertData.branch_id = '125ad0dd-3e49-4d1a-8fa6-a8f957f6ea5f';
          }
        }

        // Handle fines - auto-generate missing required fields
        if (entityType === 'fines') {
          // Generate vehicle_id if missing (use a placeholder UUID format)
          if (!insertData.vehicle_id) {
            // Try to find plate_number to create a pseudo vehicle_id
            insertData.vehicle_id = `IMPORT-${Date.now()}-${i}`;
          }
          
          // Use plate_number from row or generate one
          if (!insertData.plate_number) {
            insertData.plate_number = row.plate || row.vehicle || row.vehicle_plate || row.car || `UNKNOWN-${i}`;
          }
          
          // Default authority based on emirate or use generic
          if (!insertData.authority) {
            const emirateAuthorities: Record<string, string> = {
              'dubai': 'Dubai Police',
              'abu_dhabi': 'Abu Dhabi Police',
              'sharjah': 'Sharjah Police',
              'ajman': 'Ajman Police',
              'ras_al_khaimah': 'RAK Police',
              'fujairah': 'Fujairah Police',
              'umm_al_quwain': 'UAQ Police',
            };
            const emirate = insertData.emirate || 'dubai';
            insertData.authority = emirateAuthorities[emirate] || 'Traffic Police';
          }
          
          // Default amount to 0 if missing
          if (!insertData.amount && insertData.amount !== 0) {
            insertData.amount = 0;
          }
          
          // Apply transformers for fine_type and emirate if not already applied
          if (!insertData.fine_type) {
            // Try to detect from description or other fields
            const desc = (row.description || row.type || row.violation || '').toLowerCase();
            if (desc.includes('speed')) insertData.fine_type = 'traffic';
            else if (desc.includes('salik') || desc.includes('toll')) insertData.fine_type = 'salik';
            else if (desc.includes('darb')) insertData.fine_type = 'darb';
            else if (desc.includes('parking')) insertData.fine_type = 'parking';
            else insertData.fine_type = 'other';
          }
          
          // Default emirate to dubai
          if (!insertData.emirate) {
            insertData.emirate = 'dubai';
          }
          
          // Default status to pending
          if (!insertData.status) {
            insertData.status = 'pending';
          }
          
          // Combine extra info into notes
          const notesParts: string[] = [];
          if (row.remarks) notesParts.push(row.remarks);
          if (row.comment) notesParts.push(row.comment);
          if (row.info) notesParts.push(row.info);
          if (notesParts.length > 0 && !insertData.notes) {
            insertData.notes = notesParts.join('; ');
          }
        }

        // Handle '#' column mapping based on entity type
        if (row['#']) {
          if (['orders', 'invoices', 'staff'].includes(entityType)) {
            // For orders/invoices/staff, '#' is the ID
            insertData.id = row['#'];
          } else if (entityType === 'customers') {
            // For customers, '#' is the ref_id
            insertData.ref_id = row['#'];
          }
        }

        // Handle vehicle_maintenance - combine ALL extra fields into note + auto-detect category
        if (entityType === 'vehicle_maintenance') {
          // Valid columns in vehicle_maintenance_log table
          const validMaintenanceColumns = ['id', 'vehicle_id', 'log_date', 'odometer_reading', 'note', 'status_change', 'created_by', 'created_at', 'category'];
          
          // Category detection from CSV column headers
          const categoryKeywords: Record<string, string[]> = {
            'fuel': ['fuel', 'petrol', 'diesel', 'gas'],
            'oil_change': ['oil', 'engine_oil', 'engine oil'],
            'battery': ['battery'],
            'tyres': ['tyre', 'tire', 'tyres', 'tires'],
            'brakes': ['brake', 'break', 'brake_pads', 'brake pads'],
            'mechanical': ['mechanical', 'engine', 'transmission', 'gear', 'axle', 'shock', 'suspension'],
            'electrical': ['electrical', 'headlight', 'light', 'bulb', 'spark'],
            'glass': ['glass', 'wiper', 'windshield', 'window'],
            'transmission': ['transmission', 'gearbox'],
            'wheels': ['wheel', 'alignment', 'balancing'],
            'ac': ['ac', 'air_conditioning', 'air conditioning', 'cooling'],
            'filter': ['filter', 'air_filter', 'oil_filter'],
            'service': ['service', 'checkup', 'inspection', 'full car'],
          };
          
          // Get vehicle reference text (NOT a UUID - store in note instead)
          const vehicleRef = row.vehicle || row.vehicle_info || row['vehicle'] || '';
          
          // Build note from ALL fields that aren't valid database columns + detect category
          const extraFieldsForNote: string[] = [];
          const detectedCategories: string[] = [];
          const allRowKeys = Object.keys(row);
          
          for (const key of allRowKeys) {
            const normalizedKey = key.toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/__+/g, '_');
            const value = row[key];
            
            // Skip if empty value or if it's a valid column
            if (!value || String(value).trim() === '') continue;
            if (validMaintenanceColumns.includes(normalizedKey)) continue;
            if (['vehicle', 'vehicle_info', '#'].includes(normalizedKey)) continue;
            
            // Detect category from column name
            const keyLower = key.toLowerCase();
            for (const [category, keywords] of Object.entries(categoryKeywords)) {
              if (keywords.some(kw => keyLower.includes(kw))) {
                if (!detectedCategories.includes(category)) {
                  detectedCategories.push(category);
                }
                break;
              }
            }
            
            // Add to note with proper formatting
            const fieldName = key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
            extraFieldsForNote.push(`${fieldName}: ${value}`);
          }
          
          // Set category - use first detected or 'other'
          if (detectedCategories.length > 0) {
            // If multiple categories detected, prioritize or combine
            insertData.category = detectedCategories.length === 1 
              ? detectedCategories[0] 
              : detectedCategories.join(', ');
          } else {
            insertData.category = 'other';
          }
          
          // Combine vehicle reference + extra fields into note
          const noteParts: string[] = [];
          if (vehicleRef) noteParts.push(`Vehicle: ${vehicleRef}`);
          if (extraFieldsForNote.length > 0) noteParts.push(...extraFieldsForNote);
          if (noteParts.length > 0) {
            insertData.note = noteParts.join('; ');
          }
          
          // NEVER set vehicle_id from text - it must be a valid UUID or null
          delete insertData.vehicle_id;
          
          // Set status from current_status or status_change
          if (!insertData.status_change) {
            insertData.status_change = row.current_status || row.status_change || row.status || null;
          }
          
          // Set default log_date if not provided
          if (!insertData.log_date) {
            insertData.log_date = new Date().toISOString();
          }
          
          // SMART: Only keep valid columns, remove anything not in the schema
          // CRITICAL: Exclude vehicle_id since we can't resolve text to UUID
          const cleanedData: any = {};
          for (const col of validMaintenanceColumns) {
            if (col === 'vehicle_id') continue; // Skip - can't resolve text to UUID
            if (insertData[col] !== undefined) {
              cleanedData[col] = insertData[col];
            }
          }
          // Auto-generate ID if not present
          if (!cleanedData.id) {
            cleanedData.id = crypto.randomUUID();
          }
          // Clear and replace
          Object.keys(insertData).forEach(k => delete insertData[k]);
          Object.assign(insertData, cleanedData);
        }

        // Handle rentals - map order-style CSV to rentals table
        if (entityType === 'rentals') {
          // Map '#' to rental_number
          if (row['#'] && !insertData.rental_number) {
            insertData.rental_number = row['#'];
          }
          
          // Map order_open_time or date_added to pickup_date
          if (!insertData.pickup_date) {
            const pickupSource = row.order_open_time || row.date_added || row['Order Open Time'] || row['Date Added'];
            if (pickupSource) {
              try {
                insertData.pickup_date = new Date(pickupSource).toISOString();
              } catch (e) {
                insertData.pickup_date = new Date().toISOString();
              }
            }
          }
          
          // Map expected_return_date to expected_return
          if (!insertData.expected_return) {
            const expectedSource = row.expected_return_date || row['Expected Return Date'];
            if (expectedSource) {
              try {
                insertData.expected_return = new Date(expectedSource).toISOString();
              } catch (e) {
                // Default to 1 day from pickup
                const pickup = new Date(insertData.pickup_date || new Date());
                pickup.setDate(pickup.getDate() + 1);
                insertData.expected_return = pickup.toISOString();
              }
            }
          }
          
          // Map completed_on to return_date
          if (!insertData.return_date) {
            const completedSource = row.completed_on || row['Completed on'];
            if (completedSource) {
              try {
                insertData.return_date = new Date(completedSource).toISOString();
              } catch (e) {
                // Ignore invalid dates
              }
            }
          }
          
          // Map daily_rate - extract number from "Daily100.00" format
          if (!insertData.daily_rate && row['Daily Rate']) {
            const match = String(row['Daily Rate']).match(/[\d.]+/);
            insertData.daily_rate = match ? parseFloat(match[0]) : null;
          }
          
          // Map invoice_amount to total_amount
          if (!insertData.total_amount) {
            const totalSource = row.invoice_amount || row['Invoice Amount'];
            if (totalSource) {
              insertData.total_amount = parseFloat(totalSource) || 0;
            }
          }
          
          // Map paid to paid_amount
          if (!insertData.paid_amount) {
            const paidSource = row.paid || row['Paid'];
            if (paidSource) {
              insertData.paid_amount = parseFloat(paidSource) || 0;
            }
          }
          
          // Map security_deposit to deposit
          if (!insertData.deposit) {
            const depositSource = row.security_deposit || row['Security Deposit'];
            if (depositSource) {
              insertData.deposit = parseFloat(depositSource) || 0;
            }
          }
          
          // Map status
          if (!insertData.status) {
            const statusSource = row.status || row['Status'];
            if (statusSource) {
              const normalized = String(statusSource).toLowerCase().trim();
              if (normalized.includes('active')) insertData.status = 'active';
              else if (normalized.includes('completed') || normalized.includes('closed')) insertData.status = 'completed';
              else if (normalized.includes('cancel')) insertData.status = 'cancelled';
              else if (normalized.includes('late') || normalized.includes('overdue')) insertData.status = 'late';
              else insertData.status = 'active';
            } else {
              insertData.status = 'active';
            }
          }
          
          // Map salesman
          if (!insertData.salesman) {
            insertData.salesman = row.salesman || row['Salesman'] || row.author || row['Author'] || null;
          }
          
          // Map notes from recent_note
          if (!insertData.notes) {
            insertData.notes = row.recent_note || row['Recent Note'] || null;
          }
          
          // Store plate_no and customer info for later lookup (will be resolved in batch)
          insertData._plate_no = row.plate_no || row['Plate No'] || null;
          insertData._customer_name = row.name || row['Name'] || null;
          insertData._customer_mobile = row.mobile || row['Mobile'] || null;
          
          // Generate rental_number if not provided
          if (!insertData.rental_number) {
            insertData.rental_number = `RENTAL-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
          }
          
          // Ensure required dates have defaults
          if (!insertData.pickup_date) {
            insertData.pickup_date = new Date().toISOString();
          }
          if (!insertData.expected_return) {
            const pickup = new Date(insertData.pickup_date);
            pickup.setDate(pickup.getDate() + 1);
            insertData.expected_return = pickup.toISOString();
          }
          
          // Clean up non-schema fields before final insert
          const rentalFields = ['rental_number', 'pickup_date', 'expected_return', 'return_date', 'daily_rate', 'total_amount', 'deposit', 'paid_amount', 'status', 'notes', 'salesman', 'vehicle_id', 'customer_id', '_plate_no', '_customer_name', '_customer_mobile'];
          const cleanedRental: any = {};
          for (const field of rentalFields) {
            if (insertData[field] !== undefined) {
              cleanedRental[field] = insertData[field];
            }
          }
          Object.keys(insertData).forEach(k => delete insertData[k]);
          Object.assign(insertData, cleanedRental);
        }

        // Auto-generate ID for staff, orders, and invoices if not provided
        if (['staff', 'orders', 'invoices'].includes(entityType) && !insertData.id) {
          insertData.id = `${entityType.toUpperCase()}-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
        }

        validRows.push(insertData);
        rowIndices.push(rowNumber);
      } catch (error: any) {
        const errorMsg = error.message || 'Unknown error';
        errors.push({
          row: rowNumber,
          error: errorMsg,
          data: row
        });
      }
    }

    console.log(`Validated ${validRows.length} rows, ${errors.length} validation errors`);

    // For rentals, resolve vehicle_id and customer_id from plate_no and customer info
    if (entityType === 'rentals' && validRows.length > 0) {
      console.log('Resolving vehicle and customer IDs for rentals...');
      
      // Get unique plate numbers
      const plateNumbers = [...new Set(validRows.map(r => r._plate_no).filter(Boolean))];
      console.log(`Looking up ${plateNumbers.length} unique plate numbers`);
      
      // Batch lookup vehicles by plate number
      const vehicleMap: Record<string, string> = {};
      if (plateNumbers.length > 0) {
        const { data: vehicles } = await supabase
          .from('vehicles')
          .select('id, plate_number')
          .in('plate_number', plateNumbers);
        
        if (vehicles) {
          for (const v of vehicles) {
            vehicleMap[v.plate_number] = v.id;
          }
        }
        console.log(`Found ${Object.keys(vehicleMap).length} vehicles`);
      }
      
      // Get unique customer names/mobiles
      const customerMobiles = [...new Set(validRows.map(r => r._customer_mobile).filter(Boolean))];
      console.log(`Looking up ${customerMobiles.length} unique customer mobiles`);
      
      // Batch lookup customers by mobile
      const customerMap: Record<string, string> = {};
      if (customerMobiles.length > 0) {
        const { data: customers } = await supabase
          .from('customer_profiles')
          .select('id, mobile, name_en')
          .in('mobile', customerMobiles);
        
        if (customers) {
          for (const c of customers) {
            if (c.mobile) {
              customerMap[c.mobile] = c.id;
            }
          }
        }
        console.log(`Found ${Object.keys(customerMap).length} customers`);
      }
      
      // Apply lookups to valid rows and clean up temp fields
      for (const row of validRows) {
        if (row._plate_no && vehicleMap[row._plate_no]) {
          row.vehicle_id = vehicleMap[row._plate_no];
        }
        if (row._customer_mobile && customerMap[row._customer_mobile]) {
          row.customer_id = customerMap[row._customer_mobile];
        }
        // Remove temporary lookup fields
        delete row._plate_no;
        delete row._customer_name;
        delete row._customer_mobile;
      }
    }

    // Batch insert valid rows - use smaller batches for large imports to prevent timeout
    let successCount = 0;
    let failCount = errors.length;
    const BATCH_SIZE = validRows.length > 1000 ? 100 : 500; // Smaller batches for large imports

    console.log(`Starting insert of ${validRows.length} rows in batches of ${BATCH_SIZE}`);

    if (validRows.length > 0) {
      // Always insert directly to production for speed (skip staging for now)
      const actualTargetTable = entityToTable[entityType] || entityType;
      
      for (let i = 0; i < validRows.length; i += BATCH_SIZE) {
        const batch = validRows.slice(i, i + BATCH_SIZE);
        const batchStartIdx = i;
        const batchNum = Math.floor(i / BATCH_SIZE) + 1;
        const totalBatches = Math.ceil(validRows.length / BATCH_SIZE);
        
        try {
          if (entityType === 'customers') {
            // Use upsert for customers
            const { error: upsertError } = await supabase
              .from(actualTargetTable)
              .upsert(batch, { onConflict: 'ref_id', ignoreDuplicates: false });

            if (upsertError) {
              throw upsertError;
            }
            successCount += batch.length;
          } else if (entityType === 'orders' || entityType === 'invoices') {
            // Use upsert for orders and invoices (by id)
            const { error: upsertError } = await supabase
              .from(actualTargetTable)
              .upsert(batch, { onConflict: 'id', ignoreDuplicates: false });

            if (upsertError) {
              throw upsertError;
            }
            successCount += batch.length;
          } else if (entityType === 'vehicles') {
            // Use upsert for vehicles (by plate_number)
            const { error: upsertError } = await supabase
              .from(actualTargetTable)
              .upsert(batch, { onConflict: 'plate_number', ignoreDuplicates: false });

            if (upsertError) {
              throw upsertError;
            }
            successCount += batch.length;
          } else if (entityType === 'rentals') {
            // Use upsert for rentals (by rental_number)
            const { error: upsertError } = await supabase
              .from(actualTargetTable)
              .upsert(batch, { onConflict: 'rental_number', ignoreDuplicates: false });

            if (upsertError) {
              throw upsertError;
            }
            successCount += batch.length;
          } else {
            const { error: insertError } = await supabase
              .from(actualTargetTable)
              .insert(batch);

            if (insertError) {
              throw insertError;
            }
            successCount += batch.length;
          }
          console.log(`Batch ${batchNum}/${totalBatches}: Inserted ${batch.length} rows`);
        } catch (error: any) {
          console.error(`Batch ${batchNum} error:`, error.message);
          // Fall back to individual inserts for this batch
          for (let j = 0; j < batch.length; j++) {
            try {
              if (entityType === 'customers' && batch[j].ref_id) {
                const { error: upsertError } = await supabase
                  .from(actualTargetTable)
                  .upsert(batch[j], { onConflict: 'ref_id' });
                if (upsertError) throw upsertError;
              } else if ((entityType === 'orders' || entityType === 'invoices') && batch[j].id) {
                const { error: upsertError } = await supabase
                  .from(actualTargetTable)
                  .upsert(batch[j], { onConflict: 'id' });
                if (upsertError) throw upsertError;
              } else if (entityType === 'vehicles' && batch[j].plate_number) {
                const { error: upsertError } = await supabase
                  .from(actualTargetTable)
                  .upsert(batch[j], { onConflict: 'plate_number' });
                if (upsertError) throw upsertError;
              } else if (entityType === 'rentals' && batch[j].rental_number) {
                const { error: upsertError } = await supabase
                  .from(actualTargetTable)
                  .upsert(batch[j], { onConflict: 'rental_number' });
                if (upsertError) throw upsertError;
              } else {
                const { error: insertError } = await supabase
                  .from(actualTargetTable)
                  .insert(batch[j]);
                if (insertError) throw insertError;
              }
              successCount++;
            } catch (rowError: any) {
              failCount++;
              errors.push({
                row: rowIndices[batchStartIdx + j],
                error: rowError.message || 'Insert failed'
              });
            }
          }
        }
      }
    }

    // Create import log
    const { data: logData, error: logError } = await supabase
      .from('import_logs')
      .insert({
        user_id: userId,
        entity_type: entityType,
        file_name: file.name,
        file_path: `${userId}/${file.name}`,
        status: failCount === 0 ? 'completed' : 'completed_with_errors',
        total_rows: data.length,
        successful_rows: successCount,
        failed_rows: failCount,
        errors: errors.slice(0, 50), // Limit errors stored
        completed_at: new Date().toISOString()
      })
      .select()
      .single();

    console.log(`Import completed: ${successCount} successful, ${failCount} failed`);

    return new Response(
      JSON.stringify({
        success: true,
        total: data.length,
        successful: successCount,
        failed: failCount,
        errors: errors.slice(0, 10),
        log_id: logData?.id,
        ai_fixes_applied: useAiFix ? aiFixesApplied : 0,
        entity_type: entityType
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Import error:', error);
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Import failed'
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
