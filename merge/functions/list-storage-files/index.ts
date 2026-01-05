import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get bucket name from query params or body
    const url = new URL(req.url);
    let bucketName = url.searchParams.get('bucket');
    let path = url.searchParams.get('path') || '';
    let limit = parseInt(url.searchParams.get('limit') || '100');
    let offset = parseInt(url.searchParams.get('offset') || '0');

    // Also support POST with JSON body
    if (req.method === 'POST') {
      const body = await req.json();
      bucketName = body.bucket || bucketName;
      path = body.path || path;
      limit = body.limit || limit;
      offset = body.offset || offset;
    }

    if (!bucketName) {
      return new Response(
        JSON.stringify({ error: 'Bucket name is required. Use ?bucket=bucket-name or POST with { "bucket": "bucket-name" }' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Listing files in bucket: ${bucketName}, path: ${path || '/'}, limit: ${limit}, offset: ${offset}`);

    const { data: files, error } = await supabase.storage
      .from(bucketName)
      .list(path, {
        limit,
        offset,
        sortBy: { column: 'name', order: 'asc' },
      });

    if (error) {
      console.error('Error listing files:', error);
      return new Response(
        JSON.stringify({ error: error.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate public URLs for files in public buckets
    const filesWithUrls = files?.map(file => {
      if (file.id) {
        const filePath = path ? `${path}/${file.name}` : file.name;
        const { data: urlData } = supabase.storage.from(bucketName).getPublicUrl(filePath);
        return {
          ...file,
          publicUrl: urlData?.publicUrl || null
        };
      }
      return file;
    });

    console.log(`Found ${files?.length || 0} files/folders`);

    return new Response(
      JSON.stringify({ 
        bucket: bucketName,
        path: path || '/',
        files: filesWithUrls,
        count: filesWithUrls?.length || 0
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    console.error('Unexpected error:', err);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
