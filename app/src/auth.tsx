import { createContext, useContext, useEffect, useState, type ReactNode, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabaseClient";
import { pushToast } from "./ui";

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
      if (data.session?.user) bootstrapUser(data.session.user.id, data.session.user.email).catch((err) => {
        console.error("bootstrapUser fallito", err);
        pushToast("Non siamo riusciti a preparare il tuo profilo. Riprova ad aggiornare la pagina.", "error");
      });
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (next?.user) bootstrapUser(next.user.id, next.user.email).catch((err) => {
        console.error("bootstrapUser fallito", err);
        pushToast("Non siamo riusciti a preparare il tuo profilo. Riprova ad aggiornare la pagina.", "error");
      });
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

  const withGoogle = async () => {
    setError(null);
    const { error: authError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.href },
    });
    if (authError) setError(authError.message);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5">
      <div className="w-full max-w-sm rounded-card border border-border bg-card p-7 shadow-paper">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary font-display font-bold text-secondary">P</span>
          <span className="font-display text-lg font-extrabold">
            Preventiva<span className="text-accent">-Mente</span>
          </span>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-foreground">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nome@studio.it"
              className="min-h-[52px] w-full rounded-2xl border border-border bg-card2 px-3.5 text-[1rem] outline-none focus:border-primary"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-bold text-foreground">Password</span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="min-h-[52px] w-full rounded-2xl border border-border bg-card2 px-3.5 text-[1rem] outline-none focus:border-primary"
            />
          </label>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <button
            type="submit"
            disabled={pending}
            className="min-h-[52px] w-full rounded-2xl bg-primary text-sm font-bold text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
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
        <div className="my-4 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          oppure
          <span className="h-px flex-1 bg-border" />
        </div>
        <button
          type="button"
          onClick={withGoogle}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border border-border bg-white text-sm font-semibold text-neutral-800 transition hover:bg-neutral-50"
        >
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.6-6 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6 29.6 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.5z"/>
            <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.1 18.9 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6 29.6 4 24 4c-7.6 0-14.1 4.3-17.7 10.7z"/>
            <path fill="#4CAF50" d="M24 44c5.5 0 10.4-1.9 14.3-5.1l-6.6-5.6C29.6 35 26.9 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.6 5.1C9.8 39.6 16.3 44 24 44z"/>
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.2 5.7l6.6 5.6C40.7 36.9 44 31.1 44 24c0-1.3-.1-2.7-.4-3.5z"/>
          </svg>
          Accedi con Google
        </button>
      </div>
    </div>
  );
}
