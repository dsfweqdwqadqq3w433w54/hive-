import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, Session, AuthError } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signUp: (email: string, password: string, name: string, role: string) => Promise<{ error: AuthError | null }>;
  signOut: () => Promise<void>;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Function to ensure user has a profile
  const ensureUserProfile = async (user: User) => {
    try {
      // Add timeout protection with longer timeout
      const timeoutPromise = new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('Profile check timeout')), 10000)
      );

      // Check if profile exists
      const profilePromise = supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      const { data: existingProfile, error: fetchError } = await Promise.race([profilePromise, timeoutPromise]);

      if (fetchError && fetchError.code === 'PGRST116') {
        // Profile doesn't exist, try to create one
        const { error: insertError } = await supabase
          .from('profiles')
          .insert({
            user_id: user.id,
            full_name: user.user_metadata?.name || user.email?.split('@')[0] || 'User',
            role: user.user_metadata?.role || 'employee',
            email: user.email
          });

        if (insertError) {
          console.error('Failed to create user profile:', insertError);
          // If we can't create the profile, the user might not exist in auth
          // Let's not keep trying to access this user
          return;
        } else {
          console.log('Created user profile for:', user.id);
        }
      } else if (fetchError) {
        console.error('Error checking user profile:', fetchError);
        // If there's an error accessing the profile, skip this user
        return;
      }
    } catch (error) {
      console.error('Error ensuring user profile:', error);
      // Don't throw the error, just log it and continue
    }
  };

  useEffect(() => {
    let mounted = true;
    const authTimeout: NodeJS.Timeout = setTimeout(() => {
      if (mounted && loading) {
        console.warn('Auth initialization timeout, setting loading to false');
        setLoading(false);
      }
    }, 15000); // Increased from 10 seconds to 15 seconds

    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted || isLoggingOut) return;
        
        console.log('Auth state change:', event, session?.user?.email);
        
        setSession(session);
        setUser(session?.user ?? null);
        
        // Ensure user has a profile when they sign in
        if (session?.user) {
          await ensureUserProfile(session.user);
        }
        
        if (mounted) {
          setLoading(false);
        }
      }
    );

    // Check for existing session with timeout
    const checkSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!mounted || isLoggingOut) return;
        
        setSession(session);
        setUser(session?.user ?? null);
        
        // Ensure user has a profile if session exists
        if (session?.user) {
          await ensureUserProfile(session.user);
        }
        
        if (mounted) {
          setLoading(false);
        }
      } catch (error) {
        console.error('Error checking session:', error);
        if (mounted) {
          setLoading(false);
        }
      }
    };

    checkSession();

    return () => {
      mounted = false;
      subscription.unsubscribe();
      clearTimeout(authTimeout);
    };
  }, [isLoggingOut, loading]);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error };
  };

  const signUp = async (email: string, password: string, name: string, role: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name,
          role
        }
      }
    });
    return { error };
  };

  const signOut = async () => {
    try {
      // Set flag to prevent automatic session restoration
      setIsLoggingOut(true);
      
      // Clear all local storage and session data
      localStorage.clear();
      sessionStorage.clear();
      
      // Immediately clear local state for faster response
      setUser(null);
      setSession(null);
      
      // Sign out from Supabase with proper cleanup
      const { error } = await supabase.auth.signOut({
        scope: 'global' // Sign out from all devices
      });
      
      if (error) {
        console.error('Sign out error:', error);
        // Even if there's an error, we've already cleared local state
      }
      
      // Force redirect to auth page and clear any cached data
      window.location.replace('/auth');
    } catch (error) {
      console.error('Unexpected sign out error:', error);
      // Ensure user is redirected even if there's an error
      window.location.replace('/auth');
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, signIn, signUp, signOut, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};