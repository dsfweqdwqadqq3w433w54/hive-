import { supabase } from '@/integrations/supabase/client';

export const fixUserProfile = async (userId: string) => {
  try {
    // First, check if profile exists
    const { data: existingProfile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (profileError && profileError.code === 'PGRST116') {
      // Profile doesn't exist, create one
      const { error: insertError } = await supabase
        .from('profiles')
        .insert({
          user_id: userId,
          full_name: 'Test User',
          role: 'employee'
        });

      if (insertError) {
        console.error('Failed to create profile:', insertError);
        return { success: false, error: insertError.message };
      }

      console.log('Created profile for user:', userId);
      return { success: true, message: 'Profile created successfully' };
    } else if (profileError) {
      console.error('Error checking profile:', profileError);
      return { success: false, error: profileError.message };
    } else {
      console.log('Profile already exists for user:', userId);
      return { success: true, message: 'Profile already exists' };
    }
  } catch (error) {
    console.error('Error fixing user profile:', error);
    return { success: false, error: 'Unknown error occurred' };
  }
};

export const checkAndFixCurrentUserProfile = async () => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return { success: false, error: 'No authenticated user' };
    }

    return await fixUserProfile(user.id);
  } catch (error) {
    console.error('Error checking current user profile:', error);
    return { success: false, error: 'Failed to check current user' };
  }
}; 