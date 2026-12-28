# Invoice generator

![The form beside a live invoice preview](preview.png)

Fill in a form, watch the invoice build itself, and save it as a PDF. It runs entirely in the browser: no account, no server, and nothing leaves the device.

## What it does

- Nine currencies, each with its own number of decimals (JOD uses three, JPY none).
- Discount, tax, due dates, logo and accent color. Header text switches between black and white to stay readable.
- Saves as you type. "Next invoice" keeps your details and raises the number.
- Lists what is missing before you save.
- PDFs contain real, selectable text.

## Run it

Open `index.html`. "Save as PDF" opens the print dialog; choose "Save as PDF" as the destination.

Tests need Node 20 or newer:

```
node --test
```

## Worth knowing

Money is calculated in whole minor units (cents, fils), so totals don't drift. The discount comes off first and tax applies to the rest. Tax rules differ by country, so check what your invoices must include.

Set in [Schibsted Grotesk](https://fonts.google.com/specimen/Schibsted+Grotesk) (OFL).
