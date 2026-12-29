import { Suspense, lazy, type ReactNode, useEffect, useRef, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Link, Route, Router as WouterRouter, Switch, useLocation } from "wouter";
import {
  ArrowUpRight, BarChart3, BookOpen, CalendarDays, ChevronRight, Home, LayoutDashboard, LifeBuoy, LogOut, Menu, MonitorSmartphone, MoreHorizontal, Plus, ReceiptText, Settings2, ShieldCheck, Sliders, Smartphone, Sparkles, Users, X,
} from "lucide-react";
import { useGetProfile, useIsAdmin } from "@/api";
import { AuthProvider, LoginScreen, useAuth } from "@/auth";
import { supabase } from "@/supabaseClient";
import { ConfirmHost, ErrorBoundary, NotificationBell, Toaster, initials } from "@/ui";

// ---------- Modalità vista: auto (responsive) oppure forzata desktop su mobile ----------
const VIEW_MODE_KEY = "pm_view_mode";
function useViewMode() {
  const [mode, setModeState] = useState<"auto" | "desktop">(() => (localStorage.getItem(VIEW_MODE_KEY) === "desktop" ? "desktop" : "auto"));
  const setMode = (next: "auto" | "desktop") => { localStorage.setItem(VIEW_MODE_KEY, next); setModeState(next); };
  return { mode, setMode };
}
function useIsMobileViewport() {
  const [isMobile, setIsMobile] = useState(() => typeof window !== "undefined" && window.innerWidth < 768);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const onChange = () => setIsMobile(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return isMobile;
}
import Dashboard from "@/pages/Dashboard";
import MobileHome from "@/pages/MobileHome";
import { NewQuotePage, QuoteDetailPage, QuotesPage } from "@/pages/Quotes";
import ClientsPage from "@/pages/Clients";
const PriceListPage = lazy(() => import("@/pages/PriceList"));
const AgendaPage = lazy(() => import("@/pages/Agenda"));
const StatsPage = lazy(() => import("@/pages/Stats"));
const HelpPage = lazy(() => import("@/pages/Help"));
const AdminUsersPage = lazy(() => import("@/pages/Admin").then((m) => ({ default: m.AdminUsersPage })));
const AdminSettingsPage = lazy(() => import("@/pages/Admin").then((m) => ({ default: m.AdminSettingsPage })));
const AdminFormsPage = lazy(() => import("@/pages/Admin").then((m) => ({ default: m.AdminFormsPage })));
const SettingsPage = lazy(() => import("@/pages/Settings"));
import { AppUpdateBanner } from "@/ui";

const queryClient = new QueryClient();

function DesktopShell({ children, onSwitchToMobile }: { children: ReactNode; onSwitchToMobile?: () => void }) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data: profile } = useGetProfile();
  const { data: isAdmin } = useIsAdmin();
  const nav = [
    { href: "/", label: "Panoramica", icon: LayoutDashboard },
    { href: "/quotes", label: "Preventivi", icon: ReceiptText },
    { href: "/clients", label: "Clienti", icon: Users },
    { href: "/pricelist", label: "Listino", icon: BookOpen },
    { href: "/agenda", label: "Agenda", icon: CalendarDays },
    { href: "/stats", label: "Statistiche", icon: BarChart3 },
  ];
  const adminNav = [
    { href: "/admin/users", label: "Utenti", icon: Users },
    { href: "/admin/settings", label: "Parametri", icon: Sliders },
    { href: "/admin/forms", label: "Form", icon: ShieldCheck },
  ];
  return <div className="app-shell paper-grain flex min-h-screen">
    <aside className={`fixed inset-y-0 left-0 z-50 flex w-[250px] flex-col bg-sidebar px-4 py-5 text-sidebar-foreground transition-transform duration-300 md:sticky md:top-0 md:flex ${mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}>
      <div className="mb-10 flex items-center justify-between px-3"><Link href="/" className="flex items-center gap-3 text-sidebar-foreground"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-primary"><span className="font-mono text-sm font-bold">P</span></span><span><span className="block font-display text-[15px] font-extrabold tracking-[-.02em]">Preventiva<span className="text-secondary">-Mente</span></span><span className="mt-0.5 block font-mono text-[9px] uppercase tracking-[.16em] text-sidebar-foreground/50">desk companion</span></span></Link><button onClick={() => setMobileOpen(false)} className="rounded p-1 text-sidebar-foreground/60 md:hidden"><X className="h-5 w-5" /></button></div>
      <p className="px-3 pb-3 font-mono text-[10px] uppercase tracking-[.18em] text-sidebar-foreground/40">Workspace</p>
      <nav className="space-y-1">{nav.map(({ href, label, icon: Icon }) => <Link key={href} href={href} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${location === href ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/65 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"}`}><Icon className="h-[17px] w-[17px]" />{label}{location === href && <ChevronRight className="ml-auto h-3.5 w-3.5 text-secondary" />}</Link>)}</nav>
      <p className="mt-8 px-3 pb-3 font-mono text-[10px] uppercase tracking-[.18em] text-sidebar-foreground/40">Assistenza</p>
      <nav className="space-y-1"><Link href="/assistenza" className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${location === "/assistenza" ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/65 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"}`}><LifeBuoy className="h-[17px] w-[17px]" />Portale assistenza</Link></nav>
      {isAdmin && <>
        <p className="mt-8 px-3 pb-3 font-mono text-[10px] uppercase tracking-[.18em] text-sidebar-foreground/40">Sviluppatore</p>
        <nav className="space-y-1">{adminNav.map(({ href, label, icon: Icon }) => <Link key={href} href={href} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${location === href ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/65 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"}`}><Icon className="h-[17px] w-[17px]" />{label}</Link>)}</nav>
      </>}
      <p className="mt-8 px-3 pb-3 font-mono text-[10px] uppercase tracking-[.18em] text-sidebar-foreground/40">Impostazioni</p>
      <nav className="space-y-1"><Link href="/settings" className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${location === "/settings" ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/65 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"}`}><Settings2 className="h-[17px] w-[17px]" />Impostazioni</Link></nav>
      <div className="mt-auto rounded-xl border border-sidebar-border bg-sidebar-accent/60 p-4"><div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-secondary/15 text-secondary"><Sparkles className="h-4 w-4" /></div><p className="text-sm font-bold">Più spazio al lavoro vero.</p><p className="mt-1 text-xs leading-5 text-sidebar-foreground/55">Scopri Preventiva-Mente Premium.</p><Link href="/settings" className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-secondary">Vedi Premium <ArrowUpRight className="h-3.5 w-3.5" /></Link></div>
      {onSwitchToMobile && <button onClick={onSwitchToMobile} className="mt-4 flex items-center gap-2 rounded-xl border border-sidebar-border px-3 py-2.5 text-xs font-bold text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"><Smartphone className="h-4 w-4" /> Torna alla modalità mobile</button>}
      <div className="mt-5 flex items-center gap-3 border-t border-sidebar-border pt-4"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary font-display text-xs font-extrabold text-primary">{initials(profile?.ownerName || profile?.businessName)}</div><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold">{profile?.ownerName || "Il tuo profilo"}</p><p className="truncate text-[11px] text-sidebar-foreground/45">{profile?.businessName || "La tua attività"}</p></div><button onClick={() => supabase.auth.signOut()} title="Esci" aria-label="Esci dall'account" className="rounded p-1.5 text-sidebar-foreground/50 hover:bg-sidebar-accent hover:text-sidebar-foreground"><LogOut className="h-4 w-4" /></button></div>
    </aside>
    {mobileOpen && <button aria-label="Chiudi menu" onClick={() => setMobileOpen(false)} className="fixed inset-0 z-40 bg-primary/35 md:hidden" />}
    <main className="min-w-0 flex-1"><header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-border/70 bg-background/90 px-5 backdrop-blur md:px-10"><button onClick={() => setMobileOpen(true)} aria-label="Apri menu" className="rounded-lg p-2 text-muted-foreground hover:bg-muted md:hidden"><Menu className="h-5 w-5" /></button><div className="hidden items-center gap-2 text-xs text-muted-foreground md:flex"><span className="h-1.5 w-1.5 rounded-full bg-accent" /> Tutto sotto controllo</div><div className="ml-auto flex items-center gap-2">{onSwitchToMobile && <button onClick={onSwitchToMobile} title="Torna alla modalità mobile" aria-label="Torna alla modalità mobile" className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:bg-muted hover:text-foreground"><Smartphone className="h-[18px] w-[18px]" /></button>}<NotificationBell /><Link href="/quotes/new" className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground shadow-paper transition hover:opacity-90"><Plus className="h-4 w-4" /><span className="hidden sm:inline">Nuovo preventivo</span></Link></div></header><div className="mx-auto max-w-[1440px] px-5 py-8 md:px-10 md:py-10">{children}</div></main>
  </div>;
}

// ---------- Shell mobile: ispirato al mockup (appbar + menu profilo + barra pillola in basso) ----------
// Le 3 sezioni a scorrimento laterale (come nel mockup): Preventivi | Home | Clienti.
const MOBILE_SWIPE_PAGES: { href: string; label: string; Component: () => ReactNode }[] = [
  { href: "/quotes", label: "Preventivi", Component: QuotesPage },
  { href: "/", label: "Home", Component: MobileHome },
  { href: "/clients", label: "Clienti", Component: ClientsPage },
];
const MOBILE_MORE = [
  { href: "/pricelist", label: "Listino", icon: BookOpen },
  { href: "/stats", label: "Statistiche", icon: BarChart3 },
  { href: "/assistenza", label: "Portale assistenza", icon: LifeBuoy },
  { href: "/settings", label: "Impostazioni", icon: Settings2 },
];

function MobileProfileMenu({ onSwitchToDesktop }: { onSwitchToDesktop: () => void }) {
  const [open, setOpen] = useState(false);
  const { data: profile } = useGetProfile();
  const { data: isAdmin } = useIsAdmin();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);
  const item = (href: string, label: string, Icon: typeof Settings2, onClick?: () => void) => (
    <Link href={href} onClick={() => { setOpen(false); onClick?.(); }} className="flex min-h-[52px] w-full items-center gap-3 rounded-xl px-2.5 py-3 text-left text-sm font-bold text-foreground hover:bg-card2">
      <Icon className="h-5 w-5 text-muted-foreground" />{label}<ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
    </Link>
  );
  return <div className="relative" ref={ref}>
    <button onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open} aria-label="Apri il menù del profilo" className="relative flex h-11 w-11 items-center justify-center rounded-full border-2 border-card bg-primary font-display text-sm font-extrabold text-primary-foreground shadow-paper">
      {initials(profile?.ownerName || profile?.businessName)}
      <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-[#37b26d]" />
    </button>
    {open && <div role="menu" className="absolute right-0 top-[calc(100%+10px)] z-50 w-[min(300px,86vw)] max-h-[78dvh] overflow-auto rounded-card border border-border bg-card p-2 shadow-lift">
      <div className="mb-1.5 flex items-center gap-3 border-b border-border px-2.5 pb-3 pt-1">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary font-display text-sm font-extrabold text-primary-foreground">{initials(profile?.ownerName || profile?.businessName)}</span>
        <div className="min-w-0"><b className="block truncate text-sm">{profile?.businessName || "La tua attività"}</b><span className="block truncate text-xs text-muted-foreground">{profile?.ownerName || ""}</span></div>
      </div>
      {item("/settings", "Impostazioni", Settings2)}
      {item("/assistenza", "Portale assistenza", LifeBuoy)}
      {isAdmin && <><p className="px-2.5 pb-1 pt-2 text-[.7rem] font-extrabold uppercase tracking-[.08em] text-muted-foreground">Sviluppatore</p>{item("/admin/users", "Area sviluppatore", ShieldCheck)}</>}
      <button onClick={() => { setOpen(false); onSwitchToDesktop(); }} className="flex min-h-[52px] w-full items-center gap-3 rounded-xl px-2.5 py-3 text-left text-sm font-bold text-foreground hover:bg-card2"><MonitorSmartphone className="h-5 w-5 text-muted-foreground" />Passa alla modalità PC</button>
      <div className="my-1.5 h-px bg-border" />
      <button onClick={() => { setOpen(false); supabase.auth.signOut(); }} className="flex min-h-[52px] w-full items-center gap-3 rounded-xl px-2.5 py-3 text-left text-sm font-bold text-destructive hover:bg-destructive-soft"><LogOut className="h-5 w-5" />Esci</button>
    </div>}
  </div>;
}

function greeting() {
  const h = new Date().getHours();
  if (h < 6) return "Buonanotte";
  if (h < 13) return "Buongiorno";
  if (h < 18) return "Buon pomeriggio";
  return "Buonasera";
}

function MobileShell({ children, onSwitchToDesktop }: { children: ReactNode; onSwitchToDesktop: () => void }) {
  const [location, setLocation] = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const { data: profile } = useGetProfile();
  const dateLabel = new Intl.DateTimeFormat("it-IT", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
  const isMoreActive = MOBILE_MORE.some((item) => item.href === location);
  const swipeIndex = MOBILE_SWIPE_PAGES.findIndex((p) => p.href === location);
  const isSwipePage = swipeIndex !== -1;
  const containerRef = useRef<HTMLDivElement>(null);
  const programmaticScroll = useRef(false);
  const scrollTimeout = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    const el = containerRef.current;
    if (!isSwipePage || !el) return;
    const target = swipeIndex * el.clientWidth;
    if (Math.abs(el.scrollLeft - target) > 4) {
      programmaticScroll.current = true;
      el.scrollTo({ left: target, behavior: "auto" });
      setTimeout(() => { programmaticScroll.current = false; }, 60);
    }
  }, [isSwipePage, swipeIndex]);

  const onScroll = () => {
    if (programmaticScroll.current) return;
    if (scrollTimeout.current) clearTimeout(scrollTimeout.current);
    scrollTimeout.current = setTimeout(() => {
      const el = containerRef.current;
      if (!el || el.clientWidth === 0) return;
      const idx = Math.round(el.scrollLeft / el.clientWidth);
      const page = MOBILE_SWIPE_PAGES[idx];
      if (page && page.href !== location) setLocation(page.href);
    }, 120);
  };

  const goTo = (idx: number) => {
    const el = containerRef.current;
    const page = MOBILE_SWIPE_PAGES[idx];
    if (!el || !page) return;
    programmaticScroll.current = true;
    el.scrollTo({ left: idx * el.clientWidth, behavior: "smooth" });
    setLocation(page.href);
    setTimeout(() => { programmaticScroll.current = false; }, 400);
  };

  return <div className="flex min-h-screen flex-col bg-background">
    <header className="sticky top-0 z-30 bg-background/95 px-4 pb-2 pt-4 backdrop-blur">
      <div className="mx-auto flex max-w-[640px] items-center gap-2.5">
        <div className="min-w-0 flex-1">
          <p className="text-[.8rem] font-bold capitalize text-muted-foreground">{dateLabel}</p>
          <h1 className="truncate text-[1.3rem] font-extrabold tracking-[-.02em] text-foreground">{greeting()}{profile?.ownerName ? `, ${profile.ownerName.split(" ")[0]}` : ""}</h1>
        </div>
        <NotificationBell />
        <MobileProfileMenu onSwitchToDesktop={onSwitchToDesktop} />
      </div>
      {isSwipePage && <nav aria-label="Sezioni" role="tablist" className="mx-auto mt-3 flex max-w-[640px] items-center justify-between gap-1">
        {MOBILE_SWIPE_PAGES.map((page, i) => page.label === "Home" ? (
          <button key={page.href} role="tab" aria-selected={i === swipeIndex} aria-label="Home" onClick={() => goTo(i)} className={`mx-1 flex h-12 w-12 flex-none items-center justify-center rounded-full bg-primary text-primary-foreground shadow-paper transition ${i === swipeIndex ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : "opacity-90"}`}>
            <Home className="h-5 w-5" />
          </button>
        ) : (
          <button key={page.href} role="tab" aria-selected={i === swipeIndex} onClick={() => goTo(i)} className={`min-h-[44px] flex-1 rounded-full px-3 text-[.85rem] font-extrabold transition ${i === swipeIndex ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground border border-border"}`}>{page.label}</button>
        ))}
      </nav>}
    </header>
    {isSwipePage ? <main ref={containerRef} onScroll={onScroll} className="flex flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {MOBILE_SWIPE_PAGES.map(({ href, Component }) => <div key={href} className="box-border w-full flex-none snap-start overflow-y-auto px-4 pb-28 pt-1" style={{ flexBasis: "100%" }}>
        <div className="mx-auto max-w-[640px]"><Component /></div>
      </div>)}
    </main> : <main className="mx-auto w-full max-w-[640px] flex-1 px-4 pb-28 pt-1">{children}</main>}
    <nav aria-label="Altre sezioni" className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 px-3 pb-[max(.6rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur">
      <div className="mx-auto flex max-w-[640px] items-center justify-between gap-1">
        <Link href="/agenda" className={`flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-[.68rem] font-bold ${location === "/agenda" ? "text-primary" : "text-muted-foreground"}`}><CalendarDays className="h-5 w-5" />Agenda</Link>
        <button onClick={() => setMoreOpen(true)} className={`flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-[.68rem] font-bold ${isMoreActive ? "text-primary" : "text-muted-foreground"}`}><MoreHorizontal className="h-5 w-5" />Altro</button>
      </div>
    </nav>
    {moreOpen && <div className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/50" onClick={() => setMoreOpen(false)}>
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-[560px] rounded-t-3xl border border-border bg-card p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-lift">
        <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-border" />
        <div className="grid gap-2">
          {MOBILE_MORE.map(({ href, label, icon: Icon }) => <Link key={href} href={href} onClick={() => setMoreOpen(false)} className="flex min-h-[58px] items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-sm font-extrabold text-foreground"><Icon className="h-5 w-5 text-muted-foreground" />{label}</Link>)}
        </div>
      </div>
    </div>}
  </div>;
}

function AppRouter() {
  const [location] = useLocation();
  const { mode, setMode } = useViewMode();
  const isMobileViewport = useIsMobileViewport();
  const routes = <Suspense fallback={<div className="p-10 text-center text-sm font-semibold text-muted-foreground">Caricamento...</div>}><Switch><Route path="/" component={Dashboard} /><Route path="/quotes" component={QuotesPage} /><Route path="/quotes/new" component={NewQuotePage} /><Route path="/quotes/:id" component={QuoteDetailPage} /><Route path="/clients" component={ClientsPage} /><Route path="/pricelist" component={PriceListPage} /><Route path="/agenda" component={AgendaPage} /><Route path="/stats" component={StatsPage} /><Route path="/assistenza" component={HelpPage} /><Route path="/admin/users" component={AdminUsersPage} /><Route path="/admin/settings" component={AdminSettingsPage} /><Route path="/admin/forms" component={AdminFormsPage} /><Route path="/settings" component={SettingsPage} /></Switch></Suspense>;
  const showMobileShell = isMobileViewport && mode !== "desktop";
  return <ErrorBoundary resetKey={location}>
    {showMobileShell
      ? <MobileShell onSwitchToDesktop={() => setMode("desktop")}>{routes}</MobileShell>
      : <DesktopShell onSwitchToMobile={isMobileViewport ? () => setMode("auto") : undefined}>{routes}</DesktopShell>}
  </ErrorBoundary>;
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
