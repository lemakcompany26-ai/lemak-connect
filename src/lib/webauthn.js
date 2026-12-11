
import { supabase } from "@/api/supabaseClient";

export function biometricSupported() {
  return typeof window !== "undefined" &&
    !!window.PublicKeyCredential && !!navigator.credentials;
}

export async function platformAuthenticatorAvailable() {
  if (!biometricSupported()) return false;
  try {
    return await PublicKeyCredential
      .isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

function decode(value) {
  const raw = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}

function encode(value) {
  return btoa(String.fromCharCode(...new Uint8Array(value)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function invoke(action, extra = {}) {
  const { data, error } = await supabase.functions.invoke("manage-biometric", {
    body: { action, ...extra }
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data;
}

export async function createPlatformCredential(options) {
  const credential = await navigator.credentials.create({
    publicKey: {
      ...options,
      challenge: decode(options.challenge),
      user: { ...options.user, id: decode(options.user.id) },
      excludeCredentials: (options.excludeCredentials || [])
        .map(c => ({ ...c, id: decode(c.id) }))
    }
  });

  if (!credential) throw new Error("Biometric registration cancelled.");

  return {
    id: credential.id,
    rawId: encode(credential.rawId),
    type: credential.type,
    response: {
      clientDataJSON: encode(credential.response.clientDataJSON),
      attestationObject: encode(credential.response.attestationObject)
    }
  };
}

export async function requestBiometricApproval() {
  const begin = await invoke("assert_begin");
  if (!begin.options) throw new Error("Could not start biometric unlock.");

  const options = begin.options;
  const assertion = await navigator.credentials.get({
    publicKey: {
      ...options,
      challenge: decode(options.challenge),
      allowCredentials: (options.allowCredentials || [])
        .map(c => ({ ...c, id: decode(c.id) }))
    }
  });

  if (!assertion) throw new Error("Biometric verification cancelled.");

  const result = await invoke("assert_complete", {
    credential: {
      id: assertion.id,
      rawId: encode(assertion.rawId),
      type: assertion.type,
      response: {
        clientDataJSON: encode(assertion.response.clientDataJSON),
        authenticatorData: encode(assertion.response.authenticatorData),
        signature: encode(assertion.response.signature),
        userHandle: assertion.response.userHandle
          ? encode(assertion.response.userHandle) : null
      }
    }
  });

  if (!result.approvalToken) throw new Error("Biometric verification failed.");
  return result.approvalToken;
}
