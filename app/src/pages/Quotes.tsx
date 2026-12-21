import { type FormEvent, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useParams } from "wouter";
import {
  ArrowLeft, Check, CircleHelp, Copy, Download, Filter, Pencil, Plus, ReceiptText, Search, Send, Trash2, Users, X,
} from "lucide-react";
import {
  getGetDashboardSummaryQueryKey, getListQuotesQueryKey,
  useCreateQuote, useDeleteQuote, useDuplicateQuote, useGetProfile, useGetQuote,
  useListClients, useListPriceItems, useListQuotes, useUpdateQuote,
  type Quote, type QuoteInput, type QuoteItemInput,
} from "@/api";
import { calculateItem, calculateQuote } from "@/quoteMath";
import { ClientForm } from "@/pages/Clients";
import { dateRomePlusDays, todayRome } from "@/validate";
import {
  Button, EmptyState, ErrorState, Field, LoadingState, PageIntro, StatusChip, TextArea,
  confirmAction, formatDate, formatMoney, pushToast,
} from "@/ui";

export function QuotesPage() {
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
        {quotes.map((quote) => <div key={quote.id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 border-b border-border px-5 py-4 md:grid-cols-[1.15fr_1.4fr_.9fr_1fr_144px] md:gap-4">
          <Link href={`/quotes/${quote.id}`} className="min-w-0"><span className="font-mono text-xs font-medium text-accent">{quote.quoteNumber}</span><span className="mt-1 block truncate text-sm font-semibold">{quote.clientName}</span><span className="mt-1 block text-xs text-muted-foreground md:hidden">{formatDate(quote.date)} · {formatMoney(quote.total)}</span></Link>
          <span className="hidden text-sm md:block">{quote.clientName}</span><span className="hidden text-sm text-muted-foreground md:block">{formatDate(quote.date)}</span><span className="justify-self-end md:justify-self-start"><StatusChip status={quote.status} /></span>
          <div className="col-span-2 flex items-center justify-end gap-1 md:col-span-1"><span className="mr-2 hidden font-mono text-sm font-medium md:block">{formatMoney(quote.total)}</span><Link title="Modifica preventivo" href={`/quotes/${quote.id}/edit`} className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"><Pencil className="h-4 w-4" /></Link><button title="Duplica preventivo" disabled={duplicateQuote.isPending} onClick={() => duplicateQuote.mutate({ id: quote.id }, { onSuccess: (newQuote) => { refresh(); setLocation(`/quotes/${newQuote.id}`); } })} className="rounded-lg p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"><Copy className="h-4 w-4" /></button><button title="Elimina preventivo" disabled={deleteQuote.isPending} onClick={async () => { const ok = await confirmAction({ title: "Eliminare questo preventivo?", description: "L'azione non può essere annullata.", confirmLabel: "Elimina", danger: true }); if (ok) deleteQuote.mutate({ id: quote.id }, { onSuccess: () => { refresh(); pushToast("Preventivo eliminato"); }, onError: () => pushToast("Errore durante l'eliminazione del preventivo", "error") }); }} className="rounded-lg p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"><Trash2 className="h-4 w-4" /></button></div>
        </div>)}
      </div>}
    </section>
  </>;
}

export type DraftItem = QuoteItemInput & { key: number };
export const blankItem = (key: number, vatRate = 22): DraftItem => ({ key, description: "", quantity: 1, unit: "ore", unitPrice: 0, discount: 0, vatRate });

export function QuoteForm({ existing, onSaved }: { existing?: Quote; onSaved: (quote: Quote) => void }) {
  const { data: clients } = useListClients();
  const { data: profile } = useGetProfile();
  const { data: priceList } = useListPriceItems();
  const createQuote = useCreateQuote();
  const updateQuote = useUpdateQuote();
  const [clientId, setClientId] = useState(String(existing?.clientId ?? ""));
  const [date, setDate] = useState(existing?.date?.slice(0, 10) ?? todayRome());
  const [validUntil, setValidUntil] = useState(existing?.validUntil?.slice(0, 10) ?? dateRomePlusDays(30));
  const [status, setStatus] = useState<"draft" | "sent" | "accepted" | "rejected" | "expired">(existing?.status ?? "draft");
  const [items, setItems] = useState<DraftItem[]>(existing?.items?.map((item) => ({ ...item, key: item.id })) ?? [blankItem(1, profile?.defaultVat ?? 22)]);
  const [notes, setNotes] = useState(existing?.notes ?? profile?.defaultNotes ?? "");
  const [terms, setTerms] = useState(existing?.terms ?? profile?.defaultPaymentTerms ?? "");
  const [globalDiscount, setGlobalDiscount] = useState(String(existing?.globalDiscount ?? 0).replace(".", ","));
  const [showNewClient, setShowNewClient] = useState(false);
  const [recoveredDraft, setRecoveredDraft] = useState(false);
  const changeItem = (key: number, field: keyof QuoteItemInput, value: string) => setItems((current) => current.map((item) => item.key === key ? { ...item, [field]: ["quantity", "unitPrice", "discount", "vatRate"].includes(field) ? Number(value) : value } : item));
  const globalDiscountValue = Number(String(globalDiscount).replace(",", ".")) || 0;
  const preview = useMemo(() => calculateQuote(items.map(({ key: _key, ...item }) => item), globalDiscountValue), [items, globalDiscountValue]);
  const { subtotal, discount: rowDiscount, taxableAmount, vat, total } = preview;
  const vatRates = Array.from(new Set(items.map((item) => item.vatRate)));
  const vatLabel = vatRates.length === 1 ? `IVA (${String(vatRates[0]).replace(".", ",")}%)` : "IVA";

  // Bozza salvata automaticamente nel browser: uscire dalla pagina o
  // ricaricarla non fa più perdere il lavoro. Viene rimossa al salvataggio.
  const draftKey = existing ? `pm-quote-draft-${existing.id}` : "pm-quote-draft-new";
  const [draftReady, setDraftReady] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const draft = JSON.parse(raw);
        if (draft && Array.isArray(draft.items) && draft.items.length > 0) {
          setClientId(draft.clientId ?? "");
          setDate(draft.date ?? todayRome());
          setValidUntil(draft.validUntil ?? dateRomePlusDays(30));
          setStatus(draft.status ?? "draft");
          setItems(draft.items);
          setNotes(draft.notes ?? "");
          setTerms(draft.terms ?? "");
          setGlobalDiscount(draft.globalDiscount ?? "0");
          setRecoveredDraft(true);
        }
      }
    } catch { /* bozza illeggibile: si riparte dai valori normali */ }
    setDraftReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!draftReady) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify({ clientId, date, validUntil, status, items, notes, terms, globalDiscount }));
    } catch { /* spazio esaurito: la bozza locale è solo un aiuto */ }
  }, [draftReady, draftKey, clientId, date, validUntil, status, items, notes, terms, globalDiscount]);
  const clearDraft = () => { try { localStorage.removeItem(draftKey); } catch { /* noop */ } };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const fail = (message: string) => pushToast(message, "error");
    if (!clientId) return fail("Seleziona un cliente, oppure creane uno nuovo qui sopra.");
    if (!date || !validUntil) return fail("Inserisci data del preventivo e data di validità.");
    if (validUntil < date) return fail("La data di validità non può essere precedente alla data del preventivo.");
    for (const [index, item] of items.entries()) {
      const row = index + 1;
      if (!item.description.trim()) return fail(`La voce ${row} non ha una descrizione.`);
      if (!(item.quantity > 0)) return fail(`La quantità della voce ${row} deve essere maggiore di zero.`);
      if (!(item.unitPrice >= 0)) return fail(`Il prezzo della voce ${row} non può essere negativo.`);
      if (!(item.discount >= 0 && item.discount <= 100)) return fail(`Lo sconto della voce ${row} deve essere tra 0% e 100%.`);
      if (!(item.vatRate >= 0 && item.vatRate <= 100)) return fail(`L'IVA della voce ${row} deve essere tra 0% e 100%.`);
    }
    if (!(globalDiscountValue >= 0)) return fail("Lo sconto documento non può essere negativo.");
    if (globalDiscountValue > preview.taxableAmount + preview.globalDiscount) return fail("Lo sconto documento supera il totale delle voci.");
    const payload: QuoteInput = { clientId: Number(clientId), date, validUntil, status, notes, terms, globalDiscount: globalDiscountValue, items: items.map(({ key: _key, ...item }) => item) };
    const onError = () => fail("Salvataggio non riuscito. Controlla la connessione e riprova: la bozza resta salvata in questa pagina.");
    if (existing) updateQuote.mutate({ id: existing.id, data: payload }, { onSuccess: (quote) => { clearDraft(); pushToast("Preventivo aggiornato"); onSaved(quote); }, onError });
    else createQuote.mutate({ data: payload }, { onSuccess: (quote) => { clearDraft(); pushToast("Preventivo creato"); onSaved(quote); }, onError });
  };
  return <form onSubmit={submit} className="grid gap-7 xl:grid-cols-[minmax(0,1fr)_320px]">
    <div className="space-y-6">
      {recoveredDraft && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-secondary/50 bg-secondary/10 px-4 py-3 text-sm"><span>Ho recuperato una bozza non salvata di questo preventivo.</span><button type="button" onClick={() => { clearDraft(); setRecoveredDraft(false); setClientId(String(existing?.clientId ?? "")); setDate(existing?.date?.slice(0, 10) ?? todayRome()); setValidUntil(existing?.validUntil?.slice(0, 10) ?? dateRomePlusDays(30)); setStatus(existing?.status ?? "draft"); setItems(existing?.items?.map((item) => ({ ...item, key: item.id })) ?? [blankItem(1, profile?.defaultVat ?? 22)]); setNotes(existing?.notes ?? profile?.defaultNotes ?? ""); setTerms(existing?.terms ?? profile?.defaultPaymentTerms ?? ""); setGlobalDiscount(String(existing?.globalDiscount ?? 0).replace(".", ",")); }} className="font-bold text-accent hover:underline">Scarta bozza</button></div>}
      <section className="rounded-xl border border-border bg-card p-5 shadow-paper md:p-6"><div className="mb-5 flex items-start justify-between"><div><p className="font-mono text-[10px] uppercase tracking-[.14em] text-accent">01 / destinatario</p><h2 className="mt-1 font-display text-lg font-extrabold">Per chi stai preparando il lavoro?</h2></div><Users className="h-5 w-5 text-muted-foreground" /></div><div className="flex flex-wrap items-end gap-3"><label className="min-w-[220px] flex-1"><span className="mb-1.5 block text-xs font-semibold uppercase tracking-[.08em] text-muted-foreground">Cliente <span className="text-destructive">*</span></span><select required value={clientId} onChange={(e) => setClientId(e.target.value)} className="h-11 w-full rounded-lg border border-input bg-background px-3.5 text-sm outline-none focus:border-secondary"><option value="">Seleziona un cliente</option>{(clients ?? []).map((client) => <option key={client.id} value={client.id}>{client.companyName || client.name}</option>)}</select></label><button type="button" onClick={() => setShowNewClient((v) => !v)} className="inline-flex h-11 items-center gap-2 rounded-lg border border-dashed border-accent/40 px-3 text-xs font-bold text-accent transition hover:border-accent hover:bg-accent/5"><Plus className="h-4 w-4" /> Nuovo cliente</button></div>{clients?.length === 0 && !showNewClient && <p className="mt-3 text-xs text-muted-foreground">Non hai ancora clienti: creane uno con il pulsante qui sopra, senza uscire dal preventivo.</p>}{showNewClient && <div className="mt-4"><ClientForm onClose={() => setShowNewClient(false)} onSaved={(client) => { setShowNewClient(false); if (client) setClientId(String(client.id)); }} /></div>}{profile && !profile.businessName?.trim() && <p className="mt-3 text-xs text-muted-foreground">Mancano i dati della tua attività: il preventivo uscirà senza intestazione. <Link href="/settings" className="font-bold text-accent hover:underline">Inseriscili nelle impostazioni.</Link></p>}</section>
      <section className="rounded-xl border border-border bg-card p-5 shadow-paper md:p-6"><div className="mb-5 flex items-start justify-between"><div><p className="font-mono text-[10px] uppercase tracking-[.14em] text-accent">02 / lavoro</p><h2 className="mt-1 font-display text-lg font-extrabold">Metti a fuoco il valore</h2></div><ReceiptText className="h-5 w-5 text-muted-foreground" /></div><div className="hidden grid-cols-[minmax(0,1fr)_75px_110px_85px_90px_28px] gap-3 border-b border-border pb-2 text-[10px] font-bold uppercase tracking-[.1em] text-muted-foreground md:grid"><span>Descrizione *</span><span>Quantità *</span><span>Prezzo unitario</span><span>Sconto %</span><span className="text-right">Totale riga</span><span /></div><div className="space-y-3">{items.map((item) => <div key={item.key} className="grid gap-2 rounded-lg border border-border/70 bg-background/50 p-3 md:grid-cols-[minmax(0,1fr)_75px_110px_85px_90px_28px] md:items-end md:gap-3 md:rounded-none md:border-0 md:bg-transparent md:p-0"><Field label="Descrizione" value={item.description} onChange={(v) => changeItem(item.key, "description", v)} placeholder="Es. Manodopera" className="md:[&>span]:sr-only" /><Field label="Quantità" type="number" value={item.quantity} onChange={(v) => changeItem(item.key, "quantity", v)} /><Field label="Prezzo unitario" type="number" value={item.unitPrice} onChange={(v) => changeItem(item.key, "unitPrice", v)} /><Field label="Sconto %" type="number" value={item.discount} onChange={(v) => changeItem(item.key, "discount", v)} /><div className="flex items-center justify-between gap-2 md:block md:pb-2.5 md:text-right"><span className="text-xs font-semibold uppercase tracking-[.08em] text-muted-foreground md:hidden">Totale riga</span><span className="font-mono text-sm font-semibold">{formatMoney(calculateItem(item).total)}</span></div><button type="button" title="Elimina voce" aria-label="Elimina voce" onClick={() => setItems((current) => current.length > 1 ? current.filter((entry) => entry.key !== item.key) : current)} className="mb-1 rounded p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 className="h-4 w-4" /></button></div>)}</div><div className="mt-5 flex flex-wrap items-center gap-3"><button type="button" onClick={() => setItems((current) => [...current, blankItem(Date.now(), profile?.defaultVat ?? 22)])} className="inline-flex items-center gap-2 rounded-lg border border-dashed border-accent/40 px-3 py-2 text-xs font-bold text-accent transition hover:border-accent hover:bg-accent/5"><Plus className="h-4 w-4" /> Aggiungi voce</button>{(priceList ?? []).length > 0 && <select value="" onChange={(e) => { const picked = priceList?.find((p) => String(p.id) === e.target.value); if (picked) setItems((current) => [...current, { key: Date.now(), description: picked.name, quantity: 1, unit: picked.unit, unitPrice: picked.unitPrice, discount: 0, vatRate: picked.vatRate }]); e.target.value = ""; }} className="h-9 rounded-lg border border-dashed border-border bg-background px-3 text-xs font-semibold text-muted-foreground outline-none focus:border-secondary"><option value="">+ Dal listino...</option>{(priceList ?? []).map((p) => <option key={p.id} value={p.id}>{p.name} — {formatMoney(p.unitPrice)}</option>)}</select>}</div></section>
      <section className="rounded-xl border border-border bg-card p-5 shadow-paper md:p-6"><div className="mb-5 flex items-start justify-between"><div><p className="font-mono text-[10px] uppercase tracking-[.14em] text-accent">03 / contesto</p><h2 className="mt-1 font-display text-lg font-extrabold">Lascia le cose chiare</h2></div><CircleHelp className="h-5 w-5 text-muted-foreground" /></div><div className="grid gap-5 md:grid-cols-2"><TextArea label="Note" value={notes} onChange={setNotes} placeholder="Una nota per il cliente..." /><TextArea label="Termini di pagamento" value={terms} onChange={setTerms} placeholder="Es. 50% all'avvio, saldo alla consegna" /></div></section>
    </div>
    <aside className="h-fit space-y-4 xl:sticky xl:top-24"><section className="rounded-xl bg-primary p-5 text-primary-foreground shadow-lift"><p className="font-mono text-[10px] uppercase tracking-[.14em] text-primary-foreground/55">Riepilogo</p><div className="mt-6 space-y-3 text-sm"><div className="flex justify-between text-primary-foreground/65"><span>Imponibile voci</span><span className="font-mono">{formatMoney(subtotal)}</span></div>{rowDiscount > 0 && <div className="flex justify-between text-primary-foreground/65"><span>Sconti di riga</span><span className="font-mono">− {formatMoney(rowDiscount)}</span></div>}<div className="flex items-center justify-between gap-3 text-primary-foreground/65"><span>Sconto documento (€)</span><input type="text" inputMode="decimal" value={globalDiscount} onChange={(e) => setGlobalDiscount(e.target.value.replace(/[^\d.,-]/g, ""))} className="h-8 w-20 rounded border border-primary-foreground/20 bg-primary-foreground/10 px-2 text-right font-mono text-xs text-primary-foreground outline-none" /></div><div className="flex justify-between text-primary-foreground/65"><span>Imponibile</span><span className="font-mono">{formatMoney(taxableAmount)}</span></div><div className="flex justify-between border-t border-primary-foreground/15 pt-3 text-primary-foreground/65"><span>{vatLabel}</span><span className="font-mono">{formatMoney(vat)}</span></div><div className="mt-3 border-t border-secondary/40 pt-4"><div className="flex items-end justify-between"><span className="font-semibold">Totale</span><strong className="font-display text-3xl font-extrabold tracking-[-.04em]">{formatMoney(total)}</strong></div></div></div></section><section className="rounded-xl border border-border bg-card p-5 shadow-paper"><p className="mb-4 font-mono text-[10px] uppercase tracking-[.14em] text-accent">Date e stato</p><div className="space-y-4"><Field label="Data" type="date" value={date} onChange={setDate} required /><Field label="Valido fino al" type="date" value={validUntil} onChange={setValidUntil} required /><label className="block"><span className="mb-1.5 block text-xs font-semibold uppercase tracking-[.08em] text-muted-foreground">Stato</span><select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="h-11 w-full rounded-lg border border-input bg-background px-3.5 text-sm outline-none focus:border-secondary"><option value="draft">Bozza</option><option value="sent">Inviato</option><option value="accepted">Accettato</option><option value="rejected">Rifiutato</option><option value="expired">Scaduto</option></select></label></div></section><Button type="submit" disabled={createQuote.isPending || updateQuote.isPending} variant="gold" className="w-full py-3">{createQuote.isPending || updateQuote.isPending ? "Salvataggio..." : existing ? "Salva modifiche" : "Salva preventivo"} <Check className="h-4 w-4" /></Button></aside>
  </form>;
}

export function NewQuotePage() {
  const [, setLocation] = useLocation();
  return <><div className="mb-7"><Link href="/quotes" className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Torna ai preventivi</Link></div><PageIntro eyebrow="Nuovo documento" title="Costruiamo un preventivo." description="Poche informazioni ben messe. Il resto lo tiene in ordine Preventiva-Mente." /><QuoteForm onSaved={(quote) => setLocation(`/quotes/${quote.id}`)} /></>;
}

export function QuoteDetailPage({ startEditing = false }: { startEditing?: boolean }) {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const { data: quote, isLoading, isError, refetch } = useGetQuote(id);
  const { data: profile } = useGetProfile();
  const updateQuote = useUpdateQuote();
  const [editing, setEditing] = useState(startEditing);
  useEffect(() => {
    if (!quote) return;
    const previousTitle = document.title;
    document.title = `Preventivo ${quote.quoteNumber} - ${quote.clientName}`;
    return () => { document.title = previousTitle; };
  }, [quote]);
  if (isLoading) return <LoadingState />;
  if (isError || !quote) return <ErrorState retry={refetch} />;
  if (editing) {
    return <>
      <div className="mb-7"><button onClick={() => setEditing(false)} className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Torna al preventivo</button></div>
      <PageIntro eyebrow="Modifica documento" title={`Preventivo ${quote.quoteNumber}`} description="Correggi voci, date e stato: il totale si ricalcola da solo." />
      <QuoteForm existing={quote} onSaved={() => { setEditing(false); refetch(); }} />
    </>;
  }
  const changeStatus = (status: Quote["status"], message: string) => {
    updateQuote.mutate(
      { id: quote.id, data: { clientId: quote.clientId, date: quote.date, validUntil: quote.validUntil, status, notes: quote.notes, terms: quote.terms, globalDiscount: quote.globalDiscount, items: quote.items.map(({ id: _id, total: _total, sortOrder: _sort, ...item }) => item) } },
      { onSuccess: () => { pushToast(message); refetch(); }, onError: () => pushToast("Aggiornamento non riuscito, riprova.", "error") },
    );
  };
  const exportPdf = () => {
    pushToast("Si apre la stampa: scegli \u201CSalva come PDF\u201D come destinazione.");
    try {
      window.setTimeout(() => window.print(), 350);
    } catch {
      pushToast("La stampa è bloccata in questo browser. Apri il preventivo in Chrome e riprova.", "error");
    }
  };
  const addressLine = [profile?.address, [profile?.postalCode, profile?.city].filter(Boolean).join(" "), profile?.province ? `(${profile.province})` : ""].filter((part) => part && part.trim()).join(", ");
  const contactLine = [profile?.email, profile?.phone].filter((part) => part && part.trim()).join(" · ");
  const vatRates = Array.from(new Set(quote.items.map((item) => item.vatRate)));
  const vatLabel = vatRates.length === 1 ? `IVA (${String(vatRates[0]).replace(".", ",")}%)` : "IVA";
  return <><div className="no-print mb-7 flex flex-wrap items-center justify-between gap-3"><Link href="/quotes" className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Archivio</Link><div className="flex flex-wrap gap-2">
    <Button variant="secondary" onClick={exportPdf}><Download className="h-4 w-4" /> Esporta PDF</Button>
    <Button variant="secondary" onClick={() => setEditing(true)}><Pencil className="h-4 w-4" /> Modifica</Button>
    {quote.status === "draft" && <Button variant="gold" disabled={updateQuote.isPending} onClick={() => changeStatus("sent", "Preventivo segnato come inviato")}><Send className="h-4 w-4" /> Segna come inviato</Button>}
    {(quote.status === "sent" || quote.status === "expired") && <>
      <Button variant="gold" disabled={updateQuote.isPending} onClick={() => changeStatus("accepted", "Preventivo accettato")}><Check className="h-4 w-4" /> Accettato</Button>
      <Button variant="danger" disabled={updateQuote.isPending} onClick={() => changeStatus("rejected", "Preventivo rifiutato")}><X className="h-4 w-4" /> Rifiutato</Button>
    </>}
    {quote.status === "sent" && <Button variant="ghost" disabled={updateQuote.isPending} onClick={() => changeStatus("expired", "Preventivo segnato come scaduto")}>Segna scaduto</Button>}
  </div></div><div className="print-page mx-auto max-w-[900px] rounded-xl border border-border bg-card p-6 shadow-lift md:p-12"><div className="flex flex-col justify-between gap-8 border-b border-border pb-8 md:flex-row"><div><div className="mb-5 flex items-center gap-3">{profile?.logoUrl ? <img src={profile.logoUrl} alt="" className="h-10 w-10 rounded-xl object-cover" /> : <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary font-mono font-bold text-secondary">P</span>}<span className="font-display text-xl font-extrabold">{profile?.businessName || "La tua attività"}</span></div>{(addressLine || contactLine) && <p className="max-w-xs text-sm leading-6 text-muted-foreground">{addressLine}{addressLine && contactLine && <br />}{contactLine}</p>}</div><div className="md:text-right"><p className="font-mono text-xs font-medium uppercase tracking-[.16em] text-accent">Preventivo</p><h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-.04em]">{quote.quoteNumber}</h1><p className="mt-2 text-sm text-muted-foreground">Emesso il {formatDate(quote.date)}<br />Valido fino al {formatDate(quote.validUntil)}</p><div className="mt-3 md:flex md:justify-end"><StatusChip status={quote.status} /></div></div></div><div className="grid gap-5 border-b border-border py-8 sm:grid-cols-2"><div><p className="mb-2 font-mono text-[10px] uppercase tracking-[.14em] text-muted-foreground">Preparato per</p><p className="font-display text-lg font-extrabold">{quote.clientName}</p></div><div className="sm:text-right"><p className="mb-2 font-mono text-[10px] uppercase tracking-[.14em] text-muted-foreground">Valore del progetto</p><p className="font-display text-3xl font-extrabold tracking-[-.04em] text-accent">{formatMoney(quote.total)}</p></div></div><div className="py-8"><div className="hidden grid-cols-[1fr_90px_110px_110px] gap-4 border-b border-border pb-3 text-[10px] font-bold uppercase tracking-[.12em] text-muted-foreground sm:grid"><span>Descrizione</span><span className="text-right">Quantità</span><span className="text-right">Unitario</span><span className="text-right">Totale</span></div>{quote.items.map((item) => <div key={item.id} className="grid gap-2 border-b border-border/70 py-4 sm:grid-cols-[1fr_90px_110px_110px] sm:gap-4"><div><p className="text-sm font-semibold">{item.description}</p><p className="text-xs text-muted-foreground">{item.unit}{item.discount ? ` · sconto ${item.discount}%` : ""}</p></div><span className="text-sm sm:text-right">{item.quantity}</span><span className="text-sm sm:text-right">{formatMoney(item.unitPrice)}</span><span className="font-mono text-sm sm:text-right">{formatMoney(item.total)}</span></div>)}</div><div className="ml-auto max-w-sm space-y-3 border-b border-border pb-8 text-sm"><div className="flex justify-between text-muted-foreground"><span>Subtotale</span><span className="font-mono">{formatMoney(quote.subtotal)}</span></div>{quote.discount > 0 && <div className="flex justify-between text-muted-foreground"><span>Sconti di riga</span><span className="font-mono">− {formatMoney(quote.discount)}</span></div>}{quote.globalDiscount > 0 && <div className="flex justify-between text-muted-foreground"><span>Sconto documento</span><span className="font-mono">− {formatMoney(quote.globalDiscount)}</span></div>}<div className="flex justify-between text-muted-foreground"><span>{vatLabel}</span><span className="font-mono">{formatMoney(quote.vat)}</span></div><div className="flex justify-between border-t border-border pt-4 font-bold"><span>Totale</span><span className="font-display text-xl">{formatMoney(quote.total)}</span></div></div><div className="grid gap-7 pt-8 sm:grid-cols-2"><div><p className="mb-2 font-mono text-[10px] uppercase tracking-[.14em] text-accent">Note</p><p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{quote.notes || "—"}</p></div><div><p className="mb-2 font-mono text-[10px] uppercase tracking-[.14em] text-accent">Termini di pagamento</p><p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{quote.terms || "—"}</p></div></div></div></>;
}

export function QuoteEditPage() {
  return <QuoteDetailPage startEditing />;
}
