
import { supabase } from "@/api/supabaseClient";

export class MfaError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
  get mustSignInAgain() {
    return this.status === 401;
  }
}

export async function signInToManageMfa(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email, password
  });
  if (error) throw error;
  return data;
}

export async function loadSignInOptions() {
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) throw error;
  return data;
}

export async function resumeMfa() {
  const { data, error } =
    await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error) throw error;
  return data;
}

export async function signInWithProvider(provider, returnTo, options = {}) {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: returnTo,
      queryParams: options.manage ? { prompt: "login" } : {}
    }
  });
  if (error) throw error;
  return data;
}

export function finishSignIn(accessToken, returnTo) {
  window.location.assign(returnTo || "/dashboard");
}
