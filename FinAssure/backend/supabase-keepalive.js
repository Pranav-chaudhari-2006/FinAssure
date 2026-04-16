/**
 * FinAssure - Supabase Keepalive Script
 * Run this script manually (or via cron) to prevent Supabase free-tier
 * projects from being paused due to inactivity.
 *
 * Usage:
 *   node supabase-keepalive.js
 *
 * Or from the backend directory:
 *   npm run keepalive
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://nrgpyialgghlhxopndfj.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_SERVICE_KEY) {
  console.error('[KEEPALIVE] ❌ SUPABASE_SERVICE_ROLE_KEY not found in .env');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function keepAlive() {
  console.log('[KEEPALIVE] Pinging Supabase project to prevent pause...');
  console.log('[KEEPALIVE] Project URL:', SUPABASE_URL);
  console.log('[KEEPALIVE] Timestamp:', new Date().toISOString());

  try {
    // Strategy 1: Try inserting into the health_checks table
    const { data, error } = await supabase
      .from('app_health_checks')
      .insert([{ checked_at: new Date().toISOString(), status: 'keepalive-ping' }])
      .select();

    if (!error) {
      console.log('[KEEPALIVE] ✅ Successfully inserted health check record:', data);
      return;
    }

    // If table doesn't exist (42P01), try to create it
    if (error.code === '42P01') {
      console.log('[KEEPALIVE] Health checks table not found. Creating it now...');
      const { error: createError } = await supabase.rpc('exec_sql', {
        sql: `CREATE TABLE IF NOT EXISTS public.app_health_checks (
                id BIGSERIAL PRIMARY KEY,
                checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                status TEXT NOT NULL DEFAULT 'alive'
              );`
      });

      if (createError) {
        // If RPC doesn't exist, use a simpler query against existing tables
        console.warn('[KEEPALIVE] RPC not available, falling back to SELECT ping...');
        const { data: pingData, error: pingError } = await supabase
          .from('profiles')
          .select('id')
          .limit(1);

        if (pingError) {
          console.log('[KEEPALIVE] Trying expenses table...');
          const { data: expData, error: expError } = await supabase
            .from('expenses')
            .select('id')
            .limit(1);

          if (expError) {
            console.log('[KEEPALIVE] Trying reminders table...');
            const { data: remData, error: remError } = await supabase
              .from('reminders')
              .select('id')
              .limit(1);

            if (remError) {
              console.error('[KEEPALIVE] ❌ Could not ping any table:', remError.message);
            } else {
              console.log('[KEEPALIVE] ✅ Pinged reminders table. Project is ALIVE. Rows count:', remData?.length ?? 0);
            }
          } else {
            console.log('[KEEPALIVE] ✅ Pinged expenses table. Project is ALIVE. Rows count:', expData?.length ?? 0);
          }
        } else {
          console.log('[KEEPALIVE] ✅ Pinged profiles table. Project is ALIVE. Rows count:', pingData?.length ?? 0);
        }
      } else {
        console.log('[KEEPALIVE] ✅ Created health_checks table. Retrying insert...');
        const { data: retryData } = await supabase
          .from('app_health_checks')
          .insert([{ checked_at: new Date().toISOString(), status: 'keepalive-init' }])
          .select();
        console.log('[KEEPALIVE] ✅ Inserted keepalive record:', retryData);
      }
    } else {
      console.error('[KEEPALIVE] ❌ Unexpected error:', error.message);
    }
  } catch (err) {
    console.error('[KEEPALIVE] ❌ Network or connection error:', err.message);
    console.error('[KEEPALIVE] This may mean the Supabase project is already paused.');
    console.error('[KEEPALIVE] → Visit https://supabase.com/dashboard to restore it manually.');
  }
}

keepAlive();
