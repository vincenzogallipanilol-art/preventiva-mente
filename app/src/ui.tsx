import { Component, type ErrorInfo, type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import {
  Bell, CircleAlert, Megaphone, ReceiptText, RefreshCw,
} from "lucide-react";
import {
  useCreateChangelogEntry, useIsAdmin, useListChangelog, useMarkChangelogRead,
} from "@/api";

const money = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" });
const dateFormat = new Intl.DateTimeFormat("it-IT", { day: "2-digit", month: "short", year: "numeric" });

export function formatMoney(value?: number) { return money.format(Number(value ?? 0)); }
export function formatDate(value?: string) {
  if (!value) return "—";
  // Le date "solo giorno" (YYYY-MM-DD) vanno ancorate a mezzogiorno UTC,
  // altrimenti in alcuni fusi vengono mostrate il giorno prima.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00Z`) : new Date(value);
  return dateFormat.format(date);
}
export function initials(value = "") { return value.split(" ").filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase() || "PM"; }

export class ErrorBoundary extends Component<{ resetKey: unknown; children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error(error, info); }
  componentDidUpdate(prev: { resetKey: unknown }) { if (prev.resetKey !== this.props.resetKey && this.state.hasError) this.setState({ hasError: false }); }
  render() {
    if (this.state.hasError) {
      return <div className="p-10 text-center text-sm text-muted-foreground">Qualcosa è andato storto. Ricarica la pagina.</div>;
    }
    return this.props.children;
  }
}

export function Button({ children, variant = "primary", className = "", ...props }: {
  children: ReactNode; variant?: "primary" | "secondary" | "ghost" | "danger" | "gold";
  className?: string; type?: "button" | "submit"; onClick?: () => void; disabled?: boolean;
}) {
  const styles = {
    primary: "bg-primary text-primary-foreground hover:opacity-90 shadow-paper",
    secondary: "border border-border bg-card text-foreground hover:bg-muted",
    ghost: "text-muted-foreground hover:text-foreground hover:bg-muted",
    danger: "border border-destructive/30 text-destructive hover:bg-destructive/10",
    gold: "bg-secondary text-secondary-foreground hover:brightness-95",
  };
  return <button className={`inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2.5 text-sm font-semibold transition-all duration-200 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`} {...props}>{children}</button>;
}

export function Field({ label, value, onChange, placeholder, type = "text", required = false, className = "" }: {
  label: string; value?: string | number; onChange?: (value: string) => void; placeholder?: string; type?: string; required?: boolean; className?: string;
}) {
  // I campi numerici sono input di testo con tastiera decimale: così la
  // rotella del mouse non cambia il valore scorrendo la pagina, e sono
  // accettati sia la virgola sia il punto come separatore decimale.
  // Il testo grezzo resta locale finché si scrive (es. "2," o "-"), il
  // valore normalizzato (con il punto) va al genitore.
  const isNumber = type === "number";
  const [raw, setRaw] = useState<string | null>(null);
  const shown = isNumber
    ? raw ?? String(value ?? "").replace(".", ",")
    : value ?? "";
  return <label className={`block ${className}`}>
    <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[.08em] text-muted-foreground">{label}{required && <span className="text-destructive"> *</span>}</span>
    <input
      required={required}
      type={isNumber ? "text" : type}
      inputMode={isNumber ? "decimal" : undefined}
      value={shown}
      placeholder={placeholder}
      onChange={(event) => {
        if (isNumber) {
          const text = event.target.value.replace(/[^\d.,-]/g, "");
          setRaw(text);
          onChange?.(text.replace(",", "."));
        } else {
          onChange?.(event.target.value);
        }
      }}
      onBlur={() => setRaw(null)}
      className="h-11 w-full rounded-lg border border-input bg-card px-3.5 text-sm text-foreground outline-none transition focus:border-secondary focus:ring-2 focus:ring-secondary/25"
    />
  </label>;
}

export function TextArea({ label, value, onChange, placeholder, rows = 4, className = "" }: {
  label: string; value?: string; onChange?: (value: string) => void; placeholder?: string; rows?: number; className?: string;
}) {
  return <label className={`block ${className}`}>
    <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[.08em] text-muted-foreground">{label}</span>
    <textarea rows={rows} value={value ?? ""} placeholder={placeholder} onChange={(event) => onChange?.(event.target.value)} className="w-full resize-y rounded-lg border border-input bg-card px-3.5 py-3 text-sm text-foreground outline-none transition focus:border-secondary focus:ring-2 focus:ring-secondary/25" />
  </label>;
}

export function LoadingState() {
  return <div className="space-y-3"><div className="h-5 w-32 animate-pulse rounded bg-muted" /><div className="h-24 animate-pulse rounded-xl bg-muted" /><div className="h-24 animate-pulse rounded-xl bg-muted" /></div>;
}

export function ErrorState({ retry }: { retry: () => void }) {
  return <div className="rounded-xl border border-destructive/25 bg-destructive/5 p-7 text-center">
    <CircleAlert className="mx-auto mb-3 h-7 w-7 text-destructive" /><h3 className="font-display text-lg font-bold">Qualcosa non torna</h3>
    <p className="mt-1 text-sm text-muted-foreground">Non riusciamo a caricare questi dati. Riprova tra poco.</p>
    <Button variant="secondary" className="mt-4" onClick={retry}>Riprova</Button>
  </div>;
}

export function EmptyState({ icon: Icon, title, description, action }: { icon: typeof ReceiptText; title: string; description: string; action?: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-border bg-card/70 px-6 py-14 text-center">
    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-accent"><Icon className="h-5 w-5" /></div>
    <h3 className="font-display text-lg font-bold">{title}</h3><p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-muted-foreground">{description}</p>{action && <div className="mt-5">{action}</div>}
  </div>;
}

export function StatusChip({ status }: { status?: string }) {
  const config: Record<string, { label: string; cls: string }> = {
    draft: { label: "Bozza", cls: "bg-muted text-muted-foreground" },
    sent: { label: "Inviato", cls: "bg-[hsl(210_40%_96%)] text-[hsl(215_60%_38%)]" },
    accepted: { label: "Accettato", cls: "bg-[hsl(150_35%_94%)] text-[hsl(160_55%_30%)]" },
    rejected: { label: "Rifiutato", cls: "bg-[hsl(4_55%_96%)] text-[hsl(2_62%_42%)]" },
    expired: { label: "Scaduto", cls: "bg-[hsl(40_75%_93%)] text-[hsl(32_70%_35%)]" },
  };
  const item = config[status ?? "draft"] ?? config.draft;
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold ${item.cls}`}><span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-current opacity-70" />{item.label}</span>;
}

export function PageIntro({ eyebrow, title, description, action }: { eyebrow: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end animate-enter">
    <div><p className="mb-2 font-mono text-[11px] font-medium uppercase tracking-[.18em] text-accent">{eyebrow}</p><h1 className="font-display text-3xl font-extrabold tracking-[-.03em] text-foreground md:text-[2.45rem]">{title}</h1>{description && <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>}</div>{action}
  </div>;
}

// ---------- Toast + Conferma (sostituiscono window.confirm/alert nativi) ----------

export type ToastItem = { id: number; message: string; variant: "default" | "error" };
let toastItems: ToastItem[] = [];
let toastListeners: ((items: ToastItem[]) => void)[] = [];
export function pushToast(message: string, variant: "default" | "error" = "default") {
  const item: ToastItem = { id: Date.now() + Math.random(), message, variant };
  toastItems = [...toastItems, item];
  toastListeners.forEach((l) => l(toastItems));
  setTimeout(() => {
    toastItems = toastItems.filter((t) => t.id !== item.id);
    toastListeners.forEach((l) => l(toastItems));
  }, 4000);
}
export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>(toastItems);
  useEffect(() => {
    toastListeners.push(setItems);
    return () => { toastListeners = toastListeners.filter((l) => l !== setItems); };
  }, []);
  return <div className="pointer-events-none fixed bottom-4 right-4 z-[70] flex flex-col items-end gap-2">
    {items.map((t) => <div key={t.id} className={`pointer-events-auto rounded-lg px-4 py-3 text-sm font-semibold shadow-lift ${t.variant === "error" ? "bg-destructive text-destructive-foreground" : "bg-primary text-primary-foreground"}`}>{t.message}</div>)}
  </div>;
}

export type ConfirmOpts = { title: string; description?: string; confirmLabel?: string; danger?: boolean };
let confirmResolver: ((value: boolean) => void) | null = null;
let confirmListener: ((opts: ConfirmOpts | null) => void) | null = null;
export function confirmAction(opts: ConfirmOpts): Promise<boolean> {
  return new Promise((resolve) => {
    confirmResolver = resolve;
    confirmListener?.(opts);
  });
}
export function ConfirmHost() {
  const [opts, setOpts] = useState<ConfirmOpts | null>(null);
  useEffect(() => {
    confirmListener = setOpts;
    return () => { confirmListener = null; };
  }, []);
  const respond = (value: boolean) => { setOpts(null); confirmResolver?.(value); confirmResolver = null; };
  if (!opts) return null;
  return <div className="fixed inset-0 z-[80] flex items-center justify-center bg-primary/40 px-4" onClick={() => respond(false)}>
    <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-xl border border-border bg-card p-6 shadow-lift">
      <h3 className="font-display text-lg font-extrabold">{opts.title}</h3>
      {opts.description && <p className="mt-2 text-sm leading-6 text-muted-foreground">{opts.description}</p>}
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" onClick={() => respond(false)}>Annulla</Button>
        <Button variant={opts.danger ? "danger" : "primary"} onClick={() => respond(true)}>{opts.confirmLabel ?? "Conferma"}</Button>
      </div>
    </div>
  </div>;
}

export function timeAgo(value: string) {
  const diff = Date.now() - new Date(value).getTime();
  const days = Math.floor(diff / 86400000);
  if (days <= 0) return "oggi";
  if (days === 1) return "ieri";
  if (days < 30) return `${days} giorni fa`;
  const months = Math.floor(days / 30);
  return months === 1 ? "1 mese fa" : `${months} mesi fa`;
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const { data: entries } = useListChangelog();
  const { data: isAdmin } = useIsAdmin();
  const markRead = useMarkChangelogRead();
  const createEntry = useCreateChangelogEntry();
  const panelRef = useRef<HTMLDivElement>(null);
  const list = entries ?? [];
  const unread = list.filter((entry) => !entry.isRead);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => { if (panelRef.current && !panelRef.current.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next && unread.length > 0) markRead.mutate({ entryIds: unread.map((e) => e.id) });
  };

  const submitEntry = (event: FormEvent) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    const title = String(data.get("title") ?? "").trim();
    const description = String(data.get("description") ?? "").trim();
    if (!title) return;
    createEntry.mutate(
      { data: { version: String(data.get("version") ?? "").trim(), title, description, audience: data.get("audience") === "admin" ? "admin" : "all" } },
      { onSuccess: () => { form.reset(); setComposerOpen(false); } },
    );
  };

  return <div className="relative" ref={panelRef}>
    <button onClick={toggle} title="Notifiche" className="relative rounded-lg p-2.5 text-muted-foreground transition hover:bg-muted hover:text-foreground">
      <Bell className="h-[18px] w-[18px]" />
      {unread.length > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-bold text-destructive-foreground">{unread.length}</span>}
    </button>
    {open && <div className="fixed inset-x-4 top-[76px] z-40 overflow-hidden rounded-xl border border-border bg-card shadow-lift sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+8px)] sm:w-[340px] sm:max-w-[88vw]">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <p className="font-display text-sm font-extrabold">Aggiornamenti</p>
        {isAdmin && <button onClick={() => setComposerOpen((v) => !v)} className="text-[11px] font-bold text-accent hover:underline">{composerOpen ? "Annulla" : "+ Nuovo"}</button>}
      </div>
      {composerOpen && <form onSubmit={submitEntry} className="space-y-2 border-b border-border bg-muted/40 p-3">
        <input name="version" placeholder="Versione (es. 1.3.0)" className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs outline-none focus:border-secondary" />
        <input name="title" required placeholder="Titolo novità" className="h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs outline-none focus:border-secondary" />
        <textarea name="description" rows={2} placeholder="Descrizione breve" className="w-full resize-y rounded-md border border-input bg-background px-2.5 py-2 text-xs outline-none focus:border-secondary" />
        <label className="flex items-center gap-2 text-[11px] text-muted-foreground"><input type="checkbox" name="audience" value="admin" className="h-3.5 w-3.5" /> Solo per account admin (non notificare agli utenti)</label>
        <button type="submit" disabled={createEntry.isPending} className="h-9 w-full rounded-md bg-primary text-xs font-bold text-primary-foreground">{createEntry.isPending ? "Pubblicazione..." : "Pubblica aggiornamento"}</button>
      </form>}
      <div className="max-h-[360px] overflow-y-auto">
        {list.length === 0 ? <div className="px-4 py-8 text-center text-xs text-muted-foreground">Nessun aggiornamento per ora.</div> : list.map((entry) => <div key={entry.id} className={`border-b border-border/70 px-4 py-3 ${entry.isRead ? "" : "bg-accent/5"}`}>
          <div className="flex items-start gap-2.5"><span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-muted text-accent"><Megaphone className="h-3.5 w-3.5" /></span>
            <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><p className="truncate text-xs font-bold">{entry.title}</p>{entry.version && <span className="shrink-0 font-mono text-[10px] text-muted-foreground">v{entry.version}</span>}</div>
              {entry.description && <p className="mt-1 text-[11px] leading-5 text-muted-foreground">{entry.description}</p>}
              <p className="mt-1.5 text-[10px] uppercase tracking-wider text-muted-foreground/70">{timeAgo(entry.publishedAt)}</p>
            </div>
          </div>
        </div>)}
      </div>
    </div>}
  </div>;
}

export function AppUpdateBanner() {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    const currentSha = import.meta.env.VITE_BUILD_SHA as string | undefined;
    if (!currentSha) return;
    const check = () => {
      fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => { if (data?.sha && data.sha !== currentSha) setAvailable(true); })
        .catch(() => {});
    };
    check();
    const interval = setInterval(check, 4 * 60 * 1000);
    const onFocus = () => check();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => { clearInterval(interval); window.removeEventListener("focus", onFocus); document.removeEventListener("visibilitychange", onFocus); };
  }, []);
  if (!available) return null;
  return <div className="no-print fixed inset-x-0 bottom-0 z-[60] flex justify-center px-4 pb-4"><div className="flex items-center gap-3 rounded-xl bg-primary px-4 py-3 text-primary-foreground shadow-lift"><RefreshCw className="h-4 w-4 text-secondary" /><span className="text-xs font-semibold">È disponibile una nuova versione del gestionale.</span><button onClick={() => window.location.reload()} className="rounded-lg bg-secondary px-3 py-1.5 text-xs font-bold text-secondary-foreground">Aggiorna ora</button></div></div>;
}
