import { Component, type ErrorInfo, type FormEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Link, Route, Router as WouterRouter, Switch, useLocation, useParams } from "wouter";
import {
  Archive, ArrowLeft, ArrowUpRight, Bell, CalendarDays, Check, ChevronRight,
  CircleAlert, CircleHelp, Copy, CreditCard, FilePlus2, Filter,
  LayoutDashboard, LogOut, Megaphone, Menu, Pencil, Plus, Printer, ReceiptText, RefreshCw, Search,
  Settings2, ShieldCheck, Sparkles, Trash2, Users, X, Zap,
} from "lucide-react";
import {
  getGetDashboardSummaryQueryKey, getGetEntitlementsQueryKey, getGetProfileQueryKey,
  getGetQuoteQueryKey, getListClientsQueryKey, getListQuotesQueryKey,
  useClaimReward, useCreateChangelogEntry, useCreateClient, useCreateQuote, useDeleteClient, useDeleteQuote,
  useDuplicateQuote, useGetDashboardSummary, useGetEntitlements, useGetProfile,
  useGetQuote, useIsAdmin, useListChangelog, useListClients, useListQuotes, useMarkChangelogRead, useUpdateClient, useUpdateProfile,
  useUpdateQuote,
  type BusinessProfile, type Client, type ClientInput, type Quote, type QuoteInput, type QuoteItemInput,
} from "@/api";
import { AuthProvider, LoginScreen, useAuth } from "@/auth";
import { supabase } from "@/supabaseClient";
import { calculateQuote } from "@/quoteMath";

const queryClient = new QueryClient();
const money = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" });
const dateFormat = new Intl.DateTimeFormat("it-IT", { day: "2-digit", month: "short", year: "numeric" });

function formatMoney(value?: number) { return money.format(Number(value ?? 0)); }
function formatDate(value?: string) { return value ? dateFormat.format(new Date(value)) : "—"; }
function initials(value = "") { return value.split(" ").filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase() || "PM"; }

class ErrorBoundary extends Component<{ resetKey: unknown; children: ReactNode }, { hasError: boolean }> {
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

function Button({ children, variant = "primary", className = "", ...props }: {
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

function Field({ label, value, onChange, placeholder, type = "text", required = false, className = "" }: {
  label: string; value?: string | number; onChange?: (value: string) => void; placeholder?: string; type?: string; required?: boolean; className?: string;
}) {
  return <label className={`block ${className}`}>
    <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[.08em] text-muted-foreground">{label}</span>
    <input required={required} type={type} value={value ?? ""} placeholder={placeholder} onChange={(event) => onChange?.(event.target.value)} className="h-11 w-full rounded-lg border border-input bg-card px-3.5 text-sm text-foreground outline-none transition focus:border-secondary focus:ring-2 focus:ring-secondary/25" />
  </label>;
}

function TextArea({ label, value, onChange, placeholder, rows = 4, className = "" }: {
  label: string; value?: string; onChange?: (value: string) => void; placeholder?: string; rows?: number; className?: string;
}) {
  return <label className={`block ${className}`}>
    <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[.08em] text-muted-foreground">{label}</span>
    <textarea rows={rows} value={value ?? ""} placeholder={placeholder} onChange={(event) => onChange?.(event.target.value)} className="w-full resize-y rounded-lg border border-input bg-card px-3.5 py-3 text-sm text-foreground outline-none transition focus:border-secondary focus:ring-2 focus:ring-secondary/25" />
  </label>;
}

function LoadingState() {
  return <div className="space-y-3"><div className="h-5 w-32 animate-pulse rounded bg-muted" /><div className="h-24 animate-pulse rounded-xl bg-muted" /><div className="h-24 animate-pulse rounded-xl bg-muted" /></div>;
}

function ErrorState({ retry }: { retry: () => void }) {
  return <div className="rounded-xl border border-destructive/25 bg-destructive/5 p-7 text-center">
    <CircleAlert className="mx-auto mb-3 h-7 w-7 text-destructive" /><h3 className="font-display text-lg font-bold">Qualcosa non torna</h3>
    <p className="mt-1 text-sm text-muted-foreground">Non riusciamo a caricare questi dati. Riprova tra poco.</p>
    <Button variant="secondary" className="mt-4" onClick={retry}>Riprova</Button>
  </div>;
}

function EmptyState({ icon: Icon, title, description, action }: { icon: typeof ReceiptText; title: string; description: string; action?: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-border bg-card/70 px-6 py-14 text-center">
    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-accent"><Icon className="h-5 w-5" /></div>
    <h3 className="font-display text-lg font-bold">{title}</h3><p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-muted-foreground">{description}</p>{action && <div className="mt-5">{action}</div>}
  </div>;
}

function StatusChip({ status }: { status?: string }) {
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

function PageIntro({ eyebrow, title, description, action }: { eyebrow: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end animate-enter">
    <div><p className="mb-2 font-mono text-[11px] font-medium uppercase tracking-[.18em] text-accent">{eyebrow}</p><h1 className="font-display text-3xl font-extrabold tracking-[-.03em] text-foreground md:text-[2.45rem]">{title}</h1>{description && <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>}</div>{action}
  </div>;
}

// ---------- Toast + Conferma (sostituiscono window.confirm/alert nativi) ----------

type ToastItem = { id: number; message: string; variant: "default" | "error" };
let toastItems: ToastItem[] = [];
let toastListeners: ((items: ToastItem[]) => void)[] = [];
function pushToast(message: string, variant: "default" | "error" = "default") {
  const item: ToastItem = { id: Date.now() + Math.random(), message, variant };
  toastItems = [...toastItems, item];
  toastListeners.forEach((l) => l(toastItems));
  setTimeout(() => {
    toastItems = toastItems.filter((t) => t.id !== item.id);
    toastListeners.forEach((l) => l(toastItems));
  }, 4000);
}
function Toaster() {
  const [items, setItems] = useState<ToastItem[]>(toastItems);
  useEffect(() => {
    toastListeners.push(setItems);
    return () => { toastListeners = toastListeners.filter((l) => l !== setItems); };
  }, []);
  return <div className="pointer-events-none fixed bottom-4 right-4 z-[70] flex flex-col items-end gap-2">
    {items.map((t) => <div key={t.id} className={`pointer-events-auto rounded-lg px-4 py-3 text-sm font-semibold shadow-lift ${t.variant === "error" ? "bg-destructive text-destructive-foreground" : "bg-primary text-primary-foreground"}`}>{t.message}</div>)}
  </div>;
}

type ConfirmOpts = { title: string; description?: string; confirmLabel?: string; danger?: boolean };
let confirmResolver: ((value: boolean) => void) | null = null;
let confirmListener: ((opts: ConfirmOpts | null) => void) | null = null;
function confirmAction(opts: ConfirmOpts): Promise<boolean> {
  return new Promise((resolve) => {
    confirmResolver = resolve;
    confirmListener?.(opts);
  });
}
function ConfirmHost() {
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

function timeAgo(value: string) {
  const diff = Date.now() - new Date(value).getTime();
  const days = Math.floor(diff / 86400000);
  if (days <= 0) return "oggi";
  if (days === 1) return "ieri";
  if (days < 30) return `${days} giorni fa`;
  const months = Math.floor(days / 30);
  return months === 1 ? "1 mese fa" : `${months} mesi fa`;
}

function NotificationBell() {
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
    {open && <div className="absolute right-0 top-[calc(100%+8px)] z-40 w-[340px] max-w-[88vw] overflow-hidden rounded-xl border border-border bg-card shadow-lift">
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

function AppUpdateBanner() {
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

function Shell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data: profile } = useGetProfile();
  const nav = [
    { href: "/", label: "Panoramica", icon: LayoutDashboard },
    { href: "/quotes", label: "Preventivi", icon: ReceiptText },
    { href: "/clients", label: "Clienti", icon: Users },
  ];
  return <div className="app-shell paper-grain flex min-h-screen">
    <aside className={`fixed inset-y-0 left-0 z-50 flex w-[250px] flex-col bg-sidebar px-4 py-5 text-sidebar-foreground transition-transform duration-300 md:sticky md:top-0 md:flex ${mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}>
      <div className="mb-10 flex items-center justify-between px-3"><Link href="/" className="flex items-center gap-3 text-sidebar-foreground"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-primary"><span className="font-mono text-sm font-bold">P</span></span><span><span className="block font-display text-[15px] font-extrabold tracking-[-.02em]">Preventiva<span className="text-secondary">-Mente</span></span><span className="mt-0.5 block font-mono text-[9px] uppercase tracking-[.16em] text-sidebar-foreground/50">desk companion</span></span></Link><button onClick={() => setMobileOpen(false)} className="rounded p-1 text-sidebar-foreground/60 md:hidden"><X className="h-5 w-5" /></button></div>
      <p className="px-3 pb-3 font-mono text-[10px] uppercase tracking-[.18em] text-sidebar-foreground/40">Workspace</p>
      <nav className="space-y-1">{nav.map(({ href, label, icon: Icon }) => <Link key={href} href={href} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${location === href ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/65 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"}`}><Icon className="h-[17px] w-[17px]" />{label}{location === href && <ChevronRight className="ml-auto h-3.5 w-3.5 text-secondary" />}</Link>)}</nav>
      <p className="mt-8 px-3 pb-3 font-mono text-[10px] uppercase tracking-[.18em] text-sidebar-foreground/40">Impostazioni</p>
      <nav className="space-y-1"><Link href="/settings" className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${location === "/settings" ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/65 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"}`}><Settings2 className="h-[17px] w-[17px]" />Impostazioni</Link></nav>
      <div className="mt-auto rounded-xl border border-sidebar-border bg-sidebar-accent/60 p-4"><div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-secondary/15 text-secondary"><Sparkles className="h-4 w-4" /></div><p className="text-sm font-bold">Più spazio al lavoro vero.</p><p className="mt-1 text-xs leading-5 text-sidebar-foreground/55">Scopri Preventiva-Mente Premium.</p><Link href="/settings" className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-secondary">Vedi Premium <ArrowUpRight className="h-3.5 w-3.5" /></Link></div>
      <div className="mt-5 flex items-center gap-3 border-t border-sidebar-border pt-4"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary font-display text-xs font-extrabold text-primary">{initials(profile?.ownerName || profile?.businessName)}</div><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold">{profile?.ownerName || "Il tuo profilo"}</p><p className="truncate text-[11px] text-sidebar-foreground/45">{profile?.businessName || "La tua attività"}</p></div><button onClick={() => supabase.auth.signOut()} title="Esci" className="rounded p-1.5 text-sidebar-foreground/50 hover:bg-sidebar-accent hover:text-sidebar-foreground"><LogOut className="h-4 w-4" /></button></div>
    </aside>
    {mobileOpen && <button aria-label="Chiudi menu" onClick={() => setMobileOpen(false)} className="fixed inset-0 z-40 bg-primary/35 md:hidden" />}
    <main className="min-w-0 flex-1"><header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-border/70 bg-background/90 px-5 backdrop-blur md:px-10"><button onClick={() => setMobileOpen(true)} className="rounded-lg p-2 text-muted-foreground hover:bg-muted md:hidden"><Menu className="h-5 w-5" /></button><div className="hidden items-center gap-2 text-xs text-muted-foreground md:flex"><span className="h-1.5 w-1.5 rounded-full bg-accent" /> Tutto sotto controllo</div><div className="ml-auto flex items-center gap-2"><NotificationBell /><Link href="/quotes/new" className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground shadow-paper transition hover:opacity-90"><Plus className="h-4 w-4" /><span className="hidden sm:inline">Nuovo preventivo</span></Link></div></header><div className="mx-auto max-w-[1440px] px-5 py-8 md:px-10 md:py-10">{children}</div></main>
  </div>;
}

function Dashboard() {
  const { data, isLoading, isError, refetch } = useGetDashboardSummary();
  const { data: entitlement } = useGetEntitlements();
  const recent = data?.recentQuotes ?? [];
  return <><PageIntro eyebrow="Panoramica" title="Buongiorno, facciamo ordine." description="Il tuo spazio per preventivi chiari, clienti aggiornati e numeri che tornano." action={<Link href="/quotes/new" className="inline-flex items-center gap-2 rounded-lg bg-secondary px-4 py-3 text-sm font-bold text-secondary-foreground shadow-paper transition hover:brightness-95"><FilePlus2 className="h-[17px] w-[17px]" /> Crea preventivo</Link>} />
    {isLoading ? <LoadingState /> : isError ? <ErrorState retry={refetch} /> : <div className="space-y-7">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[{ label: "Preventivi totali", value: data?.totalQuotes ?? 0, hint: "nel tuo archivio", icon: ReceiptText }, { label: "In attesa", value: data?.pendingQuotes ?? 0, hint: "richiedono attenzione", icon: CalendarDays }, { label: "Clienti attivi", value: data?.totalClients ?? 0, hint: "relazioni in corso", icon: Users }, { label: "Valore creato", value: formatMoney(data?.totalValue), hint: "totale preventivi", icon: CreditCard }].map(({ label, value, hint, icon: Icon }, index) => <div key={label} className={`animate-rise rounded-xl border border-border bg-card p-5 shadow-paper delay-${index + 1}`}><div className="mb-5 flex items-start justify-between"><span className="text-xs font-semibold uppercase tracking-[.08em] text-muted-foreground">{label}</span><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-accent"><Icon className="h-4 w-4" /></span></div><p className="font-display text-[1.75rem] font-extrabold tracking-[-.04em]">{value}</p><p className="mt-1 text-xs text-muted-foreground">{hint}</p></div>)}
      </section>
      <div className="grid gap-7 xl:grid-cols-[minmax(0,1.55fr)_minmax(280px,.75fr)]">
        <section className="overflow-hidden rounded-xl border border-border bg-card shadow-paper"><div className="flex items-center justify-between border-b border-border px-5 py-4"><div><h2 className="font-display text-lg font-extrabold">Attività recente</h2><p className="mt-0.5 text-xs text-muted-foreground">Gli ultimi movimenti nel tuo archivio</p></div><Link href="/quotes" className="text-xs font-bold text-accent hover:underline">Vedi tutti</Link></div>{recent.length === 0 ? <div className="p-5"><EmptyState icon={ReceiptText} title="Il primo preventivo parte da qui" description="Dai forma al tuo prossimo incarico in pochi minuti." action={<Link href="/quotes/new" className="inline-flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2.5 text-sm font-semibold text-primary-foreground"><Plus className="h-4 w-4" /> Crea il primo</Link>} /></div> : <div><div className="hidden grid-cols-[1.1fr_1fr_.8fr_.8fr] gap-4 border-b border-border px-5 py-3 text-[10px] font-bold uppercase tracking-[.12em] text-muted-foreground sm:grid"><span>Numero</span><span>Cliente</span><span>Stato</span><span className="text-right">Totale</span></div>{recent.map((quote) => <Link href={`/quotes/${quote.id}`} key={quote.id} className="grid grid-cols-2 gap-3 border-b border-border px-5 py-4 transition hover:bg-muted/50 sm:grid-cols-[1.1fr_1fr_.8fr_.8fr] sm:items-center sm:gap-4"><div><span className="font-mono text-xs font-medium text-accent">{quote.quoteNumber}</span><span className="mt-1 block text-xs text-muted-foreground sm:hidden">{quote.clientName}</span></div><span className="hidden text-sm font-semibold sm:block">{quote.clientName}</span><StatusChip status={quote.status} /><span className="col-span-2 text-right font-mono text-sm font-medium sm:col-span-1">{formatMoney(quote.total)}</span></Link>)}</div>}</section>
        <section className="relative overflow-hidden rounded-xl bg-primary p-6 text-primary-foreground shadow-lift"><div className="absolute -right-16 -top-20 h-48 w-48 rounded-full border-[22px] border-secondary/10" /><div className="absolute -bottom-16 -left-12 h-36 w-36 rounded-full border-[16px] border-accent/20" /><div className="relative"><div className="mb-8 flex items-center justify-between"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-primary"><ShieldCheck className="h-5 w-5" /></span><span className="rounded-full border border-primary-foreground/20 px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[.1em]">{entitlement?.isPremium ? "Premium" : "Piano free"}</span></div><h2 className="max-w-xs font-display text-2xl font-extrabold leading-tight tracking-[-.03em]">La precisione è una forma di cura.</h2><p className="mt-3 max-w-xs text-sm leading-6 text-primary-foreground/65">{entitlement?.isPremium ? "Il tuo spazio Premium è attivo. Continua a lavorare con calma." : "Un buon preventivo rende più semplice dire sì al lavoro giusto."}</p><Link href="/settings" className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-secondary hover:underline">Gestisci il tuo spazio <ArrowUpRight className="h-4 w-4" /></Link></div></section>
      </div>
    </div>}
  </>;
}

function QuotesPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [, setLocation] = useLocation();
  const query = useMemo(() => ({ ...(search ? { search } : {}), ...(status ? { status: status as "draft" | "sent" | "accepted" | "rejected" | "expired" } : {}) }), [search, status]);
  const { data, isLoading, isError, refetch } = useListQuotes(query);
  const queryClient = useQueryClient();
  const deleteQuote = useDeleteQuote();
  const duplicateQuote = useDuplicateQuote();
  const quotes = data ?? [];
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: getListQuotesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
  };
  return <>
    <PageIntro eyebrow="Archivio" title="Preventivi" description="Un elenco pulito del lavoro che hai messo in moto." action={<Link href="/quotes/new" className="inline-flex items-center gap-2 rounded-lg bg-secondary px-4 py-3 text-sm font-bold text-secondary-foreground"><Plus className="h-[17px] w-[17px]" /> Nuovo preventivo</Link>} />
    <section className="rounded-xl border border-border bg-card shadow-paper">
      <div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center">
        <div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cerca per numero o cliente..." className="h-11 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none focus:border-secondary" /></div>
        <div className="flex items-center gap-2"><Filter className="h-4 w-4 text-muted-foreground" /><select value={status} onChange={(e) => setStatus(e.target.value)} className="h-11 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-secondary"><option value="">Tutti gli stati</option><option value="draft">Bozze</option><option value="sent">Inviati</option><option value="accepted">Accettati</option><option value="rejected">Rifiutati</option><option value="expired">Scaduti</option></select></div>
      </div>
      {isLoading ? <div className="p-5"><LoadingState /></div> : isError ? <div className="p-5"><ErrorState retry={refetch} /></div> : quotes.length === 0 ? <div className="p-5"><EmptyState icon={ReceiptText} title={search || status ? "Nessun risultato" : "Archivio ancora vuoto"} description={search || status ? "Prova a cambiare i filtri di ricerca." : "I tuoi preventivi appariranno qui, pronti da riprendere."} action={!search && !status ? <Link href="/quotes/new" className="inline-flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2.5 text-sm font-semibold text-primary-foreground"><Plus className="h-4 w-4" /> Crea preventivo</Link> : undefined} /></div> : <div>
        <div className="hidden grid-cols-[1.15fr_1.4fr_.9fr_1fr_108px] gap-4 border-b border-border px-5 py-3 text-[10px] font-bold uppercase tracking-[.12em] text-muted-foreground md:grid"><span>Numero</span><span>Cliente</span><span>Data</span><span>Stato</span><span /></div>
        {quotes.map((quote) => <div key={quote.id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 border-b border-border px-5 py-4 md:grid-cols-[1.15fr_1.4fr_.9fr_1fr_108px] md:gap-4">
          <Link href={`/quotes/${quote.id}`} className="min-w-0"><span className="font-mono text-xs font-medium text-accent">{quote.quoteNumber}</span><span className="mt-1 block truncate text-sm font-semibold">{quote.clientName}</span><span className="mt-1 block text-xs text-muted-foreground md:hidden">{formatDate(quote.date)} · {formatMoney(quote.total)}</span></Link>
          <span className="hidden text-sm md:block">{quote.clientName}</span><span className="hidden text-sm text-muted-foreground md:block">{formatDate(quote.date)}</span><span className="justify-self-end md:justify-self-start"><StatusChip status={quote.status} /></span>
          <div className="col-span-2 flex items-center justify-end gap-1 md:col-span-1"><span className="mr-2 hidden font-mono text-sm font-medium md:block">{formatMoney(quote.total)}</span><button title="Duplica preventivo" disabled={duplicateQuote.isPending} onClick={() => duplicateQuote.mutate({ id: quote.id }, { onSuccess: (newQuote) => { refresh(); setLocation(`/quotes/${newQuote.id}`); } })} className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"><Copy className="h-4 w-4" /></button><button title="Elimina preventivo" disabled={deleteQuote.isPending} onClick={async () => { const ok = await confirmAction({ title: "Eliminare questo preventivo?", description: "L'azione non può essere annullata.", confirmLabel: "Elimina", danger: true }); if (ok) deleteQuote.mutate({ id: quote.id }, { onSuccess: () => { refresh(); pushToast("Preventivo eliminato"); }, onError: () => pushToast("Errore durante l'eliminazione del preventivo", "error") }); }} className="rounded-lg p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"><Trash2 className="h-4 w-4" /></button></div>
        </div>)}
      </div>}
    </section>
  </>;
}

type DraftItem = QuoteItemInput & { key: number };
const blankItem = (key: number, vatRate = 22): DraftItem => ({ key, description: "", quantity: 1, unit: "ore", unitPrice: 0, discount: 0, vatRate });

function QuoteForm({ existing, onSaved }: { existing?: Quote; onSaved: (quote: Quote) => void }) {
  const { data: clients } = useListClients();
  const { data: profile } = useGetProfile();
  const createQuote = useCreateQuote();
  const updateQuote = useUpdateQuote();
  const [clientId, setClientId] = useState(String(existing?.clientId ?? ""));
  const [date, setDate] = useState(existing?.date?.slice(0, 10) ?? new Date().toISOString().slice(0, 10));
  const [validUntil, setValidUntil] = useState(existing?.validUntil?.slice(0, 10) ?? new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
  const [status, setStatus] = useState<"draft" | "sent" | "accepted" | "rejected" | "expired">(existing?.status ?? "draft");
  const [items, setItems] = useState<DraftItem[]>(existing?.items?.map((item) => ({ ...item, key: item.id })) ?? [blankItem(1, profile?.defaultVat ?? 22)]);
  const [notes, setNotes] = useState(existing?.notes ?? profile?.defaultNotes ?? "");
  const [terms, setTerms] = useState(existing?.terms ?? profile?.defaultPaymentTerms ?? "");
  const [globalDiscount, setGlobalDiscount] = useState(existing?.globalDiscount ?? 0);
  const changeItem = (key: number, field: keyof QuoteItemInput, value: string) => setItems((current) => current.map((item) => item.key === key ? { ...item, [field]: ["quantity", "unitPrice", "discount", "vatRate"].includes(field) ? Number(value) : value } : item));
  const preview = useMemo(() => calculateQuote(items.map(({ key: _key, ...item }) => item), Number(globalDiscount || 0)), [items, globalDiscount]);
  const { subtotal, discount: rowDiscount, vat, total } = preview;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!clientId || items.some((item) => !item.description || item.quantity <= 0)) return;
    const payload: QuoteInput = { clientId: Number(clientId), date, validUntil, status, notes, terms, globalDiscount: Number(globalDiscount || 0), items: items.map(({ key: _key, ...item }) => item) };
    if (existing) updateQuote.mutate({ id: existing.id, data: payload }, { onSuccess: (quote) => { pushToast("Preventivo aggiornato"); onSaved(quote); } }); else createQuote.mutate({ data: payload }, { onSuccess: (quote) => { pushToast("Preventivo creato"); onSaved(quote); } });
  };
  return <form onSubmit={submit} className="grid gap-7 xl:grid-cols-[minmax(0,1fr)_320px]">
    <div className="space-y-6">
      <section className="rounded-xl border border-border bg-card p-5 shadow-paper md:p-6"><div className="mb-5 flex items-start justify-between"><div><p className="font-mono text-[10px] uppercase tracking-[.14em] text-accent">01 / destinatario</p><h2 className="mt-1 font-display text-lg font-extrabold">Per chi stai preparando il lavoro?</h2></div><Users className="h-5 w-5 text-muted-foreground" /></div><label className="block"><span className="mb-1.5 block text-xs font-semibold uppercase tracking-[.08em] text-muted-foreground">Cliente</span><select required value={clientId} onChange={(e) => setClientId(e.target.value)} className="h-11 w-full rounded-lg border border-input bg-background px-3.5 text-sm outline-none focus:border-secondary"><option value="">Seleziona un cliente</option>{(clients ?? []).map((client) => <option key={client.id} value={client.id}>{client.companyName || client.name}</option>)}</select></label>{clients?.length === 0 && <p className="mt-3 text-xs text-muted-foreground">Non hai ancora clienti. <Link href="/clients" className="font-bold text-accent hover:underline">Creane uno prima.</Link></p>}</section>
      <section className="rounded-xl border border-border bg-card p-5 shadow-paper md:p-6"><div className="mb-5 flex items-start justify-between"><div><p className="font-mono text-[10px] uppercase tracking-[.14em] text-accent">02 / lavoro</p><h2 className="mt-1 font-display text-lg font-extrabold">Metti a fuoco il valore</h2></div><ReceiptText className="h-5 w-5 text-muted-foreground" /></div><div className="hidden grid-cols-[minmax(0,1fr)_75px_110px_85px_28px] gap-3 border-b border-border pb-2 text-[10px] font-bold uppercase tracking-[.1em] text-muted-foreground md:grid"><span>Descrizione</span><span>Quantità</span><span>Prezzo unitario</span><span>Sconto %</span><span /></div><div className="space-y-3">{items.map((item) => <div key={item.key} className="grid gap-2 rounded-lg border border-border/70 bg-background/50 p-3 md:grid-cols-[minmax(0,1fr)_75px_110px_85px_28px] md:items-end md:gap-3 md:rounded-none md:border-0 md:bg-transparent md:p-0"><Field label="Descrizione" value={item.description} onChange={(v) => changeItem(item.key, "description", v)} placeholder="Es. Identità visiva" className="md:[&>span]:sr-only" /><Field label="Quantità" type="number" value={item.quantity} onChange={(v) => changeItem(item.key, "quantity", v)} /><Field label="Prezzo unitario" type="number" value={item.unitPrice} onChange={(v) => changeItem(item.key, "unitPrice", v)} /><Field label="Sconto %" type="number" value={item.discount} onChange={(v) => changeItem(item.key, "discount", v)} /><button type="button" onClick={() => setItems((current) => current.length > 1 ? current.filter((entry) => entry.key !== item.key) : current)} className="mb-1 rounded p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 className="h-4 w-4" /></button></div>)}</div><button type="button" onClick={() => setItems((current) => [...current, blankItem(Date.now(), profile?.defaultVat ?? 22)])} className="mt-5 inline-flex items-center gap-2 rounded-lg border border-dashed border-accent/40 px-3 py-2 text-xs font-bold text-accent transition hover:border-accent hover:bg-accent/5"><Plus className="h-4 w-4" /> Aggiungi voce</button></section>
      <section className="rounded-xl border border-border bg-card p-5 shadow-paper md:p-6"><div className="mb-5 flex items-start justify-between"><div><p className="font-mono text-[10px] uppercase tracking-[.14em] text-accent">03 / contesto</p><h2 className="mt-1 font-display text-lg font-extrabold">Lascia le cose chiare</h2></div><CircleHelp className="h-5 w-5 text-muted-foreground" /></div><div className="grid gap-5 md:grid-cols-2"><TextArea label="Note" value={notes} onChange={setNotes} placeholder="Una nota per il cliente..." /><TextArea label="Termini di pagamento" value={terms} onChange={setTerms} placeholder="Es. 50% all'avvio, saldo alla consegna" /></div></section>
    </div>
    <aside className="h-fit space-y-4 xl:sticky xl:top-24"><section className="rounded-xl bg-primary p-5 text-primary-foreground shadow-lift"><p className="font-mono text-[10px] uppercase tracking-[.14em] text-primary-foreground/55">Riepilogo</p><div className="mt-6 space-y-3 text-sm"><div className="flex justify-between text-primary-foreground/65"><span>Imponibile voci</span><span className="font-mono">{formatMoney(subtotal)}</span></div>{rowDiscount > 0 && <div className="flex justify-between text-primary-foreground/65"><span>Sconti di riga</span><span className="font-mono">− {formatMoney(rowDiscount)}</span></div>}<div className="flex items-center justify-between gap-3 text-primary-foreground/65"><span>Sconto documento (€)</span><input type="number" value={globalDiscount} onChange={(e) => setGlobalDiscount(Number(e.target.value))} className="h-8 w-20 rounded border border-primary-foreground/20 bg-primary-foreground/10 px-2 text-right font-mono text-xs text-primary-foreground outline-none" /></div><div className="flex justify-between border-t border-primary-foreground/15 pt-3 text-primary-foreground/65"><span>IVA (proratizzata)</span><span className="font-mono">{formatMoney(vat)}</span></div><div className="mt-3 border-t border-secondary/40 pt-4"><div className="flex items-end justify-between"><span className="font-semibold">Totale</span><strong className="font-display text-3xl font-extrabold tracking-[-.04em]">{formatMoney(total)}</strong></div></div></div></section><section className="rounded-xl border border-border bg-card p-5 shadow-paper"><p className="mb-4 font-mono text-[10px] uppercase tracking-[.14em] text-accent">Date e stato</p><div className="space-y-4"><Field label="Data" type="date" value={date} onChange={setDate} /><Field label="Valido fino al" type="date" value={validUntil} onChange={setValidUntil} /><label className="block"><span className="mb-1.5 block text-xs font-semibold uppercase tracking-[.08em] text-muted-foreground">Stato</span><select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="h-11 w-full rounded-lg border border-input bg-background px-3.5 text-sm outline-none focus:border-secondary"><option value="draft">Bozza</option><option value="sent">Inviato</option><option value="accepted">Accettato</option><option value="rejected">Rifiutato</option></select></label></div></section><Button type="submit" disabled={createQuote.isPending || updateQuote.isPending} variant="gold" className="w-full py-3">{createQuote.isPending || updateQuote.isPending ? "Salvataggio..." : existing ? "Salva modifiche" : "Salva preventivo"} <Check className="h-4 w-4" /></Button></aside>
  </form>;
}

function NewQuotePage() {
  const [, setLocation] = useLocation();
  return <><div className="mb-7"><Link href="/quotes" className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Torna ai preventivi</Link></div><PageIntro eyebrow="Nuovo documento" title="Costruiamo un preventivo." description="Poche informazioni ben messe. Il resto lo tiene in ordine Preventiva-Mente." /><QuoteForm onSaved={(quote) => setLocation(`/quotes/${quote.id}`)} /></>;
}

function QuoteDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const { data: quote, isLoading, isError, refetch } = useGetQuote(id);
  const { data: profile } = useGetProfile();
  const updateQuote = useUpdateQuote();
  if (isLoading) return <LoadingState />;
  if (isError || !quote) return <ErrorState retry={refetch} />;
  return <><div className="no-print mb-7 flex flex-wrap items-center justify-between gap-3"><Link href="/quotes" className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Archivio</Link><div className="flex gap-2"><Button variant="secondary" onClick={() => window.print()}><Printer className="h-4 w-4" /> Stampa</Button><Button variant="gold" onClick={() => updateQuote.mutate({ id: quote.id, data: { clientId: quote.clientId, date: quote.date, validUntil: quote.validUntil, status: "sent", notes: quote.notes, terms: quote.terms, globalDiscount: quote.globalDiscount, items: quote.items.map(({ id: _id, total: _total, sortOrder: _sort, ...item }) => item) } })}>Segna come inviato</Button></div></div><div className="print-page mx-auto max-w-[900px] rounded-xl border border-border bg-card p-6 shadow-lift md:p-12"><div className="flex flex-col justify-between gap-8 border-b border-border pb-8 md:flex-row"><div><div className="mb-5 flex items-center gap-3">{profile?.logoUrl ? <img src={profile.logoUrl} alt="" className="h-10 w-10 rounded-xl object-cover" /> : <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary font-mono font-bold text-secondary">P</span>}<span className="font-display text-xl font-extrabold">{profile?.businessName || "La tua attività"}</span></div><p className="max-w-xs text-sm leading-6 text-muted-foreground">{profile?.address}, {profile?.postalCode} {profile?.city} ({profile?.province})<br />{profile?.email} · {profile?.phone}</p></div><div className="md:text-right"><p className="font-mono text-xs font-medium uppercase tracking-[.16em] text-accent">Preventivo</p><h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-.04em]">{quote.quoteNumber}</h1><p className="mt-2 text-sm text-muted-foreground">Emesso il {formatDate(quote.date)}<br />Valido fino al {formatDate(quote.validUntil)}</p><div className="mt-3 md:flex md:justify-end"><StatusChip status={quote.status} /></div></div></div><div className="grid gap-5 border-b border-border py-8 sm:grid-cols-2"><div><p className="mb-2 font-mono text-[10px] uppercase tracking-[.14em] text-muted-foreground">Preparato per</p><p className="font-display text-lg font-extrabold">{quote.clientName}</p></div><div className="sm:text-right"><p className="mb-2 font-mono text-[10px] uppercase tracking-[.14em] text-muted-foreground">Valore del progetto</p><p className="font-display text-3xl font-extrabold tracking-[-.04em] text-accent">{formatMoney(quote.total)}</p></div></div><div className="py-8"><div className="hidden grid-cols-[1fr_90px_110px_110px] gap-4 border-b border-border pb-3 text-[10px] font-bold uppercase tracking-[.12em] text-muted-foreground sm:grid"><span>Descrizione</span><span className="text-right">Quantità</span><span className="text-right">Unitario</span><span className="text-right">Totale</span></div>{quote.items.map((item) => <div key={item.id} className="grid gap-2 border-b border-border/70 py-4 sm:grid-cols-[1fr_90px_110px_110px] sm:gap-4"><div><p className="text-sm font-semibold">{item.description}</p><p className="text-xs text-muted-foreground">{item.unit}{item.discount ? ` · sconto ${item.discount}%` : ""}</p></div><span className="text-sm sm:text-right">{item.quantity}</span><span className="text-sm sm:text-right">{formatMoney(item.unitPrice)}</span><span className="font-mono text-sm sm:text-right">{formatMoney(item.total)}</span></div>)}</div><div className="ml-auto max-w-sm space-y-3 border-b border-border pb-8 text-sm"><div className="flex justify-between text-muted-foreground"><span>Subtotale</span><span className="font-mono">{formatMoney(quote.subtotal)}</span></div>{quote.discount > 0 && <div className="flex justify-between text-muted-foreground"><span>Sconti di riga</span><span className="font-mono">− {formatMoney(quote.discount)}</span></div>}{quote.globalDiscount > 0 && <div className="flex justify-between text-muted-foreground"><span>di cui sconto documento</span><span className="font-mono">− {formatMoney(quote.globalDiscount)}</span></div>}<div className="flex justify-between text-muted-foreground"><span>IVA</span><span className="font-mono">{formatMoney(quote.vat)}</span></div><div className="flex justify-between border-t border-border pt-4 font-bold"><span>Totale</span><span className="font-display text-xl">{formatMoney(quote.total)}</span></div></div><div className="grid gap-7 pt-8 sm:grid-cols-2"><div><p className="mb-2 font-mono text-[10px] uppercase tracking-[.14em] text-accent">Note</p><p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{quote.notes || "—"}</p></div><div><p className="mb-2 font-mono text-[10px] uppercase tracking-[.14em] text-accent">Termini di pagamento</p><p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{quote.terms || "—"}</p></div></div></div></>;
}

function ClientsPage() {
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Client | null>(null);
  const [showForm, setShowForm] = useState(false);
  const { data: clients, isLoading, isError, refetch } = useListClients(search ? { search } : undefined);
  const queryClient = useQueryClient();
  const deleteClient = useDeleteClient();
  return <><PageIntro eyebrow="Relazioni" title="Clienti" description="Le persone e le attività per cui il tuo lavoro prende forma." action={<Button variant="gold" onClick={() => { setEditing(null); setShowForm(true); }}><Plus className="h-[17px] w-[17px]" /> Nuovo cliente</Button>} />{(showForm || editing) && <ClientForm client={editing ?? undefined} onClose={() => { setShowForm(false); setEditing(null); }} onSaved={() => { setShowForm(false); setEditing(null); queryClient.invalidateQueries({ queryKey: getListClientsQueryKey() }); queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() }); }} />}<section className="rounded-xl border border-border bg-card shadow-paper"><div className="border-b border-border p-4"><div className="relative max-w-lg"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cerca tra i tuoi clienti..." className="h-11 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none focus:border-secondary" /></div></div>{isLoading ? <div className="p-5"><LoadingState /></div> : isError ? <div className="p-5"><ErrorState retry={refetch} /></div> : !clients?.length ? <div className="p-5"><EmptyState icon={Users} title={search ? "Nessun cliente trovato" : "Inizia dal tuo primo cliente"} description={search ? "Prova con un nome o un'azienda diversa." : "Salva i dettagli una volta, ritrovali in ogni preventivo."} action={!search ? <Button variant="primary" onClick={() => setShowForm(true)}><Plus className="h-4 w-4" /> Aggiungi cliente</Button> : undefined} /></div> : <div className="grid gap-px bg-border sm:grid-cols-2 xl:grid-cols-3">{clients.map((client) => <div key={client.id} className="group bg-card p-5 transition hover:bg-muted/30"><div className="mb-6 flex items-start justify-between"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted font-display text-sm font-extrabold text-accent">{initials(client.companyName || client.name)}</div><div className="flex gap-1 opacity-100 transition md:opacity-0 md:group-hover:opacity-100"><button onClick={() => { setEditing(client); setShowForm(false); }} className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"><Pencil className="h-4 w-4" /></button><button onClick={async () => {
            if (client.quoteCount > 0) { pushToast(`Non puoi eliminare ${client.companyName || client.name}: ha ${client.quoteCount} preventivi collegati. Elimina prima quelli o lascia il cliente in archivio.`, "error"); return; }
            const ok = await confirmAction({ title: "Eliminare questo cliente?", description: "L'azione non può essere annullata.", confirmLabel: "Elimina", danger: true });
            if (!ok) return;
            deleteClient.mutate({ id: client.id }, {
              onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListClientsQueryKey() }); queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() }); pushToast("Cliente eliminato"); },
              onError: (err: any) => { pushToast(err?.code === "23503" ? "Non puoi eliminare questo cliente: ha preventivi collegati." : "Errore durante l'eliminazione del cliente", "error"); },
            });
          }} className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 className="h-4 w-4" /></button></div></div><h3 className="font-display text-lg font-extrabold">{client.companyName || client.name}</h3>{client.companyName && <p className="mt-1 text-sm text-muted-foreground">{client.name}</p>}<div className="mt-5 space-y-2 text-xs text-muted-foreground"><p>{client.email || "Nessuna email"}</p><p>{client.phone || "Nessun telefono"}</p></div><div className="mt-5 flex items-center justify-between border-t border-border pt-4"><span className="font-mono text-[10px] uppercase tracking-[.1em] text-muted-foreground">Preventivi</span><span className="font-mono text-sm font-medium">{client.quoteCount}</span></div></div>)}</div>}</section></>;
}

function ClientForm({ client, onClose, onSaved }: { client?: Client; onClose: () => void; onSaved: () => void }) {
  const create = useCreateClient(); const update = useUpdateClient();
  const [form, setForm] = useState<ClientInput>({ name: client?.name ?? "", companyName: client?.companyName ?? "", vatNumber: client?.vatNumber ?? "", taxCode: client?.taxCode ?? "", address: client?.address ?? "", city: client?.city ?? "", postalCode: client?.postalCode ?? "", province: client?.province ?? "", email: client?.email ?? "", phone: client?.phone ?? "", notes: client?.notes ?? "" });
  const set = (key: keyof ClientInput) => (value: string) => setForm((current) => ({ ...current, [key]: value }));
  const submit = (event: FormEvent) => { event.preventDefault(); if (client) update.mutate({ id: client.id, data: form }, { onSuccess: () => { pushToast("Cliente aggiornato"); onSaved(); } }); else create.mutate({ data: form }, { onSuccess: () => { pushToast("Cliente creato"); onSaved(); } }); };
  return <section className="mb-7 rounded-xl border border-secondary/40 bg-secondary/10 p-5 shadow-paper md:p-6"><div className="mb-6 flex items-center justify-between"><div><p className="font-mono text-[10px] uppercase tracking-[.14em] text-accent">{client ? "Modifica anagrafica" : "Nuova anagrafica"}</p><h2 className="mt-1 font-display text-xl font-extrabold">{client ? "Aggiorna cliente" : "Aggiungi un cliente"}</h2></div><button onClick={onClose} className="rounded-lg p-2 text-muted-foreground hover:bg-muted"><X className="h-5 w-5" /></button></div><form onSubmit={submit} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"><Field label="Nome e cognome" value={form.name} onChange={set("name")} required /><Field label="Azienda" value={form.companyName} onChange={set("companyName")} placeholder="Facoltativo" /><Field label="Partita IVA" value={form.vatNumber} onChange={set("vatNumber")} /><Field label="Codice fiscale" value={form.taxCode} onChange={set("taxCode")} /><Field label="Indirizzo" value={form.address} onChange={set("address")} /><Field label="Città" value={form.city} onChange={set("city")} /><Field label="CAP" value={form.postalCode} onChange={set("postalCode")} /><Field label="Provincia" value={form.province} onChange={set("province")} /><Field label="Email" type="email" value={form.email} onChange={set("email")} /><Field label="Telefono" value={form.phone} onChange={set("phone")} /><TextArea label="Note" value={form.notes} onChange={set("notes")} className="md:col-span-2 xl:col-span-3" /><div className="flex justify-end gap-2 md:col-span-2 xl:col-span-3"><Button type="button" variant="ghost" onClick={onClose}>Annulla</Button><Button type="submit" variant="primary" disabled={create.isPending || update.isPending}>{create.isPending || update.isPending ? "Salvataggio..." : "Salva cliente"} <Check className="h-4 w-4" /></Button></div></form></section>;
}

function SettingsPage() {
  const { data: profile, isLoading, isError, refetch } = useGetProfile();
  const { data: entitlement } = useGetEntitlements();
  const queryClient = useQueryClient();
  if (isLoading) return <LoadingState />;
  if (isError || !profile) return <ErrorState retry={refetch} />;
  return <SettingsContent profile={profile} entitlement={entitlement} queryClient={queryClient} />;
}

function SettingsContent({ profile, entitlement, queryClient }: { profile: BusinessProfile; entitlement?: { isPremium: boolean; effectivePlan: string; rewardsUsedToday: number; rewardsLimit: number }; queryClient: ReturnType<typeof useQueryClient> }) {
  const [form, setForm] = useState<BusinessProfile>(profile);
  const [saved, setSaved] = useState(false);
  const update = useUpdateProfile();
  const claim = useClaimReward();
  const set = (key: keyof BusinessProfile) => (value: string) => setForm((current) => ({ ...current, [key]: key === "defaultVat" ? Number(value) : value }));
  const submit = (event: FormEvent) => { event.preventDefault(); update.mutate({ data: form }, { onSuccess: (next) => { setForm(next); setSaved(true); queryClient.invalidateQueries({ queryKey: getGetProfileQueryKey() }); setTimeout(() => setSaved(false), 2800); } }); };
  return <><PageIntro eyebrow="Il tuo spazio" title="Impostazioni" description="La base che rende ogni preventivo riconoscibile, preciso e tuo." /><div className="grid gap-7 xl:grid-cols-[minmax(0,1fr)_330px]"><form onSubmit={submit} className="space-y-7"><section className="rounded-xl border border-border bg-card p-5 shadow-paper md:p-7"><div className="mb-6"><p className="font-mono text-[10px] uppercase tracking-[.14em] text-accent">Profilo attività</p><h2 className="mt-1 font-display text-xl font-extrabold">I dettagli della tua firma</h2></div><div className="grid gap-5 md:grid-cols-2"><Field label="Nome attività" value={form.businessName} onChange={set("businessName")} required /><Field label="Titolare" value={form.ownerName} onChange={set("ownerName")} required /><Field label="Partita IVA" value={form.vatNumber} onChange={set("vatNumber")} /><Field label="Codice fiscale" value={form.taxCode} onChange={set("taxCode")} /><Field label="Indirizzo" value={form.address} onChange={set("address")} /><Field label="Città" value={form.city} onChange={set("city")} /><Field label="CAP" value={form.postalCode} onChange={set("postalCode")} /><Field label="Provincia" value={form.province} onChange={set("province")} /><Field label="Email" type="email" value={form.email} onChange={set("email")} /><Field label="Telefono" value={form.phone} onChange={set("phone")} /><Field label="Sito web" value={form.website} onChange={set("website")} /><Field label="Logo URL" value={form.logoUrl ?? ""} onChange={set("logoUrl")} /></div></section><section className="rounded-xl border border-border bg-card p-5 shadow-paper md:p-7"><div className="mb-6"><p className="font-mono text-[10px] uppercase tracking-[.14em] text-accent">Defaults</p><h2 className="mt-1 font-display text-xl font-extrabold">Parti sempre dal punto giusto</h2></div><div className="grid gap-5 md:grid-cols-2"><Field label="IVA predefinita %" type="number" value={form.defaultVat} onChange={set("defaultVat")} /><Field label="Colore principale" value={form.primaryColor} onChange={set("primaryColor")} placeholder="#1F3045" /><TextArea label="Termini di pagamento predefiniti" value={form.defaultPaymentTerms} onChange={set("defaultPaymentTerms")} /><TextArea label="Note predefinite" value={form.defaultNotes} onChange={set("defaultNotes")} /></div><div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-border pt-5"><span className={`text-xs font-semibold text-accent transition-opacity ${saved ? "opacity-100" : "opacity-0"}`}>Modifiche salvate</span><Button type="submit" variant="primary" disabled={update.isPending}>{update.isPending ? "Salvataggio..." : "Salva impostazioni"} <Check className="h-4 w-4" /></Button></div></section></form><aside className="space-y-5"><section className="overflow-hidden rounded-xl bg-primary p-6 text-primary-foreground shadow-lift"><div className="mb-8 flex items-center justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary"><Sparkles className="h-5 w-5" /></span><span className="rounded-full border border-primary-foreground/20 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[.1em]">{entitlement?.isPremium ? "Attivo" : "Free"}</span></div><h2 className="font-display text-2xl font-extrabold tracking-[-.03em]">{entitlement?.isPremium ? "Il tuo spazio è Premium." : "Più tempo per il lavoro vero."}</h2><p className="mt-3 text-sm leading-6 text-primary-foreground/65">{entitlement?.isPremium ? "Hai già tutti gli strumenti per lavorare senza interruzioni." : "Sblocca un'esperienza più ampia e continua a costruire con calma."}</p>{!entitlement?.isPremium && <button disabled={claim.isPending || (entitlement?.rewardsUsedToday ?? 0) >= (entitlement?.rewardsLimit ?? 1)} onClick={() => claim.mutate({ data: { providerRewardId: `preventiva-${Date.now()}`, completed: true } }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetEntitlementsQueryKey() }) })} className="mt-7 flex w-full items-center justify-center gap-2 rounded-lg bg-secondary px-3 py-3 text-sm font-bold text-secondary-foreground transition hover:brightness-95 disabled:opacity-50"><Zap className="h-4 w-4" /> {claim.isPending ? "Attivazione..." : "Attiva accesso di prova"}</button>}</section><section className="rounded-xl border border-border bg-card p-5 shadow-paper"><div className="flex items-center gap-3"><Archive className="h-4 w-4 text-accent" /><p className="font-bold">Stato del piano</p></div><div className="mt-5 space-y-3 text-sm"><div className="flex justify-between"><span className="text-muted-foreground">Piano</span><span className="font-mono text-xs">{entitlement?.effectivePlan ?? "FREE"}</span></div><div className="flex justify-between"><span className="text-muted-foreground">Reward oggi</span><span className="font-mono text-xs">{entitlement?.rewardsUsedToday ?? 0} / {entitlement?.rewardsLimit ?? 0}</span></div></div></section></aside></div></>;
}

function AppRouter() {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}><Shell><Switch><Route path="/" component={Dashboard} /><Route path="/quotes" component={QuotesPage} /><Route path="/quotes/new" component={NewQuotePage} /><Route path="/quotes/:id" component={QuoteDetailPage} /><Route path="/clients" component={ClientsPage} /><Route path="/settings" component={SettingsPage} /></Switch></Shell></ErrorBoundary>;
}

function Gate() {
  const { session, loading } = useAuth();
  if (loading) return <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Caricamento...</div>;
  if (!session) return <LoginScreen />;
  return <><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}><AppRouter /></WouterRouter><AppUpdateBanner /></>;
}

function App() {
  return <QueryClientProvider client={queryClient}><AuthProvider><Gate /></AuthProvider><Toaster /><ConfirmHost /></QueryClientProvider>;
}

export default App;
