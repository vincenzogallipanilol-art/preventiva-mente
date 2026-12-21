import { type ChangeEvent, type FormEvent, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Archive, Check, Sparkles, Zap } from "lucide-react";
import {
  getGetEntitlementsQueryKey, getGetProfileQueryKey,
  useClaimReward, useGetEntitlements, useGetProfile, useUpdateProfile,
  type BusinessProfile,
} from "@/api";
import { Button, ErrorState, Field, LoadingState, PageIntro, TextArea, pushToast } from "@/ui";
import { validateAnagrafica } from "@/validate";

export function SettingsPage() {
  const { data: profile, isLoading, isError, refetch } = useGetProfile();
  const { data: entitlement } = useGetEntitlements();
  const queryClient = useQueryClient();
  if (isLoading) return <LoadingState />;
  if (isError || !profile) return <ErrorState retry={refetch} />;
  return <SettingsContent profile={profile} entitlement={entitlement} queryClient={queryClient} />;
}

export function SettingsContent({ profile, entitlement, queryClient }: { profile: BusinessProfile; entitlement?: { isPremium: boolean; effectivePlan: string; rewardsUsedToday: number; rewardsLimit: number }; queryClient: ReturnType<typeof useQueryClient> }) {
  const [form, setForm] = useState<BusinessProfile>(profile);
  const [saved, setSaved] = useState(false);
  const update = useUpdateProfile();
  const claim = useClaimReward();
  const set = (key: keyof BusinessProfile) => (value: string) => setForm((current) => ({ ...current, [key]: key === "defaultVat" ? Number(value.replace(",", ".")) : value }));
  const logoInputRef = useRef<HTMLInputElement>(null);
  // "Vedi Premium" dal menu porta qui e scorre fino alla sezione piano.
  useEffect(() => {
    let target: string | null = null;
    try { target = sessionStorage.getItem("pm-scroll-to"); sessionStorage.removeItem("pm-scroll-to"); } catch { /* noop */ }
    if (target === "piano" || window.location.hash === "#piano") {
      document.getElementById("piano")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);
  const onLogoFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) { pushToast("Scegli un file immagine per il logo.", "error"); return; }
    if (file.size > 400 * 1024) { pushToast("Il logo è troppo grande: usa un'immagine sotto i 400 KB.", "error"); return; }
    const reader = new FileReader();
    reader.onload = () => setForm((current) => ({ ...current, logoUrl: String(reader.result) }));
    reader.onerror = () => pushToast("Non riesco a leggere il file del logo.", "error");
    reader.readAsDataURL(file);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const error = validateAnagrafica(form);
    if (error) { pushToast(error, "error"); return; }
    if (!(form.defaultVat >= 0 && form.defaultVat <= 100)) { pushToast("L'IVA predefinita deve essere tra 0% e 100%.", "error"); return; }
    update.mutate({ data: form }, {
      onSuccess: (next) => { setForm(next); setSaved(true); queryClient.invalidateQueries({ queryKey: getGetProfileQueryKey() }); setTimeout(() => setSaved(false), 2800); },
      onError: () => pushToast("Salvataggio non riuscito, riprova.", "error"),
    });
  };
  return <><PageIntro eyebrow="Il tuo spazio" title="Impostazioni" description="La base che rende ogni preventivo riconoscibile, preciso e tuo." /><div className="grid gap-7 xl:grid-cols-[minmax(0,1fr)_330px]"><form onSubmit={submit} className="space-y-7"><section className="rounded-xl border border-border bg-card p-5 shadow-paper md:p-7"><div className="mb-6"><p className="font-mono text-[10px] uppercase tracking-[.14em] text-accent">Profilo attività</p><h2 className="mt-1 font-display text-xl font-extrabold">I dettagli della tua firma</h2></div><div className="grid gap-5 md:grid-cols-2"><Field label="Nome attività" value={form.businessName} onChange={set("businessName")} placeholder="Facoltativo" /><Field label="Titolare" value={form.ownerName} onChange={set("ownerName")} placeholder="Facoltativo" /><Field label="Partita IVA" placeholder="Facoltativo" value={form.vatNumber} onChange={set("vatNumber")} /><Field label="Codice fiscale" placeholder="Facoltativo" value={form.taxCode} onChange={set("taxCode")} /><Field label="Indirizzo" placeholder="Facoltativo" value={form.address} onChange={set("address")} /><Field label="Città" placeholder="Facoltativo" value={form.city} onChange={set("city")} /><Field label="CAP" placeholder="Facoltativo" value={form.postalCode} onChange={set("postalCode")} /><Field label="Provincia" placeholder="Facoltativo" value={form.province} onChange={set("province")} /><Field label="Email" type="email" placeholder="Facoltativo" value={form.email} onChange={set("email")} /><Field label="Telefono" placeholder="Facoltativo" value={form.phone} onChange={set("phone")} /><Field label="Sito web" placeholder="Facoltativo" value={form.website} onChange={set("website")} /><div><span className="mb-1.5 block text-xs font-semibold uppercase tracking-[.08em] text-muted-foreground">Logo</span><div className="flex items-center gap-3">{form.logoUrl ? <img src={form.logoUrl} alt="Logo attività" className="h-11 w-11 rounded-lg border border-border object-cover" /> : <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-muted font-mono text-xs font-bold text-muted-foreground">P</span>}<button type="button" onClick={() => logoInputRef.current?.click()} className="rounded-lg border border-dashed border-accent/40 px-3 py-2 text-xs font-bold text-accent transition hover:border-accent hover:bg-accent/5">Carica logo da file</button>{form.logoUrl && <button type="button" onClick={() => setForm((current) => ({ ...current, logoUrl: null }))} className="text-xs font-bold text-muted-foreground hover:text-destructive">Rimuovi</button>}<input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={onLogoFile} /></div><p className="mt-1.5 text-[11px] text-muted-foreground">Facoltativo, immagine sotto i 400 KB. Ricordati di salvare.</p></div></div></section><section className="rounded-xl border border-border bg-card p-5 shadow-paper md:p-7"><div className="mb-6"><p className="font-mono text-[10px] uppercase tracking-[.14em] text-accent">Valori predefiniti</p><h2 className="mt-1 font-display text-xl font-extrabold">Parti sempre dal punto giusto</h2></div><div className="grid gap-5 md:grid-cols-2"><Field label="IVA predefinita %" type="number" value={form.defaultVat} onChange={set("defaultVat")} /><div><span className="mb-1.5 block text-xs font-semibold uppercase tracking-[.08em] text-muted-foreground">Colore principale</span><div className="flex items-center gap-3"><input type="color" aria-label="Scegli il colore principale" value={/^#[0-9a-fA-F]{6}$/.test(form.primaryColor ?? "") ? form.primaryColor : "#1b4d44"} onChange={(e) => set("primaryColor")(e.target.value)} className="h-11 w-16 cursor-pointer rounded-lg border border-input bg-card p-1" /><span className="text-xs text-muted-foreground">Tocca il riquadro per scegliere il colore dei documenti.</span></div></div><TextArea label="Termini di pagamento predefiniti" value={form.defaultPaymentTerms} onChange={set("defaultPaymentTerms")} /><TextArea label="Note predefinite" value={form.defaultNotes} onChange={set("defaultNotes")} /></div><div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-border pt-5">{saved && <span className="text-xs font-semibold text-accent">Modifiche salvate</span>}<Button type="submit" variant="primary" disabled={update.isPending}>{update.isPending ? "Salvataggio..." : "Salva impostazioni"} <Check className="h-4 w-4" /></Button></div></section></form><aside className="space-y-5"><section id="piano" className="scroll-mt-24 overflow-hidden rounded-xl bg-primary p-6 text-primary-foreground shadow-lift"><div className="mb-8 flex items-center justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary"><Sparkles className="h-5 w-5" /></span><span className="rounded-full border border-primary-foreground/20 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[.1em]">{entitlement?.isPremium ? "Premium attivo" : "Gratuito"}</span></div><h2 className="font-display text-2xl font-extrabold tracking-[-.03em]">{entitlement?.isPremium ? "Il tuo spazio è Premium." : "Più tempo per il lavoro vero."}</h2><p className="mt-3 text-sm leading-6 text-primary-foreground/65">{entitlement?.isPremium ? "Hai già tutti gli strumenti per lavorare senza interruzioni." : "Sblocca un'esperienza più ampia e continua a costruire con calma."}</p>{!entitlement?.isPremium && <button disabled={claim.isPending || (entitlement?.rewardsUsedToday ?? 0) >= (entitlement?.rewardsLimit ?? 1)} onClick={() => claim.mutate({ data: { providerRewardId: `preventiva-${Date.now()}`, completed: true } }, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetEntitlementsQueryKey() }) })} className="mt-7 flex w-full items-center justify-center gap-2 rounded-lg bg-secondary px-3 py-3 text-sm font-bold text-secondary-foreground transition hover:brightness-95 disabled:opacity-50"><Zap className="h-4 w-4" /> {claim.isPending ? "Attivazione..." : "Attiva accesso di prova"}</button>}</section><section className="rounded-xl border border-border bg-card p-5 shadow-paper"><div className="flex items-center gap-3"><Archive className="h-4 w-4 text-accent" /><p className="font-bold">Stato del piano</p></div><div className="mt-5 space-y-3 text-sm"><div className="flex justify-between"><span className="text-muted-foreground">Piano</span><span className="font-mono text-xs">{entitlement?.effectivePlan === "PREMIUM" ? "Premium" : entitlement?.effectivePlan === "TEMPORARY_PREMIUM" ? "Premium a tempo" : "Gratuito"}</span></div><div className="flex justify-between"><span className="text-muted-foreground">Accessi di prova usati oggi</span><span className="font-mono text-xs">{entitlement?.rewardsUsedToday ?? 0} / {entitlement?.rewardsLimit ?? 0}</span></div><p className="mt-3 text-[11px] leading-5 text-muted-foreground">Con il piano gratuito puoi attivare un accesso di prova Premium per un breve periodo, fino a {entitlement?.rewardsLimit ?? 3} volte al giorno.</p></div></section></aside></div></>;
}


export default SettingsPage;
