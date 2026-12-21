import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "./supabaseClient";
import { calculateQuote, type QuoteItemInput } from "./quoteMath";
import { useAuth } from "./auth";

export type { QuoteItemInput };

export type BusinessProfile = {
  id: number;
  businessName: string;
  ownerName: string;
  vatNumber: string;
  taxCode: string;
  address: string;
  city: string;
  postalCode: string;
  province: string;
  phone: string;
  email: string;
  website: string;
  logoUrl: string | null;
  defaultVat: number;
  defaultPaymentTerms: string;
  defaultNotes: string;
  primaryColor: string;
};

export type Client = {
  id: number;
  name: string;
  companyName: string;
  vatNumber: string;
  taxCode: string;
  address: string;
  city: string;
  postalCode: string;
  province: string;
  email: string;
  phone: string;
  notes: string;
  quoteCount: number;
};

export type ClientInput = Omit<Client, "id" | "quoteCount">;

export type QuoteStatus = "draft" | "sent" | "accepted" | "rejected" | "expired";

export type QuoteItem = {
  id: number;
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  discount: number;
  vatRate: number;
  total: number;
  sortOrder: number;
};

export type Quote = {
  id: number;
  clientId: number;
  quoteNumber: string;
  date: string;
  validUntil: string;
  status: QuoteStatus;
  subtotal: number;
  discount: number;
  globalDiscount: number;
  taxableAmount: number;
  vat: number;
  total: number;
  notes: string;
  terms: string;
  createdAt: string;
  clientName: string;
  items: QuoteItem[];
};

export type QuoteInput = {
  clientId: number;
  date: string;
  validUntil: string;
  status: QuoteStatus;
  notes: string;
  terms: string;
  globalDiscount?: number;
  items: QuoteItemInput[];
};

export type Entitlement = {
  plan: string;
  effectivePlan: string;
  isPremium: boolean;
  temporaryExpiresAt: string | null;
  rewardsUsedToday: number;
  rewardsLimit: number;
  adMode: string;
};

const REWARD_LIMIT = 3;
const REWARD_DURATION_SECONDS = 900;

function profileFromRow(row: any): BusinessProfile {
  return {
    id: row.id,
    businessName: row.business_name,
    ownerName: row.owner_name,
    vatNumber: row.vat_number,
    taxCode: row.tax_code,
    address: row.address,
    city: row.city,
    postalCode: row.postal_code,
    province: row.province,
    phone: row.phone,
    email: row.email,
    website: row.website,
    logoUrl: row.logo_url,
    defaultVat: Number(row.default_vat),
    defaultPaymentTerms: row.default_payment_terms,
    defaultNotes: row.default_notes,
    primaryColor: row.primary_color,
  };
}

function clientFromRow(row: any): Client {
  return {
    id: row.id,
    name: row.name,
    companyName: row.company_name,
    vatNumber: row.vat_number,
    taxCode: row.tax_code,
    address: row.address,
    city: row.city,
    postalCode: row.postal_code,
    province: row.province,
    email: row.email,
    phone: row.phone,
    notes: row.notes,
    quoteCount: row.quoteCount ?? 0,
  };
}

function itemFromRow(row: any): QuoteItem {
  return {
    id: row.id,
    description: row.description,
    quantity: Number(row.quantity),
    unit: row.unit,
    unitPrice: Number(row.unit_price),
    discount: Number(row.discount),
    vatRate: Number(row.vat_rate),
    total: Number(row.total),
    sortOrder: row.sort_order,
  };
}

function quoteFromRow(row: any): Quote {
  const client = row.clients;
  // Un preventivo in bozza o inviato la cui validità è passata (data
  // italiana) risulta scaduto, senza doverlo segnare a mano.
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(new Date());
  const status: QuoteStatus =
    (row.status === "draft" || row.status === "sent") && row.valid_until && String(row.valid_until).slice(0, 10) < today
      ? "expired"
      : row.status;
  return {
    id: row.id,
    clientId: row.client_id,
    quoteNumber: row.quote_number,
    date: row.date,
    validUntil: row.valid_until,
    status,
    subtotal: Number(row.subtotal),
    discount: Number(row.discount),
    globalDiscount: Number(row.global_discount ?? 0),
    taxableAmount: Number(row.taxable_amount),
    vat: Number(row.vat),
    total: Number(row.total),
    notes: row.notes,
    terms: row.terms,
    createdAt: row.created_at,
    clientName: client?.company_name || client?.name || "Cliente",
    items: (row.quote_items ?? [])
      .slice()
      .sort((a: any, b: any) => a.sort_order - b.sort_order)
      .map(itemFromRow),
  };
}

function requireUserId(userId: string | undefined): string {
  if (!userId) throw new Error("Utente non autenticato");
  return userId;
}

// ---------- Profile ----------

export function useGetProfile() {
  const { session } = useAuth();
  const userId = session?.user.id;
  return useQuery({
    queryKey: ["profile", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from("business_profiles").select("*").eq("user_id", userId).limit(1).maybeSingle();
      if (error) throw error;
      return data ? profileFromRow(data) : null;
    },
  });
}

export function useUpdateProfile() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ data }: { data: Partial<BusinessProfile> }) => {
      requireUserId(userId);
      const payload: Record<string, unknown> = {};
      if (data.businessName !== undefined) payload.business_name = data.businessName;
      if (data.ownerName !== undefined) payload.owner_name = data.ownerName;
      if (data.vatNumber !== undefined) payload.vat_number = data.vatNumber;
      if (data.taxCode !== undefined) payload.tax_code = data.taxCode;
      if (data.address !== undefined) payload.address = data.address;
      if (data.city !== undefined) payload.city = data.city;
      if (data.postalCode !== undefined) payload.postal_code = data.postalCode;
      if (data.province !== undefined) payload.province = data.province;
      if (data.phone !== undefined) payload.phone = data.phone;
      if (data.email !== undefined) payload.email = data.email;
      if (data.website !== undefined) payload.website = data.website;
      if (data.logoUrl !== undefined) payload.logo_url = data.logoUrl;
      if (data.defaultVat !== undefined) payload.default_vat = data.defaultVat;
      if (data.defaultPaymentTerms !== undefined) payload.default_payment_terms = data.defaultPaymentTerms;
      if (data.defaultNotes !== undefined) payload.default_notes = data.defaultNotes;
      if (data.primaryColor !== undefined) payload.primary_color = data.primaryColor;
      const { data: updated, error } = await supabase
        .from("business_profiles")
        .update(payload)
        .eq("user_id", userId)
        .select("*")
        .single();
      if (error) throw error;
      return profileFromRow(updated);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["profile", userId] }),
  });
}

// ---------- Clients ----------

async function fetchClients(userId: string, search?: string) {
  let query = supabase.from("clients").select("*").eq("user_id", userId).order("company_name", { ascending: true });
  if (search) {
    // Cerca su azienda, nome, email e telefono. I caratteri speciali della
    // sintassi or() di PostgREST vanno rimossi dal termine cercato.
    const term = search.replace(/[%_,()*\\]/g, " ").trim();
    if (term) {
      query = query.or(
        `company_name.ilike.%${term}%,name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`,
      );
    }
  }
  const { data: rows, error } = await query;
  if (error) throw error;
  const { data: quoteRows, error: qError } = await supabase.from("quotes").select("client_id").eq("user_id", userId);
  if (qError) throw qError;
  const counts = new Map<number, number>();
  for (const row of quoteRows ?? []) counts.set(row.client_id, (counts.get(row.client_id) ?? 0) + 1);
  return (rows ?? []).map((row) => clientFromRow({ ...row, quoteCount: counts.get(row.id) ?? 0 }));
}

export function useListClients(params?: { search?: string }) {
  const { session } = useAuth();
  const userId = session?.user.id;
  return useQuery({
    queryKey: ["clients", userId, params?.search ?? ""],
    enabled: !!userId,
    queryFn: () => fetchClients(userId as string, params?.search),
  });
}

export function useCreateClient() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ data }: { data: ClientInput }) => {
      requireUserId(userId);
      const { data: created, error } = await supabase
        .from("clients")
        .insert({
          user_id: userId,
          name: data.name,
          company_name: data.companyName,
          vat_number: data.vatNumber,
          tax_code: data.taxCode,
          address: data.address,
          city: data.city,
          postal_code: data.postalCode,
          province: data.province,
          email: data.email,
          phone: data.phone,
          notes: data.notes,
        })
        .select("*")
        .single();
      if (error) throw error;
      return clientFromRow({ ...created, quoteCount: 0 });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["clients", userId] }),
  });
}

export function useUpdateClient() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: ClientInput }) => {
      const { data: updated, error } = await supabase
        .from("clients")
        .update({
          name: data.name,
          company_name: data.companyName,
          vat_number: data.vatNumber,
          tax_code: data.taxCode,
          address: data.address,
          city: data.city,
          postal_code: data.postalCode,
          province: data.province,
          email: data.email,
          phone: data.phone,
          notes: data.notes,
        })
        .eq("id", id)
        .eq("user_id", userId)
        .select("*")
        .single();
      if (error) throw error;
      return clientFromRow(updated);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["clients", userId] }),
  });
}

export function useDeleteClient() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: number }) => {
      const { error } = await supabase.from("clients").delete().eq("id", id).eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["clients", userId] }),
  });
}

// ---------- Quotes ----------

const QUOTE_SELECT = "*, clients(name, company_name), quote_items(*)";

async function fetchQuotes(userId: string, search?: string, status?: string) {
  let query = supabase.from("quotes").select(QUOTE_SELECT).eq("user_id", userId).order("created_at", { ascending: false });
  if (status) query = query.eq("status", status);
  const { data, error } = await query;
  if (error) throw error;
  let quotes = (data ?? []).map(quoteFromRow);
  if (search) {
    const needle = search.toLowerCase();
    quotes = quotes.filter((q) => q.quoteNumber.toLowerCase().includes(needle) || q.clientName.toLowerCase().includes(needle));
  }
  return quotes;
}

export function useListQuotes(params?: { search?: string; status?: QuoteStatus }) {
  const { session } = useAuth();
  const userId = session?.user.id;
  return useQuery({
    queryKey: ["quotes", userId, params?.search ?? "", params?.status ?? ""],
    enabled: !!userId,
    queryFn: () => fetchQuotes(userId as string, params?.search, params?.status),
  });
}

export function useGetQuote(id: number) {
  const { session } = useAuth();
  const userId = session?.user.id;
  return useQuery({
    queryKey: ["quote", userId, id],
    enabled: !!userId && !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from("quotes").select(QUOTE_SELECT).eq("id", id).eq("user_id", userId).single();
      if (error) throw error;
      return quoteFromRow(data);
    },
  });
}

export function useGetDashboardSummary() {
  const { session } = useAuth();
  const userId = session?.user.id;
  return useQuery({
    queryKey: ["dashboard", userId],
    enabled: !!userId,
    queryFn: async () => {
      const [quotes, clients] = await Promise.all([fetchQuotes(userId as string), fetchClients(userId as string)]);
      return {
        totalQuotes: quotes.length,
        pendingQuotes: quotes.filter((q) => q.status === "draft" || q.status === "sent").length,
        totalClients: clients.length,
        totalValue: quotes.reduce((sum, q) => sum + q.total, 0),
        recentQuotes: quotes.slice(0, 4),
      };
    },
  });
}

async function insertQuote(userId: string, data: QuoteInput) {
  const calculated = calculateQuote(data.items, data.globalDiscount ?? 0);
  const { data: created, error } = await supabase
    .from("quotes")
    .insert({
      user_id: userId,
      client_id: data.clientId,
      quote_number: `TMP-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      date: data.date,
      valid_until: data.validUntil,
      status: data.status,
      subtotal: calculated.subtotal,
      discount: calculated.discount,
      global_discount: calculated.globalDiscount,
      taxable_amount: calculated.taxableAmount,
      vat: calculated.vat,
      total: calculated.total,
      notes: data.notes,
      terms: data.terms,
    })
    .select("id")
    .single();
  if (error) throw error;
  const quoteNumber = `PREV-${data.date.slice(0, 4)}-${String(created.id).padStart(4, "0")}`;
  await supabase.from("quotes").update({ quote_number: quoteNumber }).eq("id", created.id);
  await supabase.from("quote_items").insert(
    calculated.items.map((item, index) => ({
      quote_id: created.id,
      description: item.description,
      quantity: item.quantity,
      unit: item.unit,
      unit_price: item.unitPrice,
      discount: item.discount,
      vat_rate: item.vatRate,
      total: item.total,
      sort_order: index,
    })),
  );
  return created.id as number;
}

export function useCreateQuote() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ data }: { data: QuoteInput }) => {
      requireUserId(userId);
      const id = await insertQuote(userId as string, data);
      const { data: row, error } = await supabase.from("quotes").select(QUOTE_SELECT).eq("id", id).single();
      if (error) throw error;
      return quoteFromRow(row);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["quotes", userId] });
      qc.invalidateQueries({ queryKey: ["dashboard", userId] });
    },
  });
}

export function useUpdateQuote() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: QuoteInput }) => {
      const calculated = calculateQuote(data.items, data.globalDiscount ?? 0);
      const { error } = await supabase
        .from("quotes")
        .update({
          client_id: data.clientId,
          date: data.date,
          valid_until: data.validUntil,
          status: data.status,
          subtotal: calculated.subtotal,
          discount: calculated.discount,
          global_discount: calculated.globalDiscount,
          taxable_amount: calculated.taxableAmount,
          vat: calculated.vat,
          total: calculated.total,
          notes: data.notes,
          terms: data.terms,
        })
        .eq("id", id)
        .eq("user_id", userId);
      if (error) throw error;
      await supabase.from("quote_items").delete().eq("quote_id", id);
      await supabase.from("quote_items").insert(
        calculated.items.map((item, index) => ({
          quote_id: id,
          description: item.description,
          quantity: item.quantity,
          unit: item.unit,
          unit_price: item.unitPrice,
          discount: item.discount,
          vat_rate: item.vatRate,
          total: item.total,
          sort_order: index,
        })),
      );
      const { data: row, error: readError } = await supabase.from("quotes").select(QUOTE_SELECT).eq("id", id).single();
      if (readError) throw readError;
      return quoteFromRow(row);
    },
    onSuccess: (quote) => {
      qc.invalidateQueries({ queryKey: ["quotes", userId] });
      qc.invalidateQueries({ queryKey: ["dashboard", userId] });
      qc.setQueryData(["quote", userId, quote.id], quote);
    },
  });
}

export function useDeleteQuote() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: number }) => {
      await supabase.from("quote_items").delete().eq("quote_id", id);
      const { error } = await supabase.from("quotes").delete().eq("id", id).eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["quotes", userId] });
      qc.invalidateQueries({ queryKey: ["dashboard", userId] });
    },
  });
}

export function useDuplicateQuote() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: number }) => {
      const { data: source, error } = await supabase.from("quotes").select(QUOTE_SELECT).eq("id", id).single();
      if (error) throw error;
      const sourceQuote = quoteFromRow(source);
      const newId = await insertQuote(userId as string, {
        clientId: sourceQuote.clientId,
        date: sourceQuote.date,
        validUntil: sourceQuote.validUntil,
        status: "draft",
        notes: sourceQuote.notes,
        terms: sourceQuote.terms,
        globalDiscount: sourceQuote.globalDiscount,
        items: sourceQuote.items.map((item) => ({
          description: item.description,
          quantity: item.quantity,
          unit: item.unit,
          unitPrice: item.unitPrice,
          discount: item.discount,
          vatRate: item.vatRate,
        })),
      });
      const { data: row, error: readError } = await supabase.from("quotes").select(QUOTE_SELECT).eq("id", newId).single();
      if (readError) throw readError;
      return quoteFromRow(row);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["quotes", userId] });
      qc.invalidateQueries({ queryKey: ["dashboard", userId] });
    },
  });
}

// ---------- Entitlements (free trial / premium) ----------

function romeDateKey(date: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(date);
}

async function fetchEntitlement(userId: string): Promise<Entitlement> {
  const now = new Date();
  const { data: sessions, error } = await supabase
    .from("temporary_premium_sessions")
    .select("expires_at")
    .eq("user_id", userId)
    .order("expires_at", { ascending: false })
    .limit(1);
  if (error) throw error;
  const latestExpiry = sessions?.[0]?.expires_at ? new Date(sessions[0].expires_at) : null;
  const expiresAt = latestExpiry && latestExpiry > now ? latestExpiry : null;
  const rewardDate = romeDateKey(now);
  const { data: events, error: eventsError } = await supabase
    .from("ad_reward_events")
    .select("id")
    .eq("user_id", userId)
    .eq("reward_date", rewardDate);
  if (eventsError) throw eventsError;
  const isTemporaryPremium = Boolean(expiresAt);
  // Il piano assegnato dall'amministratore (profiles.subscription_status)
  // deve valere quanto le sessioni Premium temporanee: prima veniva
  // ignorato e un account Premium risultava sempre FREE.
  const { data: profileRow } = await supabase
    .from("profiles")
    .select("subscription_status, subscription_expires_at")
    .eq("id", userId)
    .maybeSingle();
  const subscriptionActive =
    profileRow?.subscription_status === "premium" &&
    (!profileRow.subscription_expires_at || new Date(profileRow.subscription_expires_at) > now);
  const isPremium = subscriptionActive || isTemporaryPremium;
  return {
    plan: subscriptionActive ? "PREMIUM" : isTemporaryPremium ? "TEMPORARY_PREMIUM" : "FREE",
    effectivePlan: subscriptionActive ? "PREMIUM" : isTemporaryPremium ? "TEMPORARY_PREMIUM" : "FREE",
    isPremium,
    temporaryExpiresAt: expiresAt?.toISOString() ?? null,
    rewardsUsedToday: events?.length ?? 0,
    rewardsLimit: REWARD_LIMIT,
    adMode: "TEST",
  };
}

export function useGetEntitlements() {
  const { session } = useAuth();
  const userId = session?.user.id;
  return useQuery({
    queryKey: ["entitlements", userId],
    enabled: !!userId,
    queryFn: () => fetchEntitlement(userId as string),
  });
}

export function useClaimReward() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ data }: { data: { providerRewardId: string; completed: boolean } }) => {
      requireUserId(userId);
      if (!data.completed) throw new Error("La pubblicità non risulta completata");
      const current = await fetchEntitlement(userId as string);
      if (current.rewardsUsedToday >= REWARD_LIMIT) throw new Error("DAILY_LIMIT");
      const now = new Date();
      await supabase.from("ad_reward_events").insert({
        user_id: userId,
        provider: "test",
        provider_reward_id: data.providerRewardId,
        reward_date: romeDateKey(now),
        duration_seconds: REWARD_DURATION_SECONDS,
      });
      const { data: existing } = await supabase
        .from("temporary_premium_sessions")
        .select("expires_at")
        .eq("user_id", userId)
        .order("expires_at", { ascending: false })
        .limit(1);
      const base = existing?.[0]?.expires_at && new Date(existing[0].expires_at) > now ? new Date(existing[0].expires_at) : now;
      const expiresAt = new Date(base.getTime() + REWARD_DURATION_SECONDS * 1000);
      await supabase.from("temporary_premium_sessions").insert({
        user_id: userId,
        started_at: now.toISOString(),
        expires_at: expiresAt.toISOString(),
        source: "test_rewarded_ad",
      });
      return fetchEntitlement(userId as string);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["entitlements", userId] }),
  });
}

// ---------- Listino prezzi ----------

export type PriceListItem = {
  id: number;
  name: string;
  description: string;
  unit: string;
  unitPrice: number;
  vatRate: number;
  category: string;
};

export type PriceListItemInput = Omit<PriceListItem, "id">;

function priceListItemFromRow(row: any): PriceListItem {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    unit: row.unit,
    unitPrice: Number(row.unit_price),
    vatRate: Number(row.vat_rate),
    category: row.category,
  };
}

export function useListPriceItems(search?: string) {
  const { session } = useAuth();
  const userId = session?.user.id;
  return useQuery({
    queryKey: ["price-list", userId, search ?? ""],
    enabled: !!userId,
    queryFn: async () => {
      let query = supabase.from("price_list_items").select("*").eq("user_id", userId).order("name", { ascending: true });
      if (search) query = query.ilike("name", `%${search}%`);
      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []).map(priceListItemFromRow);
    },
  });
}

export function useCreatePriceItem() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ data }: { data: PriceListItemInput }) => {
      requireUserId(userId);
      const { data: created, error } = await supabase
        .from("price_list_items")
        .insert({ user_id: userId, name: data.name, description: data.description, unit: data.unit, unit_price: data.unitPrice, vat_rate: data.vatRate, category: data.category })
        .select("*")
        .single();
      if (error) throw error;
      return priceListItemFromRow(created);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["price-list", userId] }),
  });
}

export function useUpdatePriceItem() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: PriceListItemInput }) => {
      const { data: updated, error } = await supabase
        .from("price_list_items")
        .update({ name: data.name, description: data.description, unit: data.unit, unit_price: data.unitPrice, vat_rate: data.vatRate, category: data.category })
        .eq("id", id).eq("user_id", userId)
        .select("*")
        .single();
      if (error) throw error;
      return priceListItemFromRow(updated);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["price-list", userId] }),
  });
}

export function useDeletePriceItem() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: number }) => {
      const { error } = await supabase.from("price_list_items").delete().eq("id", id).eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["price-list", userId] }),
  });
}

// ---------- Agenda / appuntamenti ----------

export type AppointmentStatus = "scheduled" | "done" | "cancelled";

export type Appointment = {
  id: number;
  clientId: number | null;
  clientName: string | null;
  title: string;
  notes: string;
  location: string;
  startsAt: string;
  endsAt: string | null;
  status: AppointmentStatus;
};

export type AppointmentInput = {
  clientId: number | null;
  title: string;
  notes: string;
  location: string;
  startsAt: string;
  endsAt: string | null;
  status: AppointmentStatus;
};

function appointmentFromRow(row: any): Appointment {
  const client = row.clients;
  return {
    id: row.id,
    clientId: row.client_id,
    clientName: client ? (client.company_name || client.name) : null,
    title: row.title,
    notes: row.notes,
    location: row.location,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    status: row.status,
  };
}

const APPOINTMENT_SELECT = "*, clients(name, company_name)";

export function useListAppointments(range?: { from: string; to: string }) {
  const { session } = useAuth();
  const userId = session?.user.id;
  return useQuery({
    queryKey: ["appointments", userId, range?.from ?? "", range?.to ?? ""],
    enabled: !!userId,
    queryFn: async () => {
      let query = supabase.from("appointments").select(APPOINTMENT_SELECT).eq("user_id", userId).order("starts_at", { ascending: true });
      if (range) query = query.gte("starts_at", range.from).lt("starts_at", range.to);
      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []).map(appointmentFromRow);
    },
  });
}

export function useCreateAppointment() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ data }: { data: AppointmentInput }) => {
      requireUserId(userId);
      const { data: created, error } = await supabase
        .from("appointments")
        .insert({ user_id: userId, client_id: data.clientId, title: data.title, notes: data.notes, location: data.location, starts_at: data.startsAt, ends_at: data.endsAt, status: data.status })
        .select(APPOINTMENT_SELECT)
        .single();
      if (error) throw error;
      return appointmentFromRow(created);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["appointments", userId] }),
  });
}

export function useUpdateAppointment() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: AppointmentInput }) => {
      const { data: updated, error } = await supabase
        .from("appointments")
        .update({ client_id: data.clientId, title: data.title, notes: data.notes, location: data.location, starts_at: data.startsAt, ends_at: data.endsAt, status: data.status })
        .eq("id", id).eq("user_id", userId)
        .select(APPOINTMENT_SELECT)
        .single();
      if (error) throw error;
      return appointmentFromRow(updated);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["appointments", userId] }),
  });
}

export function useDeleteAppointment() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: number }) => {
      const { error } = await supabase.from("appointments").delete().eq("id", id).eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["appointments", userId] }),
  });
}

// ---------- Account / ruolo ----------

export function useIsAdmin() {
  const { session } = useAuth();
  const userId = session?.user.id;
  return useQuery({
    queryKey: ["account-role", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
      if (error) throw error;
      return data?.role === "admin";
    },
  });
}

// ---------- Changelog / notifiche aggiornamenti ----------

export type ChangelogEntry = {
  id: number;
  version: string | null;
  title: string;
  description: string;
  audience: "all" | "admin";
  publishedAt: string;
  isRead: boolean;
};

export function useListChangelog() {
  const { session } = useAuth();
  const userId = session?.user.id;
  return useQuery({
    queryKey: ["changelog", userId],
    enabled: !!userId,
    refetchInterval: 5 * 60 * 1000,
    queryFn: async () => {
      const { data: entries, error } = await supabase
        .from("changelog_entries")
        .select("*")
        .order("published_at", { ascending: false })
        .limit(30);
      if (error) throw error;
      const { data: reads, error: readsError } = await supabase.from("changelog_reads").select("entry_id").eq("user_id", userId);
      if (readsError) throw readsError;
      const readIds = new Set((reads ?? []).map((r) => r.entry_id));
      return (entries ?? []).map((row): ChangelogEntry => ({
        id: row.id,
        version: row.version,
        title: row.title,
        description: row.description,
        audience: row.audience,
        publishedAt: row.published_at,
        isRead: readIds.has(row.id),
      }));
    },
  });
}

export function useMarkChangelogRead() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ entryIds }: { entryIds: number[] }) => {
      requireUserId(userId);
      if (entryIds.length === 0) return;
      const { error } = await supabase
        .from("changelog_reads")
        .upsert(entryIds.map((entry_id) => ({ user_id: userId, entry_id })), { onConflict: "user_id,entry_id", ignoreDuplicates: true });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["changelog", userId] }),
  });
}

export function useCreateChangelogEntry() {
  const qc = useQueryClient();
  const { session } = useAuth();
  const userId = session?.user.id;
  return useMutation({
    mutationFn: async ({ data }: { data: { version: string; title: string; description: string; audience: "all" | "admin" } }) => {
      const { error } = await supabase.from("changelog_entries").insert({
        version: data.version || null,
        title: data.title,
        description: data.description,
        audience: data.audience,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["changelog", userId] }),
  });
}

// ---------- Admin: gestione utenti ----------

export type AdminUser = {
  id: string;
  email: string;
  role: string;
  subscriptionStatus: string | null;
  subscriptionExpiresAt: string | null;
  createdAt: string;
};

function adminUserFromRow(row: any): AdminUser {
  return {
    id: row.id,
    email: row.email,
    role: row.role,
    subscriptionStatus: row.subscription_status,
    subscriptionExpiresAt: row.subscription_expires_at,
    createdAt: row.created_at,
  };
}

export function useListUsers() {
  const { session } = useAuth();
  const userId = session?.user.id;
  return useQuery({
    queryKey: ["admin-users", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map(adminUserFromRow);
    },
  });
}

export function useUpdateUserRole() {
  const qc = useQueryClient();
  const { session } = useAuth();
  const userId = session?.user.id;
  return useMutation({
    mutationFn: async ({ id, role }: { id: string; role: string }) => {
      const { error } = await supabase.from("profiles").update({ role }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users", userId] }),
  });
}

export function useUpdateUserSubscription() {
  const qc = useQueryClient();
  const { session } = useAuth();
  const userId = session?.user.id;
  return useMutation({
    mutationFn: async ({ id, subscriptionStatus, subscriptionExpiresAt }: { id: string; subscriptionStatus: string; subscriptionExpiresAt: string | null }) => {
      const { error } = await supabase
        .from("profiles")
        .update({ subscription_status: subscriptionStatus, subscription_expires_at: subscriptionExpiresAt })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users", userId] }),
  });
}

// ---------- Admin: parametri di configurazione ----------

export type GlobalSettings = {
  id: number;
  primaryColor: string | null;
  secondaryColor: string | null;
  menuLabels: Record<string, string>;
  menuOrder: string[];
  menuVisibility: Record<string, boolean>;
};

function globalSettingsFromRow(row: any): GlobalSettings {
  return {
    id: row.id,
    primaryColor: row.primary_color,
    secondaryColor: row.secondary_color,
    menuLabels: row.menu_labels ?? {},
    menuOrder: row.menu_order ?? [],
    menuVisibility: row.menu_visibility ?? {},
  };
}

export function useGetGlobalSettings() {
  return useQuery({
    queryKey: ["global-settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("global_settings").select("*").limit(1).maybeSingle();
      if (error) throw error;
      return data ? globalSettingsFromRow(data) : null;
    },
  });
}

export function useUpdateGlobalSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: number;
      data: Partial<{ primaryColor: string; secondaryColor: string; menuLabels: Record<string, string>; menuOrder: string[]; menuVisibility: Record<string, boolean> }>;
    }) => {
      const payload: Record<string, unknown> = {};
      if (data.primaryColor !== undefined) payload.primary_color = data.primaryColor;
      if (data.secondaryColor !== undefined) payload.secondary_color = data.secondaryColor;
      if (data.menuLabels !== undefined) payload.menu_labels = data.menuLabels;
      if (data.menuOrder !== undefined) payload.menu_order = data.menuOrder;
      if (data.menuVisibility !== undefined) payload.menu_visibility = data.menuVisibility;
      const { error } = await supabase.from("global_settings").update(payload).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["global-settings"] }),
  });
}

// ---------- Admin: form personalizzati ----------

export type FormFieldDef = { key: string; label: string; type: string; required: boolean };

export type FormDefinition = {
  id: number;
  formKey: string;
  label: string;
  fields: FormFieldDef[];
};

function formDefinitionFromRow(row: any): FormDefinition {
  return { id: row.id, formKey: row.form_key, label: row.label, fields: row.fields ?? [] };
}

export function useListFormDefinitions() {
  return useQuery({
    queryKey: ["form-definitions"],
    queryFn: async () => {
      const { data, error } = await supabase.from("form_definitions").select("*").order("id", { ascending: true });
      if (error) throw error;
      return (data ?? []).map(formDefinitionFromRow);
    },
  });
}

export function useCreateFormDefinition() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ data }: { data: { formKey: string; label: string; fields: FormFieldDef[] } }) => {
      const { error } = await supabase.from("form_definitions").insert({ form_key: data.formKey, label: data.label, fields: data.fields });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["form-definitions"] }),
  });
}

export function useUpdateFormDefinition() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: number; data: { label?: string; fields?: FormFieldDef[] } }) => {
      const payload: Record<string, unknown> = {};
      if (data.label !== undefined) payload.label = data.label;
      if (data.fields !== undefined) payload.fields = data.fields;
      const { error } = await supabase.from("form_definitions").update(payload).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["form-definitions"] }),
  });
}

export function useDeleteFormDefinition() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: number }) => {
      const { error } = await supabase.from("form_definitions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["form-definitions"] }),
  });
}

// ---------- Query key helpers (parity with previous API client) ----------

export const getGetProfileQueryKey = (userId?: string) => ["profile", userId];
export const getGetDashboardSummaryQueryKey = (userId?: string) => ["dashboard", userId];
export const getListClientsQueryKey = (userId?: string) => ["clients", userId];
export const getListQuotesQueryKey = (userId?: string) => ["quotes", userId];
export const getGetQuoteQueryKey = (userId?: string, id?: number) => ["quote", userId, id];
export const getGetEntitlementsQueryKey = (userId?: string) => ["entitlements", userId];
