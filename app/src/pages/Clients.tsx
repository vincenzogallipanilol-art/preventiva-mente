import { type FormEvent, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Pencil, Plus, Search, Trash2, Users, X } from "lucide-react";
import {
  getGetDashboardSummaryQueryKey, getListClientsQueryKey,
  useCreateClient, useDeleteClient, useListClients, useUpdateClient,
  type Client, type ClientInput,
} from "@/api";
import {
  Button, EmptyState, ErrorState, Field, LoadingState, PageIntro, TextArea,
  confirmAction, initials, pushToast,
} from "@/ui";
import { validateAnagrafica } from "@/validate";

export function ClientsPage() {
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

export function ClientForm({ client, onClose, onSaved }: { client?: Client; onClose: () => void; onSaved: (client?: Client) => void }) {
  const create = useCreateClient(); const update = useUpdateClient();
  const [form, setForm] = useState<ClientInput>({ name: client?.name ?? "", companyName: client?.companyName ?? "", vatNumber: client?.vatNumber ?? "", taxCode: client?.taxCode ?? "", address: client?.address ?? "", city: client?.city ?? "", postalCode: client?.postalCode ?? "", province: client?.province ?? "", email: client?.email ?? "", phone: client?.phone ?? "", notes: client?.notes ?? "" });
  const set = (key: keyof ClientInput) => (value: string) => setForm((current) => ({ ...current, [key]: value }));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!form.name.trim()) { pushToast("Inserisci nome e cognome del cliente.", "error"); return; }
    const error = validateAnagrafica(form);
    if (error) { pushToast(error, "error"); return; }
    const onError = () => pushToast("Salvataggio non riuscito, riprova.", "error");
    if (client) update.mutate({ id: client.id, data: form }, { onSuccess: (saved) => { pushToast("Cliente aggiornato"); onSaved(saved); }, onError });
    else create.mutate({ data: form }, { onSuccess: (saved) => { pushToast("Cliente creato"); onSaved(saved); }, onError });
  };
  return <section className="mb-7 rounded-xl border border-secondary/40 bg-secondary/10 p-5 shadow-paper md:p-6"><div className="mb-6 flex items-center justify-between"><div><p className="font-mono text-[10px] uppercase tracking-[.14em] text-accent">{client ? "Modifica anagrafica" : "Nuova anagrafica"}</p><h2 className="mt-1 font-display text-xl font-extrabold">{client ? "Aggiorna cliente" : "Aggiungi un cliente"}</h2></div><button onClick={onClose} className="rounded-lg p-2 text-muted-foreground hover:bg-muted"><X className="h-5 w-5" /></button></div><form onSubmit={submit} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"><Field label="Nome e cognome" value={form.name} onChange={set("name")} required /><Field label="Azienda" value={form.companyName} onChange={set("companyName")} placeholder="Facoltativo" /><Field label="Partita IVA" placeholder="Facoltativo" value={form.vatNumber} onChange={set("vatNumber")} /><Field label="Codice fiscale" placeholder="Facoltativo" value={form.taxCode} onChange={set("taxCode")} /><Field label="Indirizzo" placeholder="Facoltativo" value={form.address} onChange={set("address")} /><Field label="Città" placeholder="Facoltativo" value={form.city} onChange={set("city")} /><Field label="CAP" placeholder="Facoltativo" value={form.postalCode} onChange={set("postalCode")} /><Field label="Provincia" placeholder="Facoltativo" value={form.province} onChange={set("province")} /><Field label="Email" type="email" placeholder="Facoltativo" value={form.email} onChange={set("email")} /><Field label="Telefono" placeholder="Facoltativo" value={form.phone} onChange={set("phone")} /><TextArea label="Note" value={form.notes} onChange={set("notes")} className="md:col-span-2 xl:col-span-3" /><div className="flex justify-end gap-2 md:col-span-2 xl:col-span-3"><Button type="button" variant="ghost" onClick={onClose}>Annulla</Button><Button type="submit" variant="primary" disabled={create.isPending || update.isPending}>{create.isPending || update.isPending ? "Salvataggio..." : "Salva cliente"} <Check className="h-4 w-4" /></Button></div></form></section>;
}


export default ClientsPage;
