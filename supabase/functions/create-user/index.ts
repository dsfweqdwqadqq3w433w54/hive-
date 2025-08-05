// @ts-expect-error - Deno types not available
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
// @ts-expect-error - Deno types not available
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // @ts-expect-error - Deno types not available
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    )

    // @ts-expect-error - Deno types not available
    const { data, error } = await supabaseClient.auth.admin.createUser({
      email: 'admin@kumasihive.com',
      password: 'password',
      email_confirm: true,
      user_metadata: {
        name: 'Admin User',
        role: 'admin'
      }
    })

    // @ts-expect-error - Deno types not available
    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    // Create profile
    // @ts-expect-error - Deno types not available
    const { error: profileError } = await supabaseClient
      .from('profiles')
      .insert({
        user_id: data.user.id,
        full_name: 'Admin User',
        role: 'admin',
        email: 'admin@kumasihive.com'
      })

    if (profileError) {
      console.error('Profile creation error:', profileError)
    }

    return new Response(JSON.stringify({ success: true, user: data.user }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
}) 