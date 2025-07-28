import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Create admin client using service role key
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    console.log('Creating demo users...')

    // Create admin user
    const { data: adminUser, error: adminError } = await supabaseAdmin.auth.admin.createUser({
      email: 'admin@kumasihive.com',
      password: 'password',
      email_confirm: true,
      user_metadata: {
        name: 'Admin User',
        role: 'admin'
      }
    })

    if (adminError) {
      console.error('Admin user creation error:', adminError)
    } else {
      console.log('Admin user created:', adminUser.user?.email)
      
      // Create admin profile
      const { error: adminProfileError } = await supabaseAdmin
        .from('profiles')
        .upsert({
          user_id: adminUser.user.id,
          full_name: 'Admin User',
          role: 'admin'
        })
      
      if (adminProfileError) {
        console.error('Admin profile error:', adminProfileError)
      }
    }

    // Create employee user
    const { data: employeeUser, error: employeeError } = await supabaseAdmin.auth.admin.createUser({
      email: 'employee@kumasihive.com',
      password: 'password', 
      email_confirm: true,
      user_metadata: {
        name: 'Employee User',
        role: 'employee'
      }
    })

    if (employeeError) {
      console.error('Employee user creation error:', employeeError)
    } else {
      console.log('Employee user created:', employeeUser.user?.email)
      
      // Create employee profile
      const { error: employeeProfileError } = await supabaseAdmin
        .from('profiles')
        .upsert({
          user_id: employeeUser.user.id,
          full_name: 'Employee User', 
          role: 'employee'
        })
      
      if (employeeProfileError) {
        console.error('Employee profile error:', employeeProfileError)
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Demo users created successfully',
        adminError: adminError?.message,
        employeeError: employeeError?.message
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    )

  } catch (error) {
    console.error('Function error:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    )
  }
})