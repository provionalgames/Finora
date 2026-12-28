# Finora

A personal budget and pay planner for Belgian white-collar employees (PC 200), in Dutch.
It calculates net pay (withholding tax, social security, special contribution, holiday pay, eco vouchers, yearly premium, year-end bonus),
tracks transactions per month and per category, and plans savings goals.

It is a static website: plain HTML, CSS and JavaScript, no build step and no server.

## Run it

- **Locally:** open `index.html` in a browser, or serve the folder: `python3 -m http.server` and visit <http://localhost:8000>.
- **GitHub Pages:** push the repo, then *Settings → Pages → Deploy from a branch → `main` / root*.

The monthly chart loads Chart.js from a CDN, so that one chart needs an internet connection. Everything else works offline.

## Your data

Everything is saved automatically in your browser (`localStorage`, key `finora_data`) after every change.
Nothing is sent to a server. This has a few consequences:

- Data is **per browser and per device**. To move it, use *Instellingen → Back-up → Back-up opslaan* on one device
  and *Back-up laden* on the other. Loading a backup replaces the data in that browser.
- Clearing site data, using a private window, or switching to another address (for example a different GitHub Pages URL) starts with empty data.
  Make a backup now and then.
- Changes made in another tab of the same browser are picked up automatically.
- If the stored data is unreadable, a copy is kept under `finora_data_beschadigd` and the app starts empty instead of overwriting it.

Backups are `Finora_YYMMDD_HHMMSS.json` files. `.gitignore` excludes `*.json` so they are never committed by accident.
**Do not publish them:** they contain your salary and expenses.

## Structure

```
index.html        page markup
css/styles.css    all styles and @font-face rules
js/app.js         all logic: payroll calculation, rendering, file load/save
fonts/            Inter and Michroma (SIL Open Font License 1.1)
icons/favicon.svg
```

## Updating the yearly rates

The official withholding-tax brackets, special-contribution scales and child tables are in `js/app.js`:
`YEAR_LIMITS` (per year), `DEFAULT_BBSZ`, `EXTRA_RATES` and `PC200_INDEX`.
To add a new year, add an entry to `YEAR_LIMITS`; until then the app copies the previous year and marks it as "nog controleren".
Rates can also be edited in the app under *Instellingen → Tarieven per jaar → Bewerken*.
The months in which eco vouchers and the yearly premium are paid are set under *Instellingen → Loon & profiel*.

The payroll figures are estimates, not a payslip.

## File format

Backups use a compact format (`"format": 2`): no default values, months stored as the difference with the previous month,
and rates stored only where they differ from the official values. Transactions and goals keep a fixed `id`, and a paid
transaction stores its full payment date (`paidOn`) when it differs from the due date. Older backups still load.
The first time older data is opened, a copy is kept in the browser under `finora_data_vorige`.

## Fonts

Inter and Michroma are licensed under the [SIL Open Font License 1.1](https://openfontlicense.org). The fonts are redistributed unmodified.
