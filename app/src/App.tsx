import { type ReactNode, useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Link, Route, Router as WouterRouter, Switch, useLocation } from "wouter";
import {
  ArrowUpRight, BarChart3, BookOpen, CalendarDays, ChevronRight, LayoutDashboard, LifeBuoy, LogOut, Menu, Plus, ReceiptText, Settings2, ShieldCheck, Sliders, Sparkles, Users, X,
} from "lucide-react";
import { useGetProfile, useIsAdmin } from "@/api";
import { AuthProvider, LoginScreen, useAuth } from "@/auth";
import { supabase } from "@/supabaseClient";
import { ConfirmHost, ErrorBoundary, NotificationBell, Toaster, initials } from "@/ui";
import Dashboard from "@/pages/Dashboard";
import { NewQuotePage, QuoteDetailPage, QuoteEditPage, QuotesPage } from "@/pages/Quotes";
import ClientsPage from "@/pages/Clients";
import PriceListPage from "@/pages/PriceList";
import AgendaPage from "@/pages/Agenda";
import StatsPage from "@/pages/Stats";
import HelpPage from "@/pages/Help";
import { AdminFormsPage, AdminSettingsPage, AdminUsersPage } from "@/pages/Admin";
import SettingsPage from "@/pages/Settings";
import { AppUpdateBanner } from "@/ui";

const queryClient = new QueryClient();

function Shell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data: profile } = useGetProfile();
  const { data: isAdmin } = useIsAdmin();
  const { session } = useAuth();
  const accountName = (session?.user.user_metadata?.full_name as string) || (session?.user.user_metadata?.name as string) || "";
  const accountEmail = session?.user.email ?? "";
  const displayName = profile?.ownerName?.trim() || accountName || accountEmail || "Il tuo profilo";
  useEffect(() => { setMobileOpen(false); }, [location]);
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
      <div className="mb-10 flex items-center justify-between px-3"><Link href="/" className="flex items-center gap-3 text-sidebar-foreground"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-primary"><span className="font-mono text-sm font-bold">P</span></span><span><span className="block font-display text-[15px] font-extrabold tracking-[-.02em]">Preventiva<span className="text-secondary">-Mente</span></span><span className="mt-0.5 block font-mono text-[9px] uppercase tracking-[.16em] text-sidebar-foreground/50">il tuo gestionale preventivi</span></span></Link><button onClick={() => setMobileOpen(false)} className="rounded p-1 text-sidebar-foreground/60 md:hidden"><X className="h-5 w-5" /></button></div>
      <p className="px-3 pb-3 font-mono text-[10px] uppercase tracking-[.18em] text-sidebar-foreground/40">Menu</p>
      <nav className="space-y-1">{nav.map(({ href, label, icon: Icon }) => <Link key={href} href={href} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${location === href ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/65 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"}`}><Icon className="h-[17px] w-[17px]" />{label}{location === href && <ChevronRight className="ml-auto h-3.5 w-3.5 text-secondary" />}</Link>)}</nav>
      <p className="mt-8 px-3 pb-3 font-mono text-[10px] uppercase tracking-[.18em] text-sidebar-foreground/40">Assistenza</p>
      <nav className="space-y-1"><Link href="/assistenza" onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${location === "/assistenza" ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/65 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"}`}><LifeBuoy className="h-[17px] w-[17px]" />Portale assistenza</Link></nav>
      {isAdmin && <>
        <p className="mt-8 px-3 pb-3 font-mono text-[10px] uppercase tracking-[.18em] text-sidebar-foreground/40">Sviluppatore</p>
        <nav className="space-y-1">{adminNav.map(({ href, label, icon: Icon }) => <Link key={href} href={href} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${location === href ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/65 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"}`}><Icon className="h-[17px] w-[17px]" />{label}</Link>)}</nav>
      </>}
      <p className="mt-8 px-3 pb-3 font-mono text-[10px] uppercase tracking-[.18em] text-sidebar-foreground/40">Impostazioni</p>
      <nav className="space-y-1"><Link href="/settings" onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${location === "/settings" ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/65 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"}`}><Settings2 className="h-[17px] w-[17px]" />Impostazioni</Link></nav>
      <div className="mt-auto rounded-xl border border-sidebar-border bg-sidebar-accent/60 p-4"><div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg bg-secondary/15 text-secondary"><Sparkles className="h-4 w-4" /></div><p className="text-sm font-bold">Più spazio al lavoro vero.</p><p className="mt-1 text-xs leading-5 text-sidebar-foreground/55">Scopri Preventiva-Mente Premium.</p><Link href="/settings" onClick={() => { setMobileOpen(false); try { sessionStorage.setItem("pm-scroll-to", "piano"); } catch { /* noop */ } }} className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-secondary">Vedi Premium <ArrowUpRight className="h-3.5 w-3.5" /></Link></div>
      <div className="mt-5 flex items-center gap-3 border-t border-sidebar-border pt-4"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary font-display text-xs font-extrabold text-primary">{initials(displayName)}</div><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold">{displayName}</p><p className="truncate text-[11px] text-sidebar-foreground/45">{accountEmail || profile?.businessName || "La tua attività"}</p></div><button onClick={() => supabase.auth.signOut()} title="Esci" className="rounded p-1.5 text-sidebar-foreground/50 hover:bg-sidebar-accent hover:text-sidebar-foreground"><LogOut className="h-4 w-4" /></button></div>
    </aside>
    {mobileOpen && <button aria-label="Chiudi menu" onClick={() => setMobileOpen(false)} className="fixed inset-0 z-40 bg-primary/35 md:hidden" />}
    <main className="min-w-0 flex-1"><header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-border/70 bg-background/90 px-5 backdrop-blur md:px-10"><button onClick={() => setMobileOpen(true)} className="rounded-lg p-2 text-muted-foreground hover:bg-muted md:hidden"><Menu className="h-5 w-5" /></button><div className="hidden items-center gap-2 text-xs text-muted-foreground md:flex"><span className="h-1.5 w-1.5 rounded-full bg-accent" /> Tutto sotto controllo</div><div className="ml-auto flex items-center gap-2"><NotificationBell /><Link href="/quotes/new" className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground shadow-paper transition hover:opacity-90"><Plus className="h-4 w-4" /><span className="hidden sm:inline">Nuovo preventivo</span></Link></div></header><div className="mx-auto max-w-[1440px] px-5 py-8 md:px-10 md:py-10">{children}</div></main>
  </div>;
}

function AppRouter() {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}><Shell><Switch><Route path="/" component={Dashboard} /><Route path="/quotes" component={QuotesPage} /><Route path="/quotes/new" component={NewQuotePage} /><Route path="/quotes/:id/edit"><QuoteEditPage /></Route><Route path="/quotes/:id"><QuoteDetailPage /></Route><Route path="/clients" component={ClientsPage} /><Route path="/pricelist" component={PriceListPage} /><Route path="/agenda" component={AgendaPage} /><Route path="/stats" component={StatsPage} /><Route path="/assistenza" component={HelpPage} /><Route path="/admin/users" component={AdminUsersPage} /><Route path="/admin/settings" component={AdminSettingsPage} /><Route path="/admin/forms" component={AdminFormsPage} /><Route path="/settings" component={SettingsPage} /></Switch></Shell></ErrorBoundary>;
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
