// Validazioni leggere per i campi anagrafici: i campi sono facoltativi,
// ma se compilati devono avere un formato plausibile. Restituiscono un
// messaggio in italiano oppure null se il valore va bene.

export function validateVatNumber(value: string): string | null {
  const v = value.trim().toUpperCase().replace(/^IT/, "").replace(/[\s.]/g, "");
  if (!v) return null;
  if (!/^\d{11}$/.test(v)) return "La Partita IVA deve avere 11 cifre.";
  return null;
}

export function validateTaxCode(value: string): string | null {
  const v = value.trim().toUpperCase().replace(/\s/g, "");
  if (!v) return null;
  if (/^\d{11}$/.test(v)) return null; // codice fiscale numerico (società)
  if (!/^[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]$/.test(v)) {
    return "Il codice fiscale non sembra corretto (16 caratteri, es. RSSMRA80A01H501U).";
  }
  return null;
}

export function validatePostalCode(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  if (!/^\d{5}$/.test(v)) return "Il CAP deve avere 5 cifre.";
  return null;
}

export function validateProvince(value: string): string | null {
  const v = value.trim().toUpperCase();
  if (!v) return null;
  if (!/^[A-Z]{2}$/.test(v)) return "La provincia va indicata con la sigla di 2 lettere (es. LU).";
  return null;
}

export function validatePhone(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  const digits = v.replace(/\D/g, "");
  if (!/^\+?[\d\s./-]+$/.test(v) || digits.length < 6 || digits.length > 15) {
    return "Il numero di telefono non sembra corretto.";
  }
  return null;
}

export function validateEmail(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return "L'indirizzo email non sembra corretto.";
  return null;
}

type Anagrafica = {
  vatNumber?: string;
  taxCode?: string;
  postalCode?: string;
  province?: string;
  phone?: string;
  email?: string;
};

/** Primo errore trovato tra i campi anagrafici, oppure null. */
export function validateAnagrafica(data: Anagrafica): string | null {
  return (
    validateVatNumber(data.vatNumber ?? "") ||
    validateTaxCode(data.taxCode ?? "") ||
    validatePostalCode(data.postalCode ?? "") ||
    validateProvince(data.province ?? "") ||
    validatePhone(data.phone ?? "") ||
    validateEmail(data.email ?? "")
  );
}

/** Data odierna (YYYY-MM-DD) nel fuso Europe/Rome, non UTC. */
export function todayRome(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(new Date());
}

/** Data Europe/Rome tra N giorni (YYYY-MM-DD). */
export function dateRomePlusDays(days: number): string {
  const [y, m, d] = todayRome().split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

/** Saluto in base all'ora italiana. */
export function greetingRome(): string {
  const hour = Number(
    new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", hour: "numeric", hourCycle: "h23" }).format(new Date()),
  );
  if (hour < 12) return "Buongiorno";
  if (hour < 18) return "Buon pomeriggio";
  return "Buonasera";
}
