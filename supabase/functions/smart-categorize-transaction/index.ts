import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { transactions } = await req.json();
    console.log('Processing', transactions.length, 'transactions for categorization');

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Batch process transactions
    const results = [];
    
    for (const transaction of transactions) {
      try {
        // Build prompt for AI categorization
        const prompt = `Analyze this bank transaction and categorize it:
        
Description: ${transaction.description}
Amount: ${transaction.amount} AED
Date: ${transaction.transaction_date}

Categorize this transaction into one of these categories:
- Vehicle Expenses (fuel, maintenance, insurance, registration)
- Salaries & Wages
- Office Expenses (rent, utilities, supplies)
- Marketing & Advertising
- Professional Services (legal, accounting, consulting)
- Technology & Software
- Travel & Transportation
- Entertainment & Meals
- Bank Fees
- Taxes & Government Fees
- Vehicle Income (rental income)
- Other Income
- Other Expenses

Also provide:
1. A subcategory (more specific classification)
2. Merchant/vendor name if identifiable
3. Confidence score (0-100)
4. Any tags that would be useful

Respond ONLY with valid JSON in this exact format (no markdown, no explanation):
{
  "category": "category name",
  "subcategory": "subcategory name",
  "merchant": "merchant name or null",
  "confidence": 85,
  "tags": ["tag1", "tag2"]
}`;

        const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${LOVABLE_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "google/gemini-2.5-flash",
            messages: [
              { 
                role: "system", 
                content: "You are a financial categorization expert. Always respond with valid JSON only, no markdown formatting." 
              },
              { role: "user", content: prompt }
            ],
          }),
        });

        if (!aiResponse.ok) {
          const errorText = await aiResponse.text();
          console.error("AI API error:", aiResponse.status, errorText);
          
          if (aiResponse.status === 429) {
            results.push({ 
              id: transaction.id, 
              error: "Rate limit exceeded",
              category: "Uncategorized"
            });
            continue;
          }
          if (aiResponse.status === 402) {
            results.push({ 
              id: transaction.id, 
              error: "Payment required",
              category: "Uncategorized"
            });
            continue;
          }
          
          throw new Error(`AI API error: ${aiResponse.status}`);
        }

        const aiData = await aiResponse.json();
        let aiResult = aiData.choices[0].message.content;
        
        // Clean up markdown code blocks if present
        aiResult = aiResult.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        
        const categorization = JSON.parse(aiResult);
        console.log('Categorized transaction:', transaction.id, categorization);

        // Update transaction in database
        const { error: updateError } = await supabase
          .from('bank_transactions')
          .update({
            category: categorization.category,
            subcategory: categorization.subcategory,
            merchant_name: categorization.merchant,
            ai_confidence: categorization.confidence,
            is_categorized: true,
            tags: categorization.tags || [],
            updated_at: new Date().toISOString()
          })
          .eq('id', transaction.id);

        if (updateError) {
          console.error('Error updating transaction:', updateError);
          results.push({ id: transaction.id, error: updateError.message });
        } else {
          results.push({ 
            id: transaction.id, 
            success: true,
            ...categorization 
          });
        }

      } catch (error) {
        console.error('Error processing transaction:', transaction.id, error);
        results.push({ 
          id: transaction.id, 
          error: error instanceof Error ? error.message : 'Unknown error',
          category: "Uncategorized"
        });
      }
    }

    return new Response(
      JSON.stringify({ success: true, results }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Function error:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
