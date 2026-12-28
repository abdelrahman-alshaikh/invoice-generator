const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("../logic.js");
const inv = (o) => ({ items: [], currency: "USD", discount: 0, tax: 0, ...o });

test("adds lines without float drift", () => {
  const t = L.totals(inv({ items: [{ qty: 3, rate: 0.1 }, { qty: 1, rate: 0.2 }] }));
  assert.equal(t.total, 50);
});
test("rounds half a cent up", () => assert.equal(L.lineTotal({ qty: 1, rate: 1.005 }, "USD"), 101));
test("tax applies after the discount", () => {
  const t = L.totals(inv({ items: [{ qty: 2, rate: 100 }], discount: 10, tax: 16 }));
  assert.deepEqual([t.subtotal, t.discountAmount, t.taxAmount, t.total], [20000, 2000, 2880, 20880]);
});
test("respects each currency's decimals", () => {
  assert.equal(L.totals(inv({ currency: "JOD", items: [{ qty: 1, rate: 12.345 }] })).total, 12345);
  assert.equal(L.format(12345, "JOD").replace(/\s/g, " "), "JOD 12.345");
  assert.equal(L.format(1500, "JPY"), "¥1,500");
  assert.equal(L.format(123456, "USD"), "$1,234.56");
});
test("ignores blank, negative and out-of-range input", () => {
  assert.equal(L.totals(inv({ items: [{ qty: "", rate: "abc" }, { qty: -1, rate: 5 }] })).total, 0);
  assert.equal(L.totals(inv({ items: [{ qty: 1, rate: 10 }], discount: 250 })).total, 0);
});
test("next invoice number keeps its padding", () => {
  assert.equal(L.nextNumber("INV-0099"), "INV-0100");
  assert.equal(L.nextNumber("2026/09"), "2026/10");
  assert.equal(L.nextNumber("draft"), "draft-2");
});
test("due date crosses month ends", () => {
  assert.equal(L.addDays("2026-12-20", 14), "2027-01-03");
  assert.equal(L.addDays("", 14), "");
});
test("lists what is missing", () => {
  const blank = { fromName: "", toName: "", number: "", date: "", currency: "USD", items: [] };
  assert.equal(L.problems(blank).length, 5);
});
