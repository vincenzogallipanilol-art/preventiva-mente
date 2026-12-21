export type QuoteItemInput = {
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  discount: number;
  vatRate: number;
};

export function roundMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function clamp(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return min;
  return Math.min(Math.max(value, min), max);
}

export function calculateItem(item: QuoteItemInput) {
  // Valori fuori range (sconto >100%, quantità/prezzo negativi) vengono
  // limitati qui, così un totale negativo non può mai essere salvato
  // nemmeno se arriva da dati già presenti o da un altro client.
  const quantity = clamp(item.quantity, 0, Number.MAX_SAFE_INTEGER);
  const unitPrice = clamp(item.unitPrice, 0, Number.MAX_SAFE_INTEGER);
  const discount = clamp(item.discount, 0, 100);
  const vatRate = clamp(item.vatRate, 0, 100);
  const gross = quantity * unitPrice;
  const discountAmount = gross * (discount / 100);
  const total = gross - discountAmount;
  return {
    ...item,
    quantity,
    unitPrice,
    discount,
    vatRate,
    total: roundMoney(total),
    discountAmount: roundMoney(discountAmount),
  };
}

export function calculateQuote(items: QuoteItemInput[], globalDiscount = 0) {
  const calculated = items.map(calculateItem);
  const subtotal = roundMoney(calculated.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0));
  const discount = roundMoney(calculated.reduce((sum, item) => sum + item.discountAmount, 0));
  // Netto dopo gli sconti di riga, prima dello sconto documento (= somma dei totali riga)
  const netBeforeGlobal = roundMoney(calculated.reduce((sum, item) => sum + item.total, 0));
  const appliedGlobalDiscount = roundMoney(clamp(globalDiscount || 0, 0, netBeforeGlobal));
  // Lo sconto documento viene ripartito proporzionalmente su ogni riga, cosi l'IVA
  // viene ricalcolata sulla base imponibile effettiva di ciascuna aliquota.
  const vat = roundMoney(calculated.reduce((sum, item) => {
    const weight = netBeforeGlobal > 0 ? item.total / netBeforeGlobal : 0;
    const itemTaxable = item.total - weight * appliedGlobalDiscount;
    return sum + itemTaxable * (item.vatRate / 100);
  }, 0));
  const taxableAmount = roundMoney(netBeforeGlobal - appliedGlobalDiscount);
  return {
    items: calculated,
    subtotal,
    discount,
    globalDiscount: appliedGlobalDiscount,
    taxableAmount,
    vat,
    // Il totale è la somma dei componenti già arrotondati e mostrati
    // (subtotale − sconti di riga − sconto documento + IVA), così i numeri
    // in pagina tornano sempre al centesimo.
    total: roundMoney(subtotal - discount - appliedGlobalDiscount + vat),
  };
}
