// Supabase Edge Function: E-Way Bill / GSP Integration Proxy (Phase 5)
// Deploy with: supabase functions deploy eway-bill
// Configure secrets: supabase secrets set GSP_API_KEY=... GSP_CLIENT_ID=...

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { billNo, fromGstin, toGstin, totalValue, hsnCode, vehicleNo } = await req.json();
    const gspApiKey = Deno.env.get('GSP_API_KEY');

    if (!gspApiKey) {
      // Sandbox / Demo response when GSP credentials are not yet provisioned
      return new Response(
        JSON.stringify({
          mode: 'sandbox',
          eWayBillNo: `EWB-${Date.now().toString().slice(-12)}`,
          validUntil: new Date(Date.now() + 86400000 * 3).toISOString(),
          billNo,
          fromGstin,
          toGstin,
          totalValue,
          hsnCode,
          vehicleNo: vehicleNo || 'UP53-DEMO-0001',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    // Production GSP call placeholder (ClearTax / MasterGST / Cygnet)
    return new Response(
      JSON.stringify({ status: 'ready_for_gsp_endpoint', billNo }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
