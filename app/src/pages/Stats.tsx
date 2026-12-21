import { useMemo } from "react";
import { BarChart3, CreditCard, Percent, ReceiptText, TrendingUp, Users } from "lucide-react";
import { useListClients, useListQuotes } from "@/api";
import { EmptyState, ErrorState, LoadingState, PageIntro, formatMoney } from "@/ui";

const STATUS_LABELS: Record<string, string> = {
  draft: "Bozza",
  sent: "Inviato",
  accepted: "Accettato",
  rejected: "Rifiutato",
  expired: "Scaduto",
};

const monthFormat = new Intl.DateTimeFormat("it-IT", { month: "short", year: "2-digit" });

function monthKey(dateStr: string) {
  const d = new Date(dateStr);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function StatsPage() {
  const { data: quotes, isLoading, isError, refetch } = useListQuotes();
  const { data: clients } = useListClients();

  const stats = useMemo(() => {
    const list = quotes ?? [];
    const totalValue = list.reduce((sum, q) => sum + q.total, 0);
    const accepted = list.filter((q) => q.status === "accepted");
    const acceptedValue = accepted.reduce((sum, q) => sum + q.total, 0);
    const closed = list.filter((q) => q.status === "accepted" || q.status === "rejected" || q.status === "expired");
    const acceptanceRate = closed.length > 0 ? (accepted.length / closed.length) * 100 : 0;
    const avgValue = list.length > 0 ? totalValue / list.length : 0;

    const byStatus: Record<string, number> = {};
    for (const q of list) byStatus[q.status] = (byStatus[q.status] ?? 0) + 1;

    const monthMap = new Map<string, number>();
    for (const q of list) {
      const key = monthKey(q.date);
      monthMap.set(key, (monthMap.get(key) ?? 0) + q.total);
    }
    const months = Array.from(monthMap.keys()).sort().slice(-6);
    const monthly = months.map((key) => {
      const [y, m] = key.split("-").map(Number);
      return { key, label: monthFormat.format(new Date(y, m - 1, 1)), value: monthMap.get(key) ?? 0 };
    });
    const maxMonthly = Math.max(1, ...monthly.map((m) => m.value));

    const clientValue = new Map<number, { name: string; value: number; count: number }>();
    for (const q of list) {
      const entry = clientValue.get(q.clientId) ?? { name: q.clientName, value: 0, count: 0 };
      entry.value += q.total;
      entry.count += 1;
      clientValue.set(q.clientId, entry);
    }
    const topClients = Array.from(clientValue.values())
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    return { totalValue, acceptedValue, acceptanceRate, avgValue, byStatus, monthly, maxMonthly, topClients };
  }, [quotes]);

  if (isLoading) return <LoadingState />;
  if (isError) return <ErrorState retry={refetch} />;
  if ((quotes ?? []).length === 0) {
    return <>
      <PageIntro eyebrow="Portafoglio" title="Statistiche" description="L'andamento dei tuoi preventivi, un colpo d'occhio alla volta." />
      <EmptyState icon={BarChart3} title="Ancora nessun dato" description="Crea qualche preventivo per vedere qui le prime statistiche." />
    </>;
  }

  return <>
    <PageIntro eyebrow="Portafoglio" title="Statistiche" description="L'andamento dei tuoi preventivi, un colpo d'occhio alla volta." />
    <div className="space-y-7">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Valore totale", value: formatMoney(stats.totalValue), hint: "tutti i preventivi", icon: CreditCard },
          { label: "Valore accettato", value: formatMoney(stats.acceptedValue), hint: "preventivi accettati", icon: ReceiptText },
          { label: "Tasso di accettazione", value: `${stats.acceptanceRate.toFixed(0)}%`, hint: "su quelli chiusi", icon: Percent },
          { label: "Valore medio", value: formatMoney(stats.avgValue), hint: "per preventivo", icon: TrendingUp },
        ].map(({ label, value, hint, icon: Icon }) => (
          <div key={label} className="rounded-xl border border-border bg-card p-5 shadow-paper">
            <div className="mb-5 flex items-start justify-between">
              <span className="text-xs font-semibold uppercase tracking-[.08em] text-muted-foreground">{label}</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-accent"><Icon className="h-4 w-4" /></span>
            </div>
            <p className="font-display text-[1.75rem] font-extrabold tracking-[-.04em]">{value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-7 xl:grid-cols-[minmax(0,1.5fr)_minmax(260px,.8fr)]">
        <section className="rounded-xl border border-border bg-card p-5 shadow-paper md:p-6">
          <h2 className="font-display text-lg font-extrabold">Andamento mensile</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">Valore totale dei preventivi per mese</p>
          <div className="mt-6 flex h-48 items-end gap-3">
            {stats.monthly.map((m) => (
              <div key={m.key} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex h-36 w-full items-end">
                  <div
                    className="w-full rounded-t-md bg-accent/80 transition-all"
                    style={{ height: `${Math.max(4, (m.value / stats.maxMonthly) * 100)}%` }}
                    title={formatMoney(m.value)}
                  />
                </div>
                <span className="text-[10px] font-semibold uppercase text-muted-foreground">{m.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card p-5 shadow-paper md:p-6">
          <h2 className="font-display text-lg font-extrabold">Per stato</h2>
          <div className="mt-4 space-y-3">
            {Object.entries(stats.byStatus).map(([status, count]) => (
              <div key={status} className="flex items-center justify-between text-sm">
                <span className="font-medium">{STATUS_LABELS[status] ?? status}</span>
                <span className="font-mono text-muted-foreground">{count}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-border bg-card p-5 shadow-paper md:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Users className="h-4 w-4 text-accent" />
          <h2 className="font-display text-lg font-extrabold">Top clienti per valore</h2>
        </div>
        {stats.topClients.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nessun dato disponibile.</p>
        ) : (
          <div className="space-y-3">
            {stats.topClients.map((c) => (
              <div key={c.name} className="flex items-center justify-between border-b border-border pb-3 last:border-0 last:pb-0">
                <div>
                  <p className="text-sm font-semibold">{c.name}</p>
                  <p className="text-xs text-muted-foreground">{c.count} {c.count === 1 ? "preventivo" : "preventivi"}</p>
                </div>
                <span className="font-mono text-sm font-medium">{formatMoney(c.value)}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  </>;
}

export default StatsPage;
