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

export function calculateItem(item: QuoteItemInput) {
  const gross = item.quantity * item.unitPrice;
  const discount = gross * (item.discount / 100);
  const total = gross - discount;
  return { ...item, total: roundMoney(total), discountAmount: roundMoney(discount) };
}

export function calculateQuote(items: QuoteItemInput[], globalDiscount = 0) {
  const calculated = items.map(calculateItem);
  const subtotal = roundMoney(calculated.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0));
  const discount = roundMoney(calculated.reduce((sum, item) => sum + item.discountAmount, 0));
  // Netto dopo gli sconti di riga, prima dello sconto documento (= somma dei totali riga)
  const netBeforeGlobal = roundMoney(calculated.reduce((sum, item) => sum + item.total, 0));
  const appliedGlobalDiscount = Math.min(Math.max(globalDiscount || 0, 0), netBeforeGlobal);
  // Lo sconto documento viene prorogato proporzionalmente su ogni riga, cosi l'IVA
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
    globalDiscount: roundMoney(appliedGlobalDiscount),
    taxableAmount,
    vat,
    total: roundMoney(taxableAmount + vat),
  };
}
