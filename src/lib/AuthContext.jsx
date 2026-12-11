
import React, {
  createContext, useContext, useState, useEffect, useCallback
} from "react";
import { supabase } from "@/api/supabaseClient";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState(null);

  const checkUserAuth = useCallback(async () => {
    try {
      const { data, error } = await supabase.auth.getUser();
      if (error) throw error;
      setUser(data.user || null);
      setAuthError(null);
      return data.user || null;
    } catch (error) {
      setUser(null);
      setAuthError(error.message);
      return null;
    } finally {
      setIsLoadingAuth(false);
    }
  }, []);

  const logout = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setUser(null);
    window.location.assign("/login");
  }, []);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setAuthError(error.message);
      setUser(data.session?.user || null);
      setIsLoadingAuth(false);
    });

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((_event, session) => {
        if (!active) return;
        setUser(session?.user || null);
        setIsLoadingAuth(false);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const value = {
    user,
    isAuthenticated: !!user,
    isLoadingAuth,
    isLoading: isLoadingAuth,
    authError,
    authChecked: !isLoadingAuth,
    isLoadingPublicSettings: false,
    appPublicSettings: null,
    logout,
    checkUserAuth,
    checkAppState: async () => true,
    navigateToLogin: () => window.location.assign("/login")
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}

export default AuthContext;
