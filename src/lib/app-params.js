
export const appParams = Object.freeze({
  appId: import.meta.env.VITE_SUPABASE_PROJECT_ID || "",
  appBaseUrl: import.meta.env.VITE_APP_URL || window.location.origin
});

export function getAppUrl(path = "/") {
  return new URL(path, appParams.appBaseUrl).toString();
}
