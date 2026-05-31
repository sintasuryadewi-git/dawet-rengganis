import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read env variables manually
const envPath = path.resolve(__dirname, '../.env.local');
const envContent = fs.readFileSync(envPath, 'utf8');
const envVars = {};
envContent.split('\n').forEach(line => {
  if (line.includes('=')) {
    const [key, ...valParts] = line.split('=');
    const val = valParts.join('=').trim();
    envVars[key.trim()] = val;
  }
});

const supabaseUrl = envVars.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase environment variables!');
  process.exit(1);
}

console.log('Connecting to Supabase URL:', supabaseUrl);
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function debug() {
  const code = 'SINTA220';
  
  // 1. Fetch affiliate profile
  console.log('\n--- 1. Affiliates ---');
  const { data: affs, error: affErr } = await supabase
    .from('affiliates')
    .select('*')
    .eq('code', code);
  
  if (affErr) {
    console.error('Error fetching affiliates:', affErr);
  } else {
    console.log(JSON.stringify(affs, null, 2));
  }

  // 2. Fetch goals
  console.log('\n--- 2. Affiliate Goals ---');
  const { data: goals, error: goalErr } = await supabase
    .from('affiliate_goals')
    .select('*')
    .eq('affiliate_code', code);
  
  if (goalErr) {
    console.error('Error fetching affiliate_goals:', goalErr);
  } else {
    console.log(JSON.stringify(goals, null, 2));
  }

  // 3. Fetch clicks
  console.log('\n--- 3. Affiliate Clicks ---');
  const { data: clicks, error: clickErr } = await supabase
    .from('affiliate_clicks')
    .select('*')
    .eq('affiliate_code', code);
  
  if (clickErr) {
    console.error('Error fetching affiliate_clicks:', clickErr);
  } else {
    console.log(`Total clicks: ${clicks?.length || 0}`);
  }

  // 4. Fetch commissions
  console.log('\n--- 4. Affiliate Commissions ---');
  if (affs && affs.length > 0) {
    const { data: comms, error: commErr } = await supabase
      .from('affiliate_commissions')
      .select('*')
      .eq('affiliate_id', affs[0].id);
    
    if (commErr) {
      console.error('Error fetching affiliate_commissions:', commErr);
    } else {
      console.log(JSON.stringify(comms, null, 2));
    }
  }
}

debug();
