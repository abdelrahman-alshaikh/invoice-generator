/* Invoice arithmetic. Money is held in whole minor units (cents, fils), so totals never drift. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.InvoiceLogic = api;
})(typeof self !== "undefined" ? self : this, function () {
  const CURRENCIES = {
    USD: ["US dollar", 2], EUR: ["Euro", 2], GBP: ["Pound sterling", 2], JOD: ["Jordanian dinar", 3],
    SAR: ["Saudi riyal", 2], AED: ["UAE dirham", 2], EGP: ["Egyptian pound", 2], KWD: ["Kuwaiti dinar", 3], JPY: ["Japanese yen", 0],
  };
  const decimals = (c) => CURRENCIES[c][1];
  const toNumber = (v) => { const n = parseFloat(v); return Number.isFinite(n) && n > 0 ? n : 0; };
  const percent = (v) => Math.min(100, toNumber(v));
  // The small nudge undoes binary float error, so 1.005 rounds to 1.01.
  const round = (n) => Math.round(n + 1e-7);

  const lineTotal = (item, currency) => round(toNumber(item.qty) * toNumber(item.rate) * 10 ** decimals(currency));

  /** Discount comes off the subtotal first; tax applies to what is left. */
  function totals({ items, currency, discount, tax }) {
    const lines = items.map((i) => lineTotal(i, currency));
    const subtotal = lines.reduce((a, b) => a + b, 0);
    const discountAmount = round((subtotal * percent(discount)) / 100);
    const taxAmount = round(((subtotal - discountAmount) * percent(tax)) / 100);
    return { lines, subtotal, discountAmount, taxAmount, total: subtotal - discountAmount + taxAmount };
  }

  function format(minor, currency) {
    const d = decimals(currency);
    return new Intl.NumberFormat("en-US", { style: "currency", currency, currencyDisplay: "narrowSymbol", minimumFractionDigits: d, maximumFractionDigits: d }).format(minor / 10 ** d);
  }

  /** INV-0099 becomes INV-0100; a number without digits gets "-2". */
  function nextNumber(n) {
    const m = String(n).match(/^(.*?)(\d+)(\D*)$/);
    return m ? m[1] + String(+m[2] + 1).padStart(m[2].length, "0") + m[3] : `${n}-2`;
  }

  function addDays(iso, days) {
    const d = new Date(iso + "T00:00:00Z");
    if (isNaN(d)) return "";
    d.setUTCDate(d.getUTCDate() + Number(days));
    return d.toISOString().slice(0, 10);
  }

  /** What still has to be filled in before the invoice is worth sending. */
  function problems(inv) {
    const out = [];
    if (!inv.fromName.trim()) out.push(["fromName", "Add your name or business name."]);
    if (!inv.toName.trim()) out.push(["toName", "Add the client’s name."]);
    if (!inv.number.trim()) out.push(["number", "Add an invoice number."]);
    if (!inv.date) out.push(["date", "Add an invoice date."]);
    if (!inv.items.some((i) => i.description.trim() && lineTotal(i, inv.currency) > 0))
      out.push(["items", "Add at least one item with a description, quantity and rate."]);
    return out;
  }
  return { CURRENCIES, totals, format, nextNumber, addDays, problems, lineTotal };
});
