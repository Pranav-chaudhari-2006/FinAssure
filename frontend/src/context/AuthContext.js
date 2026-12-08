import React, { createContext, useState, useContext, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const userRef = useRef(null);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // Define fetchProfile with useCallback to stabilize its identity
  const fetchProfile = useCallback(async (userId, sessionUser = null) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      // Use passed sessionUser or current user from session state as fallback
      // Note: In auth change events, it's safer to rely on the passed parameter
      const email = sessionUser?.email;

      if (data) {
        const nextUser = {
          ...data,
          email,
          id: userId,
          app_metadata: sessionUser?.app_metadata,
          identities: sessionUser?.identities
        };
        userRef.current = nextUser;
        setUser(nextUser);
      } else {
        // Fallback if no profile row exists yet
        if (sessionUser) {
          const fallbackUser = {
            ...sessionUser.user_metadata, // Try to get name from metadata
            id: userId,
            email: sessionUser.email,
            app_metadata: sessionUser.app_metadata,
            identities: sessionUser.identities
          };
          userRef.current = fallbackUser;
          setUser(fallbackUser);
        }
      }
    } catch (error) {
      console.error("Error fetching profile context", error);
      // Ensure we at least set the basic auth user if profile fetch failed
      if (sessionUser) {
        const fallbackUser = {
          ...sessionUser.user_metadata,
          id: userId,
          email: sessionUser.email,
          app_metadata: sessionUser.app_metadata,
          identities: sessionUser.identities
        };
        userRef.current = fallbackUser;
        setUser(fallbackUser);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    // 1. Get initial session
    supabase.auth.getSession()
      .then(({ data: { session } }) => {
        if (!mounted) return;
        setSession(session);
        if (session?.user) {
          fetchProfile(session.user.id, session.user);
        } else {
          setLoading(false);
        }
      })
      .catch((error) => {
        console.error("Error getting initial session", error);
        if (mounted) {
          setLoading(false);
        }
      });

    // 2. Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setSession(session);

      if (session?.user) {
        // Only show loading if there is no active user or the user ID actually changed
        // (prevents tab-switch blank screen wipes on TOKEN_REFRESHED)
        if (!userRef.current || userRef.current.id !== session.user.id) {
          setLoading(true);
        }
        // Pass the user object directly to avoid stale state issues
        fetchProfile(session.user.id, session.user);
      } else {
        userRef.current = null;
        setUser(null);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  // Method to manually refresh profile (e.g., after update)
  const refreshProfile = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      await fetchProfile(session.user.id, session.user);
    }
  };

  const logout = async () => {
    try {
      // 1. Optimistic Logout: Clear state immediately for UI response
      userRef.current = null;
      setSession(null);
      setUser(null);

      // 2. Clear persistence
      localStorage.removeItem('finassure_user');
      localStorage.removeItem('finassure_cache');
      localStorage.removeItem('token');
      sessionStorage.clear(); // Clear session storage as well

      // 3. Perform server-side signout
      await supabase.auth.signOut();
    } catch (error) {
      console.error("Logout error", error);
      // Even if server error, UI should remain logged out
      userRef.current = null;
      setSession(null);
      setUser(null);
    }
  };

  const value = {
    user,
    session,
    loading,
    refreshProfile,
    logout,
    isAuthenticated: !!session,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
