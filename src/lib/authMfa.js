
import { supabase } from "@/api/supabaseClient";

export async function loginWithMfa(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email, password
  });
  if (error) throw error;
  return data;
}

export async function continueMfa() {
  const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error) throw error;
  if (data.nextLevel === "aal2" && data.currentLevel !== "aal2") {
    throw new Error("Additional authentication is required.");
  }
  return data;
}

export async function loginWithSocial(provider, returnTo = window.location.origin) {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: returnTo }
  });
  if (error) throw error;
  return data;
}

export function loginWithGoogle(returnTo) {
  return loginWithSocial("google", returnTo);
}
