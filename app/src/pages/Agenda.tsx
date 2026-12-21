import { type FormEvent, useMemo, useState } from "react";
import { CalendarDays, Check, ChevronLeft, ChevronRight, Clock, MapPin, Plus, Trash2, X } from "lucide-react";
import {
  useCreateAppointment, useDeleteAppointment, useListClients, useUpdateAppointment,
  useListAppointments, type Appointment, type AppointmentInput, type AppointmentStatus,
} from "@/api";
import { Button, EmptyState, ErrorState, Field, LoadingState, PageIntro, TextArea, confirmAction, pushToast } from "@/ui";

const WEEKDAYS = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];
const timeFormat = new Intl.DateTimeFormat("it-IT", { hour: "2-digit", minute: "2-digit" });
const dayFormat = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "long", year: "numeric" });
const monthFormat = new Intl.DateTimeFormat("it-IT", { month: "long", year: "numeric" });

function toDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function monthRange(anchor: Date) {
  const start = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const end = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1);
  return { from: start.toISOString(), to: end.toISOString() };
}

function buildGrid(anchor: Date) {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const startOffset = (first.getDay() + 6) % 7; // lunedì = 0
  const gridStart = new Date(first);
  gridStart.setDate(first.getDate() - startOffset);
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    return d;
  });
}

const STATUS_CONFIG: Record<AppointmentStatus, { label: string; cls: string }> = {
  scheduled: { label: "Programmato", cls: "bg-[hsl(210_40%_96%)] text-[hsl(215_60%_38%)]" },
  done: { label: "Completato", cls: "bg-[hsl(150_35%_94%)] text-[hsl(160_55%_30%)]" },
  cancelled: { label: "Annullato", cls: "bg-[hsl(4_55%_96%)] text-[hsl(2_62%_42%)]" },
};

function AppointmentForm({ initialDate, existing, onClose, onSaved }: { initialDate: Date; existing?: Appointment; onClose: () => void; onSaved: () => void }) {
  const { data: clients } = useListClients();
  const create = useCreateAppointment();
  const update = useUpdateAppointment();
  const base = existing ? new Date(existing.startsAt) : initialDate;
  const [title, setTitle] = useState(existing?.title ?? "");
  const [clientId, setClientId] = useState(existing?.clientId ? String(existing.clientId) : "");
  const [date, setDate] = useState(toDateKey(base));
  const [startTime, setStartTime] = useState(existing ? timeFormat.format(new Date(existing.startsAt)).replace(/^(\d{2}):(\d{2}).*/, "$1:$2") : "09:00");
  const [endTime, setEndTime] = useState(existing?.endsAt ? timeFormat.format(new Date(existing.endsAt)).replace(/^(\d{2}):(\d{2}).*/, "$1:$2") : "");
  const [location, setLocation] = useState(existing?.location ?? "");
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [status, setStatus] = useState<AppointmentStatus>(existing?.status ?? "scheduled");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !date || !startTime) { pushToast("Inserisci titolo, data e ora di inizio.", "error"); return; }
    if (endTime && endTime <= startTime) { pushToast("L'ora di fine deve essere dopo l'ora di inizio.", "error"); return; }
    const startsAt = new Date(`${date}T${startTime}:00`).toISOString();
    const endsAt = endTime ? new Date(`${date}T${endTime}:00`).toISOString() : null;
    const payload: AppointmentInput = { clientId: clientId ? Number(clientId) : null, title, notes, location, startsAt, endsAt, status };
    if (existing) update.mutate({ id: existing.id, data: payload }, { onSuccess: () => { pushToast("Appuntamento aggiornato"); onSaved(); }, onError: () => pushToast("Salvataggio non riuscito, riprova.", "error") });
    else create.mutate({ data: payload }, { onSuccess: () => { pushToast("Appuntamento creato"); onSaved(); }, onError: () => pushToast("Salvataggio non riuscito, riprova.", "error") });
  };

  return <section className="mb-7 rounded-xl border border-secondary/40 bg-secondary/10 p-5 shadow-paper md:p-6">
    <div className="mb-6 flex items-center justify-between">
      <div><p className="font-mono text-[10px] uppercase tracking-[.14em] text-accent">{existing ? "Modifica appuntamento" : "Nuovo appuntamento"}</p><h2 className="mt-1 font-display text-xl font-extrabold">{existing ? "Aggiorna i dettagli" : "Pianifica un impegno"}</h2></div>
      <button onClick={onClose} className="rounded-lg p-2 text-muted-foreground hover:bg-muted"><X className="h-5 w-5" /></button>
    </div>
    <form onSubmit={submit} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <Field label="Titolo" value={title} onChange={setTitle} required className="xl:col-span-2" />
      <label className="block"><span className="mb-1.5 block text-xs font-semibold uppercase tracking-[.08em] text-muted-foreground">Cliente</span><select value={clientId} onChange={(e) => setClientId(e.target.value)} className="h-11 w-full rounded-lg border border-input bg-background px-3.5 text-sm outline-none focus:border-secondary"><option value="">Nessuno</option>{(clients ?? []).map((c) => <option key={c.id} value={c.id}>{c.companyName || c.name}</option>)}</select></label>
      <Field label="Data" type="date" value={date} onChange={setDate} required />
      <Field label="Ora inizio" type="time" value={startTime} onChange={setStartTime} required />
      <Field label="Ora fine" type="time" value={endTime} onChange={setEndTime} placeholder="Facoltativa" />
      <Field label="Luogo" value={location} onChange={setLocation} placeholder="Facoltativo" />
      <label className="block"><span className="mb-1.5 block text-xs font-semibold uppercase tracking-[.08em] text-muted-foreground">Stato</span><select value={status} onChange={(e) => setStatus(e.target.value as AppointmentStatus)} className="h-11 w-full rounded-lg border border-input bg-background px-3.5 text-sm outline-none focus:border-secondary"><option value="scheduled">Programmato</option><option value="done">Completato</option><option value="cancelled">Annullato</option></select></label>
      <TextArea label="Note" value={notes} onChange={setNotes} className="md:col-span-2 xl:col-span-3" />
      <div className="flex justify-end gap-2 md:col-span-2 xl:col-span-3"><Button type="button" variant="ghost" onClick={onClose}>Annulla</Button><Button type="submit" variant="primary" disabled={create.isPending || update.isPending}>{create.isPending || update.isPending ? "Salvataggio..." : "Salva appuntamento"} <Check className="h-4 w-4" /></Button></div>
    </form>
  </section>;
}

export function AgendaPage() {
  const [anchor, setAnchor] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState(() => toDateKey(new Date()));
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Appointment | null>(null);
  const range = useMemo(() => monthRange(anchor), [anchor]);
  const { data: appointments, isLoading, isError, refetch } = useListAppointments(range);
  const deleteAppointment = useDeleteAppointment();

  const byDay = useMemo(() => {
    const map = new Map<string, Appointment[]>();
    for (const a of appointments ?? []) {
      const key = toDateKey(new Date(a.startsAt));
      map.set(key, [...(map.get(key) ?? []), a]);
    }
    return map;
  }, [appointments]);

  const grid = useMemo(() => buildGrid(anchor), [anchor]);
  const todayKey = toDateKey(new Date());
  const dayAppointments = (byDay.get(selectedDay) ?? []).slice().sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  const changeMonth = (delta: number) => setAnchor((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1));

  return <>
    <PageIntro eyebrow="Pianificazione" title="Agenda" description="I tuoi appuntamenti e scadenze, un mese alla volta." action={<Button variant="gold" onClick={() => { setEditing(null); setShowForm(true); }}><Plus className="h-[17px] w-[17px]" /> Nuovo appuntamento</Button>} />
    {(showForm || editing) && <AppointmentForm initialDate={new Date(`${selectedDay}T09:00:00`)} existing={editing ?? undefined} onClose={() => { setShowForm(false); setEditing(null); }} onSaved={() => { setShowForm(false); setEditing(null); refetch(); }} />}
    {isError ? <ErrorState retry={refetch} /> : <div className="grid gap-7 xl:grid-cols-[minmax(0,1fr)_360px]">
      <section className="rounded-xl border border-border bg-card p-5 shadow-paper md:p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-lg font-extrabold capitalize">{monthFormat.format(anchor)}</h2>
          <div className="flex gap-1"><button onClick={() => changeMonth(-1)} className="rounded-lg p-2 text-muted-foreground hover:bg-muted"><ChevronLeft className="h-4 w-4" /></button><button onClick={() => setAnchor(new Date())} className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-accent hover:bg-muted">Oggi</button><button onClick={() => changeMonth(1)} className="rounded-lg p-2 text-muted-foreground hover:bg-muted"><ChevronRight className="h-4 w-4" /></button></div>
        </div>
        {isLoading ? <LoadingState /> : <div className="grid grid-cols-7 gap-1.5">
          {WEEKDAYS.map((d) => <div key={d} className="pb-2 text-center text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{d}</div>)}
          {grid.map((d) => {
            const key = toDateKey(d);
            const inMonth = d.getMonth() === anchor.getMonth();
            const dayItems = byDay.get(key) ?? [];
            return <button key={key} onClick={() => setSelectedDay(key)} className={`flex aspect-square flex-col items-center justify-center gap-1 rounded-lg text-sm transition ${!inMonth ? "text-muted-foreground/35" : "text-foreground"} ${selectedDay === key ? "bg-primary text-primary-foreground" : key === todayKey ? "bg-secondary/20 font-bold" : "hover:bg-muted"}`}>
              <span>{d.getDate()}</span>
              {dayItems.length > 0 && <span className={`h-1 w-1 rounded-full ${selectedDay === key ? "bg-secondary" : "bg-accent"}`} />}
            </button>;
          })}
        </div>}
      </section>
      <section className="rounded-xl border border-border bg-card shadow-paper">
        <div className="border-b border-border px-5 py-4"><p className="font-mono text-[10px] uppercase tracking-[.14em] text-accent">Giorno selezionato</p><h2 className="mt-1 font-display text-lg font-extrabold capitalize">{dayFormat.format(new Date(`${selectedDay}T00:00:00`))}</h2></div>
        {dayAppointments.length === 0 ? <div className="p-5"><EmptyState icon={CalendarDays} title="Nessun impegno" description="Questo giorno è libero." action={<Button variant="primary" onClick={() => { setEditing(null); setShowForm(true); }}><Plus className="h-4 w-4" /> Aggiungi</Button>} /></div> : <div className="divide-y divide-border">
          {dayAppointments.map((a) => <div key={a.id} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0"><p className="font-display text-sm font-extrabold">{a.title}</p>{a.clientName && <p className="mt-0.5 text-xs text-muted-foreground">{a.clientName}</p>}</div>
              <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_CONFIG[a.status].cls}`}>{STATUS_CONFIG[a.status].label}</span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {timeFormat.format(new Date(a.startsAt))}{a.endsAt ? ` – ${timeFormat.format(new Date(a.endsAt))}` : ""}</span>
              {a.location && <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> {a.location}</span>}
            </div>
            {a.notes && <p className="mt-2 text-sm text-muted-foreground">{a.notes}</p>}
            <div className="mt-3 flex gap-2"><button onClick={() => { setShowForm(false); setEditing(a); }} className="rounded-lg border border-border px-3 py-1.5 text-xs font-bold text-foreground hover:bg-muted">Modifica</button><button onClick={async () => { const ok = await confirmAction({ title: "Eliminare questo appuntamento?", confirmLabel: "Elimina", danger: true }); if (ok) deleteAppointment.mutate({ id: a.id }, { onSuccess: () => pushToast("Appuntamento eliminato") }); }} className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 className="h-4 w-4" /></button></div>
          </div>)}
        </div>}
      </section>
    </div>}
  </>;
}

export default AgendaPage;
