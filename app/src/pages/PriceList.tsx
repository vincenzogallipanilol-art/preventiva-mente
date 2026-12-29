import { type FormEvent, useEffect, useState } from "react";
import { BookOpen, Check, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import {
  useCreatePriceItem, useDeletePriceItem, useListPriceItems, useUpdatePriceItem,
  type PriceListItem, type PriceListItemInput,
} from "@/api";
import {
  Button, EmptyState, ErrorState, Field, LoadingState, PageIntro, TextArea,
  confirmAction, formatMoney, pushToast,
} from "@/ui";

export function PriceListForm({ item, onClose, onSaved }: { item?: PriceListItem; onClose: () => void; onSaved: () => void }) {
  const create = useCreatePriceItem(); const update = useUpdatePriceItem();
  const [form, setForm] = useState<PriceListItemInput>({ name: item?.name ?? "", description: item?.description ?? "", unit: item?.unit ?? "ore", unitPrice: item?.unitPrice ?? 0, vatRate: item?.vatRate ?? 22, category: item?.category ?? "" });
  const set = (key: keyof PriceListItemInput) => (value: string) => setForm((current) => ({ ...current, [key]: ["unitPrice", "vatRate"].includes(key) ? Number(value) : value }));
  const submit = (event: FormEvent) => { event.preventDefault(); if (item) update.mutate({ id: item.id, data: form }, { onSuccess: () => { pushToast("Voce di listino aggiornata"); onSaved(); } }); else create.mutate({ data: form }, { onSuccess: () => { pushToast("Voce di listino creata"); onSaved(); } }); };
  return <section className="mb-7 rounded-xl border border-secondary/40 bg-secondary/10 p-5 shadow-paper md:p-6"><div className="mb-6 flex items-center justify-between"><div><p className="font-mono text-[10px] uppercase tracking-[.14em] text-accent">{item ? "Modifica voce" : "Nuova voce"}</p><h2 className="mt-1 font-display text-xl font-extrabold">{item ? "Aggiorna voce di listino" : "Aggiungi al listino"}</h2></div><button onClick={onClose} aria-label="Chiudi modulo" className="rounded-lg p-2 text-muted-foreground hover:bg-muted"><X className="h-5 w-5" /></button></div><form onSubmit={submit} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"><Field label="Nome servizio/prodotto" value={form.name} onChange={set("name")} required className="xl:col-span-2" /><Field label="Categoria" value={form.category} onChange={set("category")} placeholder="Facoltativo" /><Field label="Unità" value={form.unit} onChange={set("unit")} placeholder="ore, pz, giorni..." /><Field label="Prezzo unitario" type="number" value={form.unitPrice} onChange={set("unitPrice")} /><Field label="IVA %" type="number" value={form.vatRate} onChange={set("vatRate")} /><TextArea label="Descrizione" value={form.description} onChange={set("description")} className="md:col-span-2 xl:col-span-3" /><div className="flex justify-end gap-2 md:col-span-2 xl:col-span-3"><Button type="button" variant="ghost" onClick={onClose}>Annulla</Button><Button type="submit" variant="primary" disabled={create.isPending || update.isPending}>{create.isPending || update.isPending ? "Salvataggio..." : "Salva voce"} <Check className="h-4 w-4" /></Button></div></form></section>;
}

export function PriceListPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<PriceListItem | null>(null);
  const [showForm, setShowForm] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput]);
  const { data: items, isLoading, isError, refetch } = useListPriceItems(search);
  const deleteItem = useDeletePriceItem();
  const [deletingId, setDeletingId] = useState<number | null>(null);
  return <><PageIntro eyebrow="Catalogo" title="Listino" description="I tuoi servizi e prodotti ricorrenti, pronti da richiamare in ogni preventivo." action={<Button variant="gold" onClick={() => { setEditing(null); setShowForm(true); }}><Plus className="h-[17px] w-[17px]" /> Nuova voce</Button>} />
    {(showForm || editing) && <PriceListForm item={editing ?? undefined} onClose={() => { setShowForm(false); setEditing(null); }} onSaved={() => { setShowForm(false); setEditing(null); refetch(); }} />}
    <section className="rounded-xl border border-border bg-card shadow-paper">
      <div className="border-b border-border p-4"><div className="relative max-w-lg"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Cerca nel listino..." aria-label="Cerca voce di listino" className="h-11 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none focus:border-secondary" /></div></div>
      {isLoading ? <div className="p-5"><LoadingState /></div> : isError ? <div className="p-5"><ErrorState retry={refetch} /></div> : !items?.length ? <div className="p-5"><EmptyState icon={BookOpen} title={search ? "Nessuna voce trovata" : "Il tuo listino è vuoto"} description={search ? "Prova con un altro nome." : "Aggiungi i servizi che offri più spesso: li ritroverai in ogni preventivo."} action={!search ? <Button variant="primary" onClick={() => setShowForm(true)}><Plus className="h-4 w-4" /> Aggiungi voce</Button> : undefined} /></div> : <div className="grid gap-px bg-border sm:grid-cols-2 xl:grid-cols-3">
        {items.map((it) => <div key={it.id} className="group bg-card p-5 transition hover:bg-muted/30">
          <div className="mb-4 flex items-start justify-between"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-accent"><BookOpen className="h-4 w-4" /></div><div className="flex gap-1 opacity-100 transition md:opacity-0 md:group-hover:opacity-100"><button onClick={() => { setEditing(it); setShowForm(false); }} aria-label={`Modifica ${it.name}`} className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"><Pencil className="h-4 w-4" /></button><button disabled={deletingId === it.id} aria-label={`Elimina ${it.name}`} onClick={async () => { const ok = await confirmAction({ title: "Eliminare questa voce?", confirmLabel: "Elimina", danger: true }); if (ok) { setDeletingId(it.id); deleteItem.mutate({ id: it.id }, { onSuccess: () => pushToast("Voce eliminata"), onSettled: () => setDeletingId(null) }); } }} className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"><Trash2 className="h-4 w-4" /></button></div></div>
          <h3 className="font-display text-lg font-extrabold">{it.name}</h3>{it.category && <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-accent">{it.category}</p>}{it.description && <p className="mt-2 text-sm text-muted-foreground">{it.description}</p>}
          <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-sm"><span className="font-mono text-muted-foreground">{it.unit} · IVA {it.vatRate}%</span><span className="font-mono font-bold">{formatMoney(it.unitPrice)}</span></div>
        </div>)}
      </div>}
    </section>
  </>;
}


export default PriceListPage;
