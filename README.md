# Preventiva-Mente

Migrazione da Replit (Express + Clerk + Postgres/Drizzle) a **GitHub Pages (statico) + Supabase (DB/Auth/Edge Functions)**, sul modello dell'app "Mister".

## Stato

- [x] Progetto Supabase creato: `preventiva-mente` (ref `zemmudhurplqrppjkkir`), stesso org di Mister.
- [x] Schema relazionale applicato (`supabase/migrations/001_init_schema.sql`): business_profiles, clients, quotes, quote_items, temporary_premium_sessions, ad_reward_events, profiles, global_settings, app_users, form_definitions. RLS attiva su tutte le tabelle, pattern `is_admin()` mutuato da Mister.
- [x] Repo GitHub creato (privato).
- [ ] **BLOCCO: frontend non ancora recuperato.** L'app Replit live (quella con Premium page, menu customization, theming) non è raggiungibile da questa sessione: `search_apps` del connettore Replit non restituisce alcuna app. Va verificato l'accesso Replit o va incollato/esportato il codice sorgente aggiornato.
- [ ] Build statica Vite + routing client-side (sostituisce Express/Wouter server-side).
- [ ] Generazione PDF lato client (sostituisce il backend Express con `@react-pdf/renderer`).
- [ ] Auth: da Clerk a Supabase Auth (Google OAuth), pattern `profiles`/`is_admin()` come Mister.
- [ ] GitHub Actions deploy su Pages (come Mister: build + publish su push a `main`).
- [ ] Edge Function periodica + `pg_cron` ogni 15' per tenere il progetto Supabase attivo (pattern `mister-tick`).

## Note

Lo zip originale (`Preventiva-Mentezip`, da Google Drive) contiene solo lo schema Drizzle (`lib/db/src/schema/preventiva.ts`) e uno scaffold frontend vuoto — non riflette il lavoro fatto successivamente su Replit (Premium page, PayPal, theming, menu). Quel lavoro va recuperato dalla fonte Replit o da export manuale prima di completare la migrazione.
