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

export function calculateQuote(items: QuoteItemInput[]) {
  const calculated = items.map(calculateItem);
  const subtotal = roundMoney(calculated.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0));
  const discount = roundMoney(calculated.reduce((sum, item) => sum + item.discountAmount, 0));
  const taxableAmount = roundMoney(subtotal - discount);
  const vat = roundMoney(calculated.reduce((sum, item) => sum + item.total * (item.vatRate / 100), 0));
  return { items: calculated, subtotal, discount, taxableAmount, vat, total: roundMoney(taxableAmount + vat) };
}
