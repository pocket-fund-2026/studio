import api from "@/lib/axiosInstance";

let publicUrl: string | null = null;

/** Where guests can reach this studio. On a laptop that's the tunnel URL, not localhost. */
export const shareOrigin = () => publicUrl ?? window.location.origin;

/** Socket.IO server: same origin when built for the local bundle, else VITE_API_SOCKET_URL. */
export const socketUrl = () => {
  const v = import.meta.env.VITE_API_SOCKET_URL;
  if (v === "same-origin") return window.location.origin;
  return v || "http://localhost:4000";
};

export const loadShareOrigin = () =>
  api
    .get("/auth/status")
    .then(({ data }) => {
      publicUrl = (data.data?.publicUrl as string | null)?.replace(/\/$/, "") ?? null;
    })
    .catch(() => undefined);
