import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/axiosInstance";
import { useAuth as useSession } from "@/lib/auth";
import { useAuth } from "@/hooks/useAuth";

const input =
  "h-10 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-foreground/30";

export default function LoginPage() {
  const { isSignedIn } = useSession();
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const status = useQuery({
    queryKey: ["auth-status"],
    queryFn: async () =>
      (await api.get("/auth/status")).data.data as { needsSetup: boolean },
    retry: false,
  });
  const setup = status.data?.needsSetup ?? false;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => setError(""), [email, password]);

  if (isSignedIn) return <Navigate to="/dashboard/home" replace />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = setup
      ? await signUp(email, password, name)
      : await signIn(email, password);
    setBusy(false);
    if (r.ok) navigate("/dashboard/home", { replace: true });
    else setError(r.message);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-6">
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-xl border border-border bg-primary p-6 space-y-4"
      >
        <div>
          <h1 className="font-bricolage text-2xl font-semibold tracking-tight">
            {setup ? "Create your studio" : "Welcome back"}
          </h1>
          <p className="text-sm text-fg-muted mt-1">
            {setup
              ? "This first account owns the studio."
              : "Sign in to your studio."}
          </p>
        </div>
        {status.isError && (
          <p className="text-sm text-danger">
            Can't reach the server. Is the API running?
          </p>
        )}
        {setup && (
          <input className={input} placeholder="Your name" value={name}
            onChange={(e) => setName(e.target.value)} autoComplete="name" />
        )}
        <input className={input} type="email" placeholder="Email" required
          value={email} onChange={(e) => setEmail(e.target.value)}
          autoComplete="email" />
        <input className={input} type="password" placeholder="Password (8+ characters)"
          required minLength={8} value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={setup ? "new-password" : "current-password"} />
        {error && <p className="text-sm text-danger">{error}</p>}
        <button disabled={busy || status.isLoading}
          className="h-10 w-full rounded-md bg-foreground text-background text-sm font-semibold disabled:opacity-50">
          {busy ? "Please wait…" : setup ? "Create studio" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
