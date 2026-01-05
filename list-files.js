import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

// Resolve the current directory and load .env.local
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.join(__dirname, '.env.local');

// Load environment variables from .env.local
dotenv.config({ path: envPath });

// Get Supabase credentials from env
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// Confirm values are loaded
console.log('🔗 Supabase URL:', supabaseUrl);
console.log('🔑 Supabase Key:', supabaseAnonKey);

// Exit if any variable is missing
if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Supabase credentials missing. Check .env.local');
  process.exit(1);
}

// Create Supabase client
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function listFiles() {
  const { data, error } = await supabase.storage
    .from('data')
    .list('', { limit: 100 });  // Root folder listing

  if (error) {
    console.error('❌ Error listing files:', error.message);
    return;
  }

  if (!data || data.length === 0) {
    console.log('📁 No files found in the root of "data" bucket.');
    return;
  }

  console.log('📂 Files in "data" bucket (root):');
  data.forEach((file) => {
    console.log(`- ${file.name}`);
  });
}

listFiles();
