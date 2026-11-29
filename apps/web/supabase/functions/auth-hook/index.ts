import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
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
    // Create a Supabase client with the Auth context of the function
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    )

    // Get the user from the request
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser()

    if (userError || !user) {
      throw new Error('User not found')
    }

    // Extract user information
    const userEmail = user.email || ''
    const userId = user.id
    const userMetadata = user.user_metadata || {}
    const appMetadata = user.app_metadata || {}
    
    // Determine auth provider
    const authProvider = appMetadata.provider || 'email'
    
    // Extract full name from metadata
    let fullName = ''
    if (authProvider === 'google') {
      fullName = userMetadata.full_name || userMetadata.name || userEmail.split('@')[0]
    } else if (authProvider === 'facebook') {
      fullName = userMetadata.full_name || userMetadata.name || userEmail.split('@')[0]
    } else {
      // For email signup
      fullName = userMetadata.full_name || userEmail.split('@')[0]
    }
    
    // Extract avatar URL
    const avatarUrl = userMetadata.avatar_url || userMetadata.picture || null
    
    // Check if profile already exists
    const { data: existingProfile, error: fetchError } = await supabaseClient
      .from('profiles')
      .select('*')
      .eq('user_id', userId)
      .single()

    if (fetchError && fetchError.code !== 'PGRST116') {
      console.error('Error checking existing profile:', fetchError)
    }

    let profileData
    if (existingProfile) {
      // Update existing profile
      const { data, error } = await supabaseClient
        .from('profiles')
        .update({
          email: userEmail,
          full_name: fullName,
          avatar_url: avatarUrl,
          auth_provider: authProvider,
          email_verified: authProvider !== 'email' || user.email_confirmed_at !== null,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
        .select()
        .single()

      if (error) {
        console.error('Error updating profile:', error)
        throw error
      }
      
      profileData = data
    } else {
      // Create new profile
      const { data, error } = await supabaseClient
        .from('profiles')
        .insert({
          user_id: userId,
          email: userEmail,
          full_name: fullName,
          avatar_url: avatarUrl,
          auth_provider: authProvider,
          user_role: 'Buyer',
          email_verified: authProvider !== 'email' || user.email_confirmed_at !== null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (error) {
        console.error('Error creating profile:', error)
        throw error
      }
      
      profileData = data
    }

    console.log(`Profile ${existingProfile ? 'updated' : 'created'} successfully for user:`, userId)

    return new Response(
      JSON.stringify({ 
        success: true, 
        profile: profileData,
        message: `Profile ${existingProfile ? 'updated' : 'created'} successfully` 
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )

  } catch (error) {
    console.error('Auth hook error:', error)
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    )
  }
})
