
import React, { createContext, useCallback, useContext, useState } from "react";
import { supabase } from "@/api/supabaseClient";

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [profile, setProfile] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [preferences, setPreferences] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("get-my-profile");
      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setProfile(data?.profile || null);
      setWallet(data?.wallet || null);
      setPreferences(data?.preferences || null);
      return data;
    } finally {
      setLoading(false);
    }
  }, []);

  const setWalletLocal = useCallback((value) => {
    if (value) setWallet(previous => ({ ...(previous || {}), ...value }));
  }, []);

  return (
    <AppContext.Provider value={{
      profile, wallet, preferences, loading, refresh,
      setWalletLocal, setProfile
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within AppProvider");
  return context;
}
