import { type FormEvent, useState } from "react";
import { Check, Palette, Plus, ShieldCheck, Trash2, Users as UsersIcon, X } from "lucide-react";
import {
  useGetGlobalSettings, useIsAdmin, useListFormDefinitions, useListUsers,
  useCreateFormDefinition, useDeleteFormDefinition, useUpdateFormDefinition,
  useUpdateGlobalSettings, useUpdateUserRole, useUpdateUserSubscription,
  type FormFieldDef,
} from "@/api";
import { Button, EmptyState, ErrorState, Field, LoadingState, PageIntro, pushToast } from "@/ui";

function AdminGate({ children }: { children: React.ReactNode }) {
  const { data: isAdmin, isLoading } = useIsAdmin();
  if (isLoading) return <LoadingState />;
  if (!isAdmin) {
    return <EmptyState icon={ShieldCheck} title="Accesso riservato" description="Questa sezione è disponibile solo per gli account amministratore." />;
  }
  return <>{children}</>;
}

// ---------- Gestione utenti ----------

function UsersContent() {
  const { data: users, isLoading, isError, refetch } = useListUsers();
  const updateRole = useUpdateUserRole();
  const updateSub = useUpdateUserSubscription();

  if (isLoading) return <LoadingState />;
  if (isError) return <ErrorState retry={refetch} />;

  return <div className="overflow-hidden rounded-xl border border-border bg-card shadow-paper">
    <div className="hidden grid-cols-[1.4fr_.7fr_.9fr_.6fr] gap-4 border-b border-border px-5 py-3 text-[10px] font-bold uppercase tracking-[.12em] text-muted-foreground sm:grid">
      <span>Email</span><span>Ruolo</span><span>Abbonamento</span><span className="text-right">Azioni</span>
    </div>
    {(users ?? []).length === 0 ? <div className="p-5"><EmptyState icon={UsersIcon} title="Nessun utente" description="Non ci sono ancora profili registrati." /></div> : (users ?? []).map((u) => (
      <div key={u.id} className="grid grid-cols-1 gap-3 border-b border-border px-5 py-4 last:border-0 sm:grid-cols-[1.4fr_.7fr_.9fr_.6fr] sm:items-center sm:gap-4">
        <span className="truncate text-sm font-semibold">{u.email}</span>
        <span className={`inline-flex w-fit items-center rounded-full px-2.5 py-1 text-[11px] font-bold ${u.role === "admin" ? "bg-[hsl(150_35%_94%)] text-[hsl(160_55%_30%)]" : "bg-muted text-muted-foreground"}`}>{u.role === "admin" ? "Admin" : "Utente"}</span>
        <select
          value={u.subscriptionStatus ?? "free"}
          onChange={(e) => updateSub.mutate({ id: u.id, subscriptionStatus: e.target.value, subscriptionExpiresAt: u.subscriptionExpiresAt }, { onSuccess: () => pushToast("Abbonamento aggiornato") })}
          className="rounded-lg border border-border bg-background px-2.5 py-2 text-sm"
        >
          <option value="free">Free</option>
          <option value="premium">Premium</option>
        </select>
        <div className="flex justify-start sm:justify-end">
          <Button variant="ghost" onClick={() => updateRole.mutate({ id: u.id, role: u.role === "admin" ? "user" : "admin" }, { onSuccess: () => pushToast(u.role === "admin" ? "Ruolo admin rimosso" : "Promosso ad admin") })}>
            {u.role === "admin" ? "Rimuovi admin" : "Rendi admin"}
          </Button>
        </div>
      </div>
    ))}
  </div>;
}

export function AdminUsersPage() {
  return <>
    <PageIntro eyebrow="Sviluppatore" title="Gestione utenti" description="Ruoli e stato abbonamento di ogni account registrato." />
    <AdminGate><UsersContent /></AdminGate>
  </>;
}

// ---------- Parametri di configurazione ----------

function SettingsContent() {
  const { data: settings, isLoading, isError, refetch } = useGetGlobalSettings();
  const update = useUpdateGlobalSettings();
  const [primary, setPrimary] = useState(settings?.primaryColor ?? "#1f2937");
  const [secondary, setSecondary] = useState(settings?.secondaryColor ?? "#d4a84b");

  if (isLoading) return <LoadingState />;
  if (isError) return <ErrorState retry={refetch} />;
  if (!settings) return <EmptyState icon={Palette} title="Nessuna configurazione" description="Non è presente una riga di configurazione globale." />;

  const items = settings.menuOrder.length > 0 ? settings.menuOrder : Object.keys(settings.menuVisibility ?? {});

  const submit = (event: FormEvent) => {
    event.preventDefault();
    update.mutate({ id: settings.id, data: { primaryColor: primary, secondaryColor: secondary } }, { onSuccess: () => pushToast("Parametri aggiornati") });
  };

  const toggleVisibility = (key: string) => {
    const next = { ...settings.menuVisibility, [key]: !(settings.menuVisibility[key] ?? true) };
    update.mutate({ id: settings.id, data: { menuVisibility: next } }, { onSuccess: () => pushToast("Visibilità menu aggiornata") });
  };

  return <div className="space-y-6">
    <form onSubmit={submit} className="rounded-xl border border-border bg-card p-5 shadow-paper md:p-6">
      <h2 className="font-display text-lg font-extrabold">Colori del brand</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Colore primario" value={primary} onChange={setPrimary} placeholder="#1f2937" />
        <Field label="Colore secondario" value={secondary} onChange={setSecondary} placeholder="#d4a84b" />
      </div>
      <div className="mt-5"><Button type="submit" variant="gold"><Check className="h-4 w-4" /> Salva</Button></div>
    </form>

    {items.length > 0 && <section className="rounded-xl border border-border bg-card p-5 shadow-paper md:p-6">
      <h2 className="font-display text-lg font-extrabold">Visibilità voci di menu</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">Nascondi una voce per tutti gli utenti senza rimuoverla.</p>
      <div className="mt-4 space-y-2">
        {items.map((key) => <div key={key} className="flex items-center justify-between rounded-lg border border-border px-4 py-3 text-sm">
          <span className="font-medium">{settings.menuLabels[key] ?? key}</span>
          <button onClick={() => toggleVisibility(key)} className={`rounded-full px-3 py-1 text-xs font-bold ${settings.menuVisibility[key] === false ? "bg-muted text-muted-foreground" : "bg-[hsl(150_35%_94%)] text-[hsl(160_55%_30%)]"}`}>
            {settings.menuVisibility[key] === false ? "Nascosta" : "Visibile"}
          </button>
        </div>)}
      </div>
    </section>}
  </div>;
}

export function AdminSettingsPage() {
  return <>
    <PageIntro eyebrow="Sviluppatore" title="Parametri di configurazione" description="Colori, etichette e visibilità del menu per tutti gli utenti." />
    <AdminGate><SettingsContent /></AdminGate>
  </>;
}

// ---------- Form personalizzati ----------

function emptyField(): FormFieldDef {
  return { key: "", label: "", type: "text", required: false };
}

function FormsContent() {
  const { data: forms, isLoading, isError, refetch } = useListFormDefinitions();
  const createForm = useCreateFormDefinition();
  const updateForm = useUpdateFormDefinition();
  const deleteForm = useDeleteFormDefinition();
  const [creating, setCreating] = useState(false);
  const [newKey, setNewKey] = useState("");
  const [newLabel, setNewLabel] = useState("");

  if (isLoading) return <LoadingState />;
  if (isError) return <ErrorState retry={refetch} />;

  const submitNew = (event: FormEvent) => {
    event.preventDefault();
    if (!newKey || !newLabel) return;
    createForm.mutate({ data: { formKey: newKey, label: newLabel, fields: [] } }, {
      onSuccess: () => { pushToast("Form creato"); setCreating(false); setNewKey(""); setNewLabel(""); },
    });
  };

  return <div className="space-y-6">
    <div className="flex justify-end">
      <Button variant="gold" onClick={() => setCreating((v) => !v)}><Plus className="h-4 w-4" /> Nuovo form</Button>
    </div>
    {creating && <form onSubmit={submitNew} className="grid gap-4 rounded-xl border border-secondary/40 bg-secondary/10 p-5 shadow-paper sm:grid-cols-[1fr_1fr_auto]">
      <Field label="Chiave (form_key)" value={newKey} onChange={setNewKey} placeholder="contatto" required />
      <Field label="Etichetta" value={newLabel} onChange={setNewLabel} placeholder="Modulo di contatto" required />
      <div className="flex items-end"><Button type="submit" disabled={createForm.isPending}>{createForm.isPending ? "Creazione..." : <><Check className="h-4 w-4" /> Crea</>}</Button></div>
    </form>}

    {(forms ?? []).length === 0 ? <EmptyState icon={Plus} title="Nessun form" description="Crea il primo form personalizzato." /> : (forms ?? []).map((f) => (
      <FormEditor
        key={f.id}
        form={f}
        saving={updateForm.isPending && updateForm.variables?.id === f.id}
        deleting={deleteForm.isPending && deleteForm.variables?.id === f.id}
        onUpdate={(fields) => updateForm.mutate({ id: f.id, data: { fields } }, { onSuccess: () => pushToast("Form aggiornato") })}
        onDelete={() => deleteForm.mutate({ id: f.id }, { onSuccess: () => pushToast("Form eliminato") })}
      />
    ))}
  </div>;
}

function FormEditor({ form, onUpdate, onDelete, saving, deleting }: { form: { id: number; formKey: string; label: string; fields: FormFieldDef[] }; onUpdate: (fields: FormFieldDef[]) => void; onDelete: () => void; saving?: boolean; deleting?: boolean }) {
  const [fields, setFields] = useState<FormFieldDef[]>(form.fields.length > 0 ? form.fields : []);

  const addField = () => setFields((current) => [...current, emptyField()]);
  const updateField = (index: number, patch: Partial<FormFieldDef>) => setFields((current) => current.map((f, i) => (i === index ? { ...f, ...patch } : f)));
  const removeField = (index: number) => setFields((current) => current.filter((_, i) => i !== index));

  return <section className="rounded-xl border border-border bg-card p-5 shadow-paper md:p-6">
    <div className="mb-4 flex items-center justify-between">
      <div><h3 className="font-display text-base font-extrabold">{form.label}</h3><p className="font-mono text-xs text-muted-foreground">{form.formKey}</p></div>
      <button onClick={onDelete} disabled={deleting || saving} aria-label={`Elimina form ${form.label}`} className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-destructive disabled:opacity-50"><Trash2 className="h-4 w-4" /></button>
    </div>
    <div className="space-y-3">
      {fields.map((field, index) => (
        <div key={index} className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_.7fr_auto_auto]">
          <input disabled={saving} value={field.key} onChange={(e) => updateField(index, { key: e.target.value })} placeholder="chiave" className="rounded-lg border border-border bg-background px-3 py-2 text-sm disabled:opacity-50" />
          <input disabled={saving} value={field.label} onChange={(e) => updateField(index, { label: e.target.value })} placeholder="etichetta" className="rounded-lg border border-border bg-background px-3 py-2 text-sm disabled:opacity-50" />
          <select disabled={saving} value={field.type} onChange={(e) => updateField(index, { type: e.target.value })} className="rounded-lg border border-border bg-background px-2 py-2 text-sm disabled:opacity-50">
            <option value="text">Testo</option>
            <option value="number">Numero</option>
            <option value="date">Data</option>
            <option value="select">Scelta</option>
            <option value="checkbox">Checkbox</option>
          </select>
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground"><input type="checkbox" disabled={saving} checked={field.required} onChange={(e) => updateField(index, { required: e.target.checked })} /> Obbligatorio</label>
          <button onClick={() => removeField(index)} disabled={saving} aria-label="Rimuovi campo" className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-destructive disabled:opacity-50"><X className="h-4 w-4" /></button>
        </div>
      ))}
    </div>
    <div className="mt-4 flex gap-2">
      <Button variant="ghost" onClick={addField} disabled={saving}><Plus className="h-4 w-4" /> Aggiungi campo</Button>
      <Button onClick={() => onUpdate(fields)} disabled={saving}>{saving ? "Salvataggio..." : <><Check className="h-4 w-4" /> Salva campi</>}</Button>
    </div>
  </section>;
}

export function AdminFormsPage() {
  return <>
    <PageIntro eyebrow="Sviluppatore" title="Area form" description="Costruisci i moduli personalizzati usati nell'app." />
    <AdminGate><FormsContent /></AdminGate>
  </>;
}

export default AdminUsersPage;
