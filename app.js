(() => {
  const L = InvoiceLogic, $ = (id) => document.getElementById(id), form = $("form"), KEY = "invoice-generator";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const local = new Date(), today = new Date(local - local.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const blank = () => ({ number: "INV-0001", date: today, terms: "14", currency: "USD", color: "#1f3fbf", logo: "",
    fromName: "", fromDetails: "", toName: "", toDetails: "", items: [{ description: "", qty: "1", rate: "" }],
    discount: "", tax: "", taxName: "Tax", notes: "" });
  const example = { fromName: "Layla Haddad Studio", fromDetails: "Rainbow Street 14, Amman, Jordan\nhello@example.com\nTax no. 000 000 000",
    toName: "Mahal Coffee", toDetails: "Paris Circle, Jabal Al-Weibdeh\nAmman, Jordan", number: "INV-0042", currency: "USD",
    items: [{ description: "Landing page design and build", qty: "1", rate: "850" }, { description: "Social media templates", qty: "9", rate: "35" }, { description: "Photo retouching, per hour", qty: "3.5", rate: "40" }],
    discount: "5", tax: "16", taxName: "Sales tax", notes: "Pay by bank transfer to Example Bank, IBAN JO00 EXAM 0000 0000 0000 0000 0000 00.\nThank you for the work." };

  let inv = blank();
  try { inv = { ...inv, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch {}

  for (const [code, [name]] of Object.entries(L.CURRENCIES)) form.currency.add(new Option(`${code}, ${name}`, code));

  function fillForm() {
    for (const [k, v] of Object.entries(inv)) if (form.elements[k] && k !== "items") form.elements[k].value = v;
    $("items").innerHTML = inv.items.map((it, i) => `<div class="item" data-i="${i}">
      <label>Description <input data-k="description" value="${esc(it.description)}"></label>
      <label>Qty <input data-k="qty" type="number" min="0" step="any" inputmode="decimal" value="${esc(it.qty)}"></label>
      <label>Rate <input data-k="rate" type="number" min="0" step="any" inputmode="decimal" value="${esc(it.rate)}"></label>
      <button type="button" data-remove aria-label="Remove item ${i + 1}" ${inv.items.length === 1 ? "disabled" : ""}>×</button></div>`).join("");
    draw();
  }

  const showDate = (iso) => iso ? new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : "";
  function readable(hex) { // black or white text, whichever contrasts more with the chosen color
    const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? "#000" : "#fff";
  }

  function draw() {
    const t = L.totals(inv), m = (v) => esc(L.format(v, inv.currency)), sheet = $("sheet");
    const who = (label, name, details) => `<div><span class="q">${label}</span><b>${esc(name) || "&nbsp;"}</b><div class="pre">${esc(details)}</div></div>`;
    sheet.style.setProperty("--c", inv.color);
    sheet.style.setProperty("--on", readable(inv.color));
    sheet.innerHTML = `
      <div class="top"><div><h2>Invoice</h2><dl class="meta">
        <dt>Number</dt><dd>${esc(inv.number)}</dd><dt>Date</dt><dd>${showDate(inv.date)}</dd>
        <dt>Due</dt><dd>${inv.terms === "0" ? "On receipt" : showDate(L.addDays(inv.date, inv.terms))}</dd></dl></div>
        ${inv.logo ? `<img class="logo" src="${esc(inv.logo)}" alt="Logo">` : ""}</div>
      <div class="who">${who("From", inv.fromName, inv.fromDetails)}${who("Bill to", inv.toName, inv.toDetails)}</div>
      <table><thead><tr><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead><tbody>
        ${inv.items.map((it, i) => `<tr><td>${esc(it.description) || "&nbsp;"}</td><td>${esc(it.qty)}</td><td>${m(L.lineTotal({ qty: 1, rate: it.rate }, inv.currency))}</td><td>${m(t.lines[i])}</td></tr>`).join("")}
      </tbody></table>
      <dl class="sum"><dt>Subtotal</dt><dd>${m(t.subtotal)}</dd>
        ${t.discountAmount ? `<dt>Discount, ${esc(inv.discount)}%</dt><dd>-${m(t.discountAmount)}</dd>` : ""}
        ${t.taxAmount ? `<dt>${esc(inv.taxName || "Tax")}, ${esc(inv.tax)}%</dt><dd>${m(t.taxAmount)}</dd>` : ""}
        <dt class="t">Total</dt><dd class="t">${m(t.total)}</dd></dl>
      ${inv.notes.trim() ? `<div class="notes">${esc(inv.notes)}</div>` : ""}`;
    $("dropLogo").hidden = !inv.logo;
    try { localStorage.setItem(KEY, JSON.stringify(inv)); } catch {}
  }

  form.addEventListener("input", (e) => {
    const k = e.target.dataset.k;
    if (k) inv.items[e.target.closest(".item").dataset.i][k] = e.target.value;
    else if (e.target.name in inv) inv[e.target.name] = e.target.value;
    $("issues").hidden = true;
    draw();
  });
  form.addEventListener("submit", (e) => e.preventDefault());
  $("items").addEventListener("click", (e) => {
    if (!("remove" in e.target.dataset)) return;
    inv.items.splice(e.target.closest(".item").dataset.i, 1);
    fillForm(); $("add").focus();
  });
  $("add").addEventListener("click", () => {
    inv.items.push({ description: "", qty: "1", rate: "" });
    fillForm(); $("items").lastElementChild.querySelector("input").focus();
  });

  $("logo").addEventListener("change", async (e) => {
    const file = e.target.files[0]; if (!file) return;
    $("logoNote").textContent = "";
    try { // shrink before storing, so autosave stays inside the browser's storage limit
      const img = await createImageBitmap(file), k = Math.min(1, 600 / Math.max(img.width, img.height));
      const c = Object.assign(document.createElement("canvas"), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      inv.logo = c.toDataURL("image/png"); draw();
    } catch { $("logoNote").textContent = "That file could not be read as an image. Use a PNG, JPG or WebP."; }
    e.target.value = "";
  });
  $("dropLogo").addEventListener("click", () => { inv.logo = ""; draw(); });

  $("example").addEventListener("click", () => {
    if ((inv.fromName || inv.toName) && !confirm("Replace what you have typed with the example?")) return;
    inv = { ...blank(), ...structuredClone(example) }; fillForm();
  });
  $("next").addEventListener("click", () => {
    if (!confirm("Start the next invoice? Your own details are kept; the client and items are cleared. Save this one as a PDF first if you need it.")) return;
    inv = { ...inv, number: L.nextNumber(inv.number), date: today, toName: "", toDetails: "", items: blank().items, discount: "" };
    fillForm();
  });
  $("save").addEventListener("click", () => {
    const p = L.problems(inv), box = $("issues");
    if (p.length) {
      box.innerHTML = `<b>Before you save:</b><ul>${p.map(([, t]) => `<li>${t}</li>`).join("")}</ul>`;
      box.hidden = false; box.scrollIntoView({ block: "center" });
      const f = p[0][0]; (f === "items" ? $("items").querySelector("input") : form.elements[f]).focus({ preventScroll: true });
      return;
    }
    const title = document.title;
    document.title = `${inv.number} ${inv.toName}`.replace(/[\\/:*?"<>|]/g, "-"); // becomes the PDF file name
    addEventListener("afterprint", () => (document.title = title), { once: true });
    print();
  });
  fillForm();
})();
