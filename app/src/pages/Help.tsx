import { useState } from "react";
import { BookOpen, ChevronDown, LifeBuoy, Mail, MessageCircleQuestion } from "lucide-react";
import { PageIntro } from "@/ui";

const FAQ_ITEMS = [
  { q: "Come creo un nuovo preventivo?", a: "Vai su Preventivi → Nuovo preventivo, scegli il cliente, aggiungi le voci (anche dal Listino) e salva. Il totale, lo sconto e l'IVA vengono calcolati automaticamente." },
  { q: "Come funziona lo sconto documento?", a: "Lo sconto documento si applica sul totale del preventivo ed è proporzionato automaticamente su ogni aliquota IVA presente, così da calcolare correttamente l'IVA residua." },
  { q: "Posso eliminare un cliente con preventivi collegati?", a: "No: per proteggere lo storico, un cliente con preventivi collegati non può essere eliminato. Puoi comunque modificarlo o lasciarlo in archivio." },
  { q: "Come ricevo le notifiche sugli aggiornamenti?", a: "La campanella in alto mostra le novità dell'app non ancora lette. Gli aggiornamenti riservati agli account amministratore non vengono mostrati agli utenti normali." },
  { q: "L'app si aggiorna da sola?", a: "Sì: quando viene pubblicata una nuova versione, un banner in basso ti avvisa e puoi aggiornare con un clic, senza reinstallare nulla." },
];

const GUIDES = [
  { title: "Primi passi", description: "Configura il profilo attività, crea il primo cliente e il primo preventivo." },
  { title: "Listino e preventivi", description: "Aggiungi prodotti e servizi al Listino per richiamarli rapidamente nei preventivi." },
  { title: "Agenda", description: "Pianifica appuntamenti, collegali a un cliente e tienine traccia mese per mese." },
  { title: "Statistiche", description: "Leggi l'andamento mensile, il tasso di accettazione e i clienti più importanti." },
];

export function HelpPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return <>
    <PageIntro eyebrow="Assistenza" title="Portale assistenza" description="Guide rapide e risposte alle domande più comuni." />
    <div className="space-y-7">
      <section className="rounded-xl border border-border bg-card p-5 shadow-paper md:p-6">
        <div className="mb-4 flex items-center gap-2"><BookOpen className="h-4 w-4 text-accent" /><h2 className="font-display text-lg font-extrabold">Guide</h2></div>
        <div className="grid gap-4 sm:grid-cols-2">
          {GUIDES.map((g) => <div key={g.title} className="rounded-lg border border-border p-4"><h3 className="text-sm font-bold">{g.title}</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">{g.description}</p></div>)}
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-5 shadow-paper md:p-6">
        <div className="mb-4 flex items-center gap-2"><MessageCircleQuestion className="h-4 w-4 text-accent" /><h2 className="font-display text-lg font-extrabold">Domande frequenti</h2></div>
        <div className="space-y-2">
          {FAQ_ITEMS.map((item, index) => <div key={item.q} className="rounded-lg border border-border">
            <button onClick={() => setOpenIndex(openIndex === index ? null : index)} className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold">
              {item.q}
              <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${openIndex === index ? "rotate-180" : ""}`} />
            </button>
            {openIndex === index && <p className="px-4 pb-4 text-sm leading-6 text-muted-foreground">{item.a}</p>}
          </div>)}
        </div>
      </section>

      <section className="relative overflow-hidden rounded-xl bg-primary p-6 text-primary-foreground shadow-lift">
        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary"><LifeBuoy className="h-5 w-5" /></span><div><h2 className="font-display text-lg font-extrabold">Serve altro aiuto?</h2><p className="mt-0.5 text-sm text-primary-foreground/65">Scrivici e ti rispondiamo il prima possibile.</p></div></div>
          <a href="mailto:supporto@preventiva-mente.app" className="inline-flex items-center gap-2 rounded-lg bg-secondary px-4 py-2.5 text-sm font-bold text-secondary-foreground"><Mail className="h-4 w-4" /> Contatta il supporto</a>
        </div>
      </section>
    </div>
  </>;
}

export default HelpPage;
