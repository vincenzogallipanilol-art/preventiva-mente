import { createContext, useContext, useEffect, useState, type ReactNode, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabaseClient";

type AuthState = { session: Session | null; loading: boolean };
const AuthContext = createContext<AuthState>({ session: null, loading: true });
export const useAuth = () => useContext(AuthContext);

async function bootstrapUser(userId: string, email: string | undefined) {
  await supabase.from("profiles").upsert({ id: userId, email: email ?? "" }, { onConflict: "id", ignoreDuplicates: true });
  const { data: existing } = await supabase.from("business_profiles").select("id").eq("user_id", userId).limit(1);
  if (!existing || existing.length === 0) {
    await supabase.from("business_profiles").insert({
      user_id: userId,
      business_name: "La tua attività",
      owner_name: "",
      email: email ?? "",
    });
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
      if (data.session?.user) void bootstrapUser(data.session.user.id, data.session.user.email);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (next?.user) void bootstrapUser(next.user.id, next.user.email);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  return <AuthContext.Provider value={{ session, loading }}>{children}</AuthContext.Provider>;
}

export function LoginScreen() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    const { error: authError } =
      mode === "login"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });
    setPending(false);
    if (authError) setError(authError.message);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5">
      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-7 shadow-paper">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary font-mono font-bold text-secondary">P</span>
          <span className="font-display text-lg font-extrabold">
            Preventiva<span className="text-accent">-Mente</span>
          </span>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[.08em] text-muted-foreground">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nome@studio.it"
              className="h-11 w-full rounded-lg border border-input bg-background px-3.5 text-sm outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/25"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[.08em] text-muted-foreground">Password</span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="h-11 w-full rounded-lg border border-input bg-background px-3.5 text-sm outline-none focus:border-secondary focus:ring-2 focus:ring-secondary/25"
            />
          </label>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <button
            type="submit"
            disabled={pending}
            className="h-11 w-full rounded-lg bg-primary text-sm font-bold text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
          >
            {pending ? "Attendere..." : mode === "login" ? "Accedi" : "Crea account"}
          </button>
        </form>
        <button
          type="button"
          onClick={() => {
            setMode(mode === "login" ? "signup" : "login");
            setError(null);
          }}
          className="mt-4 w-full text-center text-xs font-semibold text-muted-foreground underline underline-offset-2"
        >
          {mode === "login" ? "Non hai un account? Creane uno" : "Hai già un account? Accedi"}
        </button>
      </div>
    </div>
  );
}
