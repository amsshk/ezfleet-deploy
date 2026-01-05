import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface EntityPattern {
  type: string;
  label: string;
  requiredHeaders: string[];
  optionalHeaders: string[];
  legacyMappings: Record<string, string>;
}

// Comprehensive entity patterns with legacy column name support
const entityPatterns: EntityPattern[] = [
  {
    type: 'blacklists',
    label: 'Blacklists',
    requiredHeaders: [],
    optionalHeaders: ['type', 'name', 'passport', 'driving_license', 'identity_card', 'reason', 'source', 'status', 'date_added', 'author'],
    legacyMappings: {
      '#': 'id',
      'full name': 'name',
      'customer name': 'name',
      'passport number': 'passport',
      'passport no': 'passport',
      'license': 'driving_license',
      'license no': 'driving_license',
      'driving license': 'driving_license',
      'dl': 'driving_license',
      'id number': 'identity_card',
      'identity': 'identity_card',
      'emirates id': 'identity_card',
      'national id': 'identity_card',
      'eid': 'identity_card',
      'blacklist reason': 'reason',
      'block reason': 'reason',
      'blocked reason': 'reason',
      'date blocked': 'date_added',
      'blocked date': 'date_added',
      'created by': 'author',
      'blocked by': 'author',
      'updates': 'status',
    }
  },
  {
    type: 'orders',
    label: 'Orders',
    requiredHeaders: [],
    optionalHeaders: ['id', 'name', 'mobile', 'plate_no', 'make_model', 'daily_rate', 'amount', 'status', 'salesman', 'order_type', 'invoice_amount', 'discount', 'paid', 'remaining', 'advance_payment', 'security_deposit', 'expiry_date', 'reference', 'nationality', 'order_open_time', 'expected_return_date', 'return_location', 'follow_up_date', 'completed_on', 'completed_by', 'date_added', 'author', 'recent_note', 'number_of_days'],
    legacyMappings: {
      'order type': 'order_type',
      'daily rate': 'daily_rate',
      'invoice amount': 'invoice_amount',
      'advance payment': 'advance_payment',
      'security deposit': 'security_deposit',
      'expiry date': 'expiry_date',
      'plate no': 'plate_no',
      'make/model': 'make_model',
      'make model': 'make_model',
      'expected return date': 'expected_return_date',
      'return location': 'return_location',
      'follow-up date': 'follow_up_date',
      'followup date': 'follow_up_date',
      'completed on': 'completed_on',
      'completed by': 'completed_by',
      'date added': 'date_added',
      'recent note': 'recent_note',
      'number of days': 'number_of_days',
      'no of days': 'number_of_days',
      'days': 'number_of_days',
    }
  },
  {
    type: 'invoices',
    label: 'Invoices',
    requiredHeaders: [],
    optionalHeaders: ['id', 'name', 'mobile', 'amount', 'paid', 'remaining', 'invoice_status', 'salesman', 'description', 'due_date', 'invoice_date', 'vehicle_details', 'security_deposit', 'traffic_fines', 'taxable_amount', 'tax_amount', 'remaining_rental'],
    legacyMappings: {
      'invoice status': 'invoice_status',
      'due date': 'due_date',
      'invoice date': 'invoice_date',
      'vehicle details': 'vehicle_details',
      'security deposit': 'security_deposit',
      'traffic fines': 'traffic_fines',
      'taxable amount': 'taxable_amount',
      'tax amount': 'tax_amount',
      'remaining rental': 'remaining_rental',
    }
  },
  {
    type: 'bank_transactions',
    label: 'Bank Transactions',
    requiredHeaders: [],
    optionalHeaders: ['transaction_date', 'description', 'amount', 'balance_after', 'reference_number', 'category', 'balance', 'date', 'merchant', 'amount_in', 'amount_out', 'credit', 'debit', 'details', 'particulars', 'narration'],
    legacyMappings: {
      'transaction date': 'transaction_date',
      'trans date': 'transaction_date',
      'txn date': 'transaction_date',
      'value date': 'transaction_date',
      'posting date': 'transaction_date',
      'balance after': 'balance_after',
      'running balance': 'balance_after',
      'closing balance': 'balance_after',
      'reference number': 'reference_number',
      'ref no': 'reference_number',
      'ref': 'reference_number',
      'reference': 'reference_number',
      'txn ref': 'reference_number',
      'amount in': 'amount_in',
      'credit amount': 'amount_in',
      'credits': 'amount_in',
      'amount out': 'amount_out',
      'debit amount': 'amount_out',
      'debits': 'amount_out',
      'withdrawal': 'amount_out',
      'deposit': 'amount_in',
      'narration': 'description',
      'particulars': 'description',
      'details': 'description',
      'remarks': 'description',
      'merchant name': 'merchant_name',
    }
  },
  {
    type: 'vehicles',
    label: 'Vehicles',
    requiredHeaders: [],
    optionalHeaders: ['plate_number', 'make', 'model', 'year', 'color', 'vin', 'chassis_number', 'fuel_type', 'transmission', 'daily_rate', 'weekly_rate', 'monthly_rate', 'status', 'reference_number', 'mileage', 'odometer', 'seats', 'insurance_expiry_date', 'license_expiry_date', 'current_location', 'categories', 'notes'],
    legacyMappings: {
      'plate number': 'plate_number',
      'plate no': 'plate_number',
      'plate': 'plate_number',
      'registration': 'plate_number',
      'reg no': 'plate_number',
      'registration number': 'plate_number',
      'vehicle make': 'make',
      'manufacturer': 'make',
      'brand': 'make',
      'vehicle model': 'model',
      'model year': 'year',
      'manufacture year': 'year',
      'yr': 'year',
      'colour': 'color',
      'vehicle color': 'color',
      'chassis': 'chassis_number',
      'chassis no': 'chassis_number',
      'fuel': 'fuel_type',
      'fuel type': 'fuel_type',
      'gearbox': 'transmission',
      'transmission type': 'transmission',
      'daily rate': 'daily_rate',
      'daily': 'daily_rate',
      'rate per day': 'daily_rate',
      'rental rate': 'daily_rate',
      'price': 'daily_rate',
      'weekly rate': 'weekly_rate',
      'weekly': 'weekly_rate',
      'rate per week': 'weekly_rate',
      'monthly rate': 'monthly_rate',
      'monthly': 'monthly_rate',
      'rate per month': 'monthly_rate',
      'reference': 'reference_number',
      'ref': 'reference_number',
      'ref no': 'reference_number',
      'km': 'mileage',
      'kilometers': 'mileage',
      'insurance expiry': 'insurance_expiry_date',
      'insurance exp': 'insurance_expiry_date',
      'license expiry': 'license_expiry_date',
      'mulkiya expiry': 'license_expiry_date',
      'registration expiry': 'license_expiry_date',
      'location': 'current_location',
      'parking': 'current_location',
      'category': 'categories',
      'vehicle category': 'categories',
      'type': 'categories',
    }
  },
  {
    type: 'customers',
    label: 'Customer Profiles',
    requiredHeaders: [],
    optionalHeaders: ['name_en', 'name_ar', 'email', 'mobile', 'emirates_id', 'driving_license', 'nationality', 'gender', 'date_of_birth', 'license_expiry', 'type', 'ref_id', 'phone', 'full_name', 'customer_name'],
    legacyMappings: {
      'name': 'name_en',
      'full name': 'name_en',
      'fullname': 'name_en',
      'customer name': 'name_en',
      'name english': 'name_en',
      'name (english)': 'name_en',
      'english name': 'name_en',
      'name arabic': 'name_ar',
      'name (arabic)': 'name_ar',
      'arabic name': 'name_ar',
      'phone': 'mobile',
      'phone number': 'mobile',
      'mobile number': 'mobile',
      'contact': 'mobile',
      'contact number': 'mobile',
      'cell': 'mobile',
      'telephone': 'mobile',
      'email address': 'email',
      'e-mail': 'email',
      'e mail': 'email',
      'emirates id': 'emirates_id',
      'eid': 'emirates_id',
      'id number': 'emirates_id',
      'national id': 'emirates_id',
      'identity card': 'emirates_id',
      'identity card number': 'emirates_id',
      'id': 'emirates_id',
      'license': 'driving_license',
      'driving license': 'driving_license',
      'driving license number': 'driving_license',
      'dl number': 'driving_license',
      'dl': 'driving_license',
      'license number': 'driving_license',
      'dob': 'date_of_birth',
      'birth date': 'date_of_birth',
      'birthdate': 'date_of_birth',
      'date of birth': 'date_of_birth',
      'license expiry': 'license_expiry',
      'license exp': 'license_expiry',
      'dl expiry': 'license_expiry',
      'profile category': 'type',
      'customer type': 'type',
      'category': 'type',
      '#': 'ref_id',
      'ref': 'ref_id',
      'reference': 'ref_id',
      'customer id': 'ref_id',
      'cust id': 'ref_id',
    }
  },
  {
    type: 'rentals',
    label: 'Rental Contracts',
    requiredHeaders: [],
    optionalHeaders: ['rental_number', 'pickup_date', 'expected_return', 'vehicle_id', 'customer_id', 'daily_rate', 'total_amount', 'deposit', 'paid_amount', 'status', 'notes', 'salesman', 'return_date', 'plate_no', 'name', 'mobile', 'order_open_time', 'expected_return_date', 'completed_on', 'invoice_amount', 'paid', 'security_deposit', 'order_type', 'make_model', 'nationality'],
    legacyMappings: {
      '#': 'rental_number',
      'order type': 'order_type',
      'daily rate': 'daily_rate',
      'invoice amount': 'invoice_amount',
      'security deposit': 'security_deposit',
      'plate no': 'plate_no',
      'make/model': 'make_model',
      'make model': 'make_model',
      'expected return date': 'expected_return_date',
      'order open time': 'order_open_time',
      'completed on': 'completed_on',
      'date added': 'pickup_date',
      'recent note': 'notes',
      'contract number': 'rental_number',
      'contract no': 'rental_number',
      'rental no': 'rental_number',
      'booking number': 'rental_number',
      'reservation number': 'rental_number',
      'start date': 'pickup_date',
      'pickup': 'pickup_date',
      'pick up date': 'pickup_date',
      'from date': 'pickup_date',
      'end date': 'expected_return',
      'return date': 'expected_return',
      'dropoff date': 'expected_return',
      'drop off date': 'expected_return',
      'to date': 'expected_return',
      'vehicle': 'vehicle_id',
      'car': 'vehicle_id',
      'plate': 'plate_no',
      'customer': 'customer_id',
      'renter': 'customer_id',
      'rate': 'daily_rate',
      'total': 'total_amount',
      'total amount': 'total_amount',
      'grand total': 'total_amount',
      'deposit amount': 'deposit',
      'amount paid': 'paid_amount',
      'payment': 'paid_amount',
      'sales person': 'salesman',
      'agent': 'salesman',
      'booked by': 'salesman',
    }
  },
  {
    type: 'contracts',
    label: 'Rentals (Legacy)',
    requiredHeaders: [],
    optionalHeaders: ['rental_number', 'pickup_date', 'expected_return', 'vehicle_id', 'customer_id', 'daily_rate', 'total_amount', 'deposit', 'paid_amount', 'status', 'notes', 'salesman', 'return_date'],
    legacyMappings: {
      'contract number': 'rental_number',
      'contract no': 'rental_number',
      'rental no': 'rental_number',
      'booking number': 'rental_number',
      'reservation number': 'rental_number',
      'start date': 'pickup_date',
      'pickup': 'pickup_date',
      'pick up date': 'pickup_date',
      'from date': 'pickup_date',
      'end date': 'expected_return',
      'return date': 'expected_return',
      'dropoff date': 'expected_return',
      'drop off date': 'expected_return',
      'to date': 'expected_return',
      'expected return date': 'expected_return',
      'vehicle': 'vehicle_id',
      'car': 'vehicle_id',
      'plate': 'vehicle_id',
      'customer': 'customer_id',
      'renter': 'customer_id',
      'daily rate': 'daily_rate',
      'rate': 'daily_rate',
      'total': 'total_amount',
      'total amount': 'total_amount',
      'grand total': 'total_amount',
      'security deposit': 'deposit',
      'deposit amount': 'deposit',
      'paid': 'paid_amount',
      'amount paid': 'paid_amount',
      'payment': 'paid_amount',
      'sales person': 'salesman',
      'agent': 'salesman',
      'booked by': 'salesman',
    }
  },
  {
    type: 'fines',
    label: 'Fines',
    requiredHeaders: [],
    optionalHeaders: ['vehicle_id', 'plate_number', 'authority', 'amount', 'fine_type', 'emirate', 'violation_date', 'fine_number', 'status', 'location', 'description', 'due_date', 'speed_limit', 'actual_speed'],
    legacyMappings: {
      'plate': 'plate_number',
      'plate no': 'plate_number',
      'vehicle plate': 'plate_number',
      'registration': 'plate_number',
      'fine amount': 'amount',
      'penalty': 'amount',
      'violation': 'fine_type',
      'type': 'fine_type',
      'offense': 'fine_type',
      'offence': 'fine_type',
      'date': 'violation_date',
      'offense date': 'violation_date',
      'fine date': 'violation_date',
      'ticket number': 'fine_number',
      'ticket no': 'fine_number',
      'fine no': 'fine_number',
      'issuing authority': 'authority',
      'issued by': 'authority',
      'place': 'location',
      'violation location': 'location',
    }
  },
  {
    type: 'financial_transactions',
    label: 'Rental Payments',
    requiredHeaders: [],
    optionalHeaders: ['amount', 'rental_id', 'customer_id', 'payment_method', 'notes', 'created_by', 'created_at'],
    legacyMappings: {
      'payment amount': 'amount',
      'payment': 'amount',
      'rental': 'rental_id',
      'contract': 'rental_id',
      'booking': 'rental_id',
      'customer': 'customer_id',
      'method': 'payment_method',
      'payment type': 'payment_method',
      'pay method': 'payment_method',
      'remarks': 'notes',
      'comment': 'notes',
      'comments': 'notes',
      'collected by': 'created_by',
      'received by': 'created_by',
      'date': 'created_at',
      'payment date': 'created_at',
    }
  },
  {
    type: 'staff',
    label: 'Staff',
    requiredHeaders: [],
    optionalHeaders: ['id', 'name_english', 'name_arabic', 'nationality', 'category', 'status'],
    legacyMappings: {
      'staff id': 'id',
      'employee id': 'id',
      'emp id': 'id',
      'name': 'name_english',
      'full name': 'name_english',
      'english name': 'name_english',
      'name (english)': 'name_english',
      'arabic name': 'name_arabic',
      'name (arabic)': 'name_arabic',
      'nation': 'nationality',
      'country': 'nationality',
      'department': 'category',
      'role': 'category',
      'position': 'category',
      'job': 'category',
    }
  },
  {
    type: 'branches',
    label: 'Branches',
    requiredHeaders: [],
    optionalHeaders: ['name', 'name_ar', 'location', 'phone', 'email', 'is_active'],
    legacyMappings: {
      'branch name': 'name',
      'branch': 'name',
      'arabic name': 'name_ar',
      'name arabic': 'name_ar',
      'address': 'location',
      'telephone': 'phone',
      'contact': 'phone',
      'email address': 'email',
      'active': 'is_active',
      'status': 'is_active',
    }
  },
  {
    type: 'cashbox_transactions',
    label: 'Cashbox Transactions',
    requiredHeaders: [],
    optionalHeaders: ['ref_id', 'description', 'direction', 'amount_in', 'amount_out', 'fees', 'payment_method', 'category', 'transaction_date', 'date_added', 'author', 'order_reference', 'customer_name', 'vehicle_info'],
    legacyMappings: {
      '#': 'ref_id',
      '+/-': 'direction',
      'amount in (+)': 'amount_in',
      'amount in': 'amount_in',
      'amount out (-)': 'amount_out',
      'amount out': 'amount_out',
      'fees (-)': 'fees',
      'payment method': 'payment_method',
      'transaction date': 'transaction_date',
      'date added': 'date_added',
      'trans date': 'transaction_date',
      'txn date': 'transaction_date',
      'cb+': 'direction',
      'cb-': 'direction',
    }
  },
  {
    type: 'vehicle_maintenance',
    label: 'Vehicle Maintenance Log',
    requiredHeaders: [],
    optionalHeaders: ['vehicle', 'vehicle_id', 'odometer', 'odometer_reading', 'note', 'status', 'status_change', 'log_date', 'battery', 'battery_warranty', 'brake_disc_skimming', 'brake_pads', 'comprehensive_inspection', 'engine_oil', 'engine_oil_filter', 'engine_spark_plugs', 'glass_wiper', 'internal_external_polish', 'manual_car_wash', 'mechanical_electrical_faults', 'transmission_oil', 'tyres', 'tyers', 'wheels_balancing', 'wheels_alignment', 'current_status'],
    legacyMappings: {
      '#': 'ref_id',
      'vehicle': 'vehicle_id',
      'odometer': 'odometer_reading',
      'battery warranty': 'battery_warranty',
      'brake disc skimming': 'brake_disc_skimming',
      'brake pads': 'brake_pads',
      'comprehensive inspection': 'comprehensive_inspection',
      'engine oil': 'engine_oil',
      'engine oil filter': 'engine_oil_filter',
      'engine spark plugs': 'engine_spark_plugs',
      'glass wiper': 'glass_wiper',
      'internal  external polish': 'internal_external_polish',
      'internal & external polish': 'internal_external_polish',
      'manual car wash': 'manual_car_wash',
      'mechanical  electrical faults': 'mechanical_electrical_faults',
      'mechanical & electrical faults': 'mechanical_electrical_faults',
      'transmission oil': 'transmission_oil',
      'tyers': 'tyres',
      'wheels balancing  wheels alignment': 'wheels_alignment',
      'wheels balancing & wheels alignment': 'wheels_alignment',
      'current status': 'status_change',
      'status': 'status_change',
    }
  }
];

function normalizeHeader(header: string): string {
  // Clean the header: lowercase, trim, replace multiple spaces with single underscore
  const cleaned = header
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[^a-z0-9\s_-]/g, '');
  
  return cleaned;
}

function detectEntityType(headers: string[]): { type: string; label: string; confidence: number; columnMappings: Record<string, string> } | null {
  const normalizedHeaders = headers.map(h => normalizeHeader(h));
  let bestMatch: { type: string; label: string; confidence: number; columnMappings: Record<string, string> } | null = null;
  let highestScore = 0;

  console.log('Normalized headers:', normalizedHeaders);

  for (const pattern of entityPatterns) {
    let score = 0;
    let matchedColumns = 0;
    const columnMappings: Record<string, string> = {};

    // Check each header against pattern's optional headers and legacy mappings
    for (let i = 0; i < normalizedHeaders.length; i++) {
      const normalizedHeader = normalizedHeaders[i];
      const originalHeader = headers[i];

      // Check if header directly matches an optional header (with underscores replaced by spaces)
      const directMatch = pattern.optionalHeaders.find(opt => {
        const optNormalized = opt.replace(/_/g, ' ');
        return normalizedHeader === optNormalized || normalizedHeader === opt || normalizedHeader.replace(/\s+/g, '_') === opt;
      });

      if (directMatch) {
        columnMappings[originalHeader] = directMatch;
        score += 10;
        matchedColumns++;
        console.log(`Direct match: "${originalHeader}" -> "${directMatch}"`);
        continue;
      }

      // Check legacy mappings
      const legacyMatch = pattern.legacyMappings[normalizedHeader];
      if (legacyMatch) {
        columnMappings[originalHeader] = legacyMatch;
        score += 8;
        matchedColumns++;
        console.log(`Legacy match: "${originalHeader}" -> "${legacyMatch}"`);
        continue;
      }

      // Partial match - check if header contains any optional field name
      for (const opt of pattern.optionalHeaders) {
        if (normalizedHeader.includes(opt.replace(/_/g, ' ')) || normalizedHeader.includes(opt)) {
          columnMappings[originalHeader] = opt;
          score += 5;
          matchedColumns++;
          console.log(`Partial match: "${originalHeader}" -> "${opt}"`);
          break;
        }
      }
    }

    // Calculate confidence based on percentage of headers matched
    const confidence = headers.length > 0 ? (matchedColumns / headers.length) * 100 : 0;

    console.log(`Entity "${pattern.type}": score=${score}, matchedColumns=${matchedColumns}, confidence=${confidence.toFixed(1)}%`);

    // Need at least 2 matched columns and 20% confidence to consider
    if (matchedColumns >= 2 && confidence >= 20 && score > highestScore) {
      highestScore = score;
      bestMatch = {
        type: pattern.type,
        label: pattern.label,
        confidence: Math.min(confidence, 100),
        columnMappings
      };
    }
  }

  return bestMatch;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      throw new Error('No file provided');
    }

    console.log(`Analyzing file: ${file.name}`);

    const fileBuffer = await file.arrayBuffer();
    const text = new TextDecoder().decode(fileBuffer);
    const lines = text.split('\n').filter(l => l.trim());
    
    if (lines.length === 0) {
      throw new Error('File is empty');
    }

    // Detect delimiter
    const firstLine = lines[0];
    const commaCount = (firstLine.match(/,/g) || []).length;
    const semicolonCount = (firstLine.match(/;/g) || []).length;
    const tabCount = (firstLine.match(/\t/g) || []).length;
    
    let delimiter = ',';
    if (semicolonCount > commaCount && semicolonCount > tabCount) delimiter = ';';
    if (tabCount > commaCount && tabCount > semicolonCount) delimiter = '\t';

    // Parse headers with quote handling
    const headers = firstLine.split(delimiter).map(h => h.trim().replace(/^["']|["']$/g, ''));
    console.log('Detected headers:', headers);
    console.log('Using delimiter:', delimiter === '\t' ? 'TAB' : delimiter);

    const detection = detectEntityType(headers);

    if (!detection) {
      // If no match found, return with suggestions
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Could not automatically detect data type',
          headers: headers,
          suggestion: 'The columns in your file do not match any known data format. Please ensure your CSV has recognizable column headers.'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Detected entity type: ${detection.type} with ${detection.confidence.toFixed(1)}% confidence`);
    console.log('Column mappings:', detection.columnMappings);

    // Count data rows
    const dataRowCount = lines.length - 1;

    return new Response(
      JSON.stringify({
        success: true,
        entityType: detection.type,
        entityLabel: detection.label,
        confidence: Math.round(detection.confidence),
        headers: headers,
        columnMappings: detection.columnMappings,
        dataRowCount: dataRowCount,
        delimiter: delimiter
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Detection error:', error);
    return new Response(
      JSON.stringify({ 
        success: false,
        error: error.message || 'Failed to detect file type'
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
