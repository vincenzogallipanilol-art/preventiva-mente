import { Link } from "wouter";
import { BarChart3, BookOpen, CalendarDays, FilePlus2, ReceiptText, UserPlus, Users } from "lucide-react";
import { useGetDashboardSummary, useListClients, useListPriceItems, useListQuotes } from "@/api";
import { EmptyState, ErrorState, LoadingState, StatusChip, formatMoney } from "@/ui";

// Home mobile in stile "griglia", ispirata alla sezione Panoramica del mockup:
// pulsantoni colorati per le azioni principali, contatori rapidi, liste compatte.
// Interamente separata dalla Dashboard desktop, che resta invariata.
export function MobileHome() {
  const { data, isLoading, isError, refetch } = useGetDashboardSummary();
  const { data: clients } = useListClients();
  const { data: priceList } = useListPriceItems();
  const { data: pending } = useListQuotes({ status: "sent" });

  if (isLoading) return <LoadingState />;
  if (isError || !data) return <ErrorState retry={refetch} />;

  const recent = data.recentQuotes ?? [];
  const pendingList = (pending ?? []).slice(0, 4);
  const pendingTotal = (pending ?? []).reduce((sum, q) => sum + q.total, 0);

  return <div className="space-y-7 pb-4">
    <div className="grid grid-cols-2 gap-3">
      <Link href="/quotes/new" className="flex min-h-[118px] flex-col gap-1.5 rounded-card border border-primary bg-primary p-4 text-left text-primary-foreground shadow-paper">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-foreground/20"><FilePlus2 className="h-5 w-5" /></span>
        <b className="mt-1 text-[1rem] leading-tight">Nuovo preventivo</b>
        <span className="text-[.82rem] font-semibold text-primary-foreground/80">Voci, sconti e IVA in pochi tocchi</span>
      </Link>
      <Link href="/clients" className="flex min-h-[118px] flex-col gap-1.5 rounded-card border border-border bg-card p-4 text-left shadow-paper">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary"><UserPlus className="h-5 w-5" /></span>
        <b className="mt-1 text-[1rem] leading-tight">Nuova anagrafica</b>
        <span className="text-[.82rem] font-semibold text-muted-foreground">Contatti e dati fiscali completi</span>
      </Link>
      <Link href="/agenda" className="flex min-h-[118px] flex-col gap-1.5 rounded-card border border-border bg-card p-4 text-left shadow-paper">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent"><CalendarDays className="h-5 w-5" /></span>
        <b className="mt-1 text-[1rem] leading-tight">Agenda</b>
        <span className="text-[.82rem] font-semibold text-muted-foreground">Appuntamenti e scadenze</span>
      </Link>
      <Link href="/stats" className="flex min-h-[118px] flex-col gap-1.5 rounded-card border border-border bg-card p-4 text-left shadow-paper">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary-soft text-secondary"><BarChart3 className="h-5 w-5" /></span>
        <b className="mt-1 text-[1rem] leading-tight">Statistiche</b>
        <span className="text-[.82rem] font-semibold text-muted-foreground">Andamento dei tuoi preventivi</span>
      </Link>
    </div>

    <div className="grid grid-cols-2 gap-3">
      <Link href="/clients" className="flex min-h-[64px] items-center gap-2.5 rounded-2xl border border-border bg-card px-4 py-3 text-sm font-extrabold">
        <Users className="h-5 w-5 text-muted-foreground" /> Clienti
        <span className="ml-auto rounded-full bg-card2 px-2.5 py-1 text-xs font-extrabold text-muted-foreground">{clients?.length ?? 0}</span>
      </Link>
      <Link href="/pricelist" className="flex min-h-[64px] items-center gap-2.5 rounded-2xl border border-border bg-card px-4 py-3 text-sm font-extrabold">
        <BookOpen className="h-5 w-5 text-muted-foreground" /> Listino
        <span className="ml-auto rounded-full bg-card2 px-2.5 py-1 text-xs font-extrabold text-muted-foreground">{priceList?.length ?? 0}</span>
      </Link>
    </div>

    <section>
      <div className="mb-3 flex items-baseline justify-between"><h2 className="font-display text-[1.05rem] font-extrabold">In attesa di risposta</h2><span className="font-mono text-sm font-extrabold text-primary">{formatMoney(pendingTotal)}</span></div>
      {pendingList.length === 0 ? <EmptyState icon={ReceiptText} title="Niente in sospeso" description="I preventivi inviati e in attesa di risposta appariranno qui." /> : <div className="space-y-2.5">
        {pendingList.map((q) => <Link key={q.id} href={`/quotes/${q.id}`} className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3.5">
          <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-secondary-soft text-sm font-extrabold text-secondary">{q.clientName.slice(0, 2).toUpperCase()}</span>
          <div className="min-w-0 flex-1"><b className="block truncate text-sm">{q.clientName}</b><span className="mt-0.5 block text-xs font-semibold text-muted-foreground">{q.quoteNumber}</span></div>
          <div className="text-right"><b className="block font-mono text-sm">{formatMoney(q.total)}</b><StatusChip status={q.status} /></div>
        </Link>)}
      </div>}
      <Link href="/quotes" className="mt-3 block rounded-2xl border border-border bg-card py-3 text-center text-sm font-extrabold text-foreground">Vedi tutti i preventivi</Link>
    </section>

    <section>
      <div className="mb-3 flex items-baseline justify-between"><h2 className="font-display text-[1.05rem] font-extrabold">Attività recente</h2><Link href="/quotes" className="text-xs font-bold text-primary">Vedi tutti</Link></div>
      {recent.length === 0 ? <EmptyState icon={ReceiptText} title="Il primo preventivo parte da qui" description="Dai forma al tuo prossimo incarico in pochi minuti." /> : <div className="space-y-2.5">
        {recent.map((q) => <Link key={q.id} href={`/quotes/${q.id}`} className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3.5">
          <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-primary-soft text-sm font-extrabold text-primary">{q.clientName.slice(0, 2).toUpperCase()}</span>
          <div className="min-w-0 flex-1"><b className="block truncate text-sm">{q.clientName}</b><span className="mt-0.5 block text-xs font-semibold text-muted-foreground">{q.quoteNumber}</span></div>
          <div className="text-right"><b className="block font-mono text-sm">{formatMoney(q.total)}</b><StatusChip status={q.status} /></div>
        </Link>)}
      </div>}
    </section>
  </div>;
}

export default MobileHome;
