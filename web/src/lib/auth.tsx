import { useCallback, useSyncExternalStore } from "react";
import { setAuthToken } from "@/lib/authToken";

const KEY = "studio_token";

const subscribe = (cb: () => void) => {
  window.addEventListener("studio-auth", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("studio-auth", cb);
    window.removeEventListener("storage", cb);
  };
};
const read = () => localStorage.getItem(KEY);

/** Drop-in for the old Clerk hook: same fields the app already reads. */
export function useAuth() {
  const token = useSyncExternalStore(subscribe, read, () => null);
  const getToken = useCallback(async () => read(), []);
  let userId: string | null = null;
  try {
    userId = token ? JSON.parse(atob(token.split(".")[1] ?? "")).sub : null;
  } catch {
    /* malformed token: treated as signed out by the server */
  }
  return {
    userId,
    isLoaded: true,
    isSignedIn: !!token,
    getToken,
    signOut: () => setAuthToken(null),
  };
}
