import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import api from "@/lib/axiosInstance";
import { setAuthToken } from "@/lib/authToken";

type Result = { ok: true } | { ok: false; message: string };

async function submit(path: string, body: object): Promise<Result> {
  try {
    const { data } = await api.post(path, body);
    setAuthToken(data.data.token);
    return { ok: true };
  } catch (e: unknown) {
    const msg = (e as { response?: { data?: { message?: string } } }).response
      ?.data?.message;
    return { ok: false, message: msg || "Could not reach the server." };
  }
}

export function useAuth() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return {
    signIn: (email: string, password: string) =>
      submit("/auth/login", { email, password }),
    signUp: (email: string, password: string, name?: string) =>
      submit("/auth/signup", { email, password, name }),
    logout: () => {
      navigate("/login", { replace: true });
      queryClient.clear();
      setAuthToken(null);
    },
  };
}
