# Coalition Technologies – FED Skills Test (Single Page)

This is a **single‑page** implementation of the Tech.Care dashboard that renders data **only for Jessica Taylor**, as requested in the instructions.

## How to run

Just open **index.html** in your browser. No build step required.

> The Basic Auth header is generated at runtime using `btoa('coalition:skills-test')`, rather than hard‑coding the encoded value. This keeps the source clear and avoids shipping a pre‑encoded string in the codebase.

## Libraries

- **Chart.js** (via CDN) for the blood‑pressure line chart.

## Folders / Files

- `index.html` — Markup and layout
- `styles.css` — Styles
- `app.js` — Data fetch, transform and render
- `README.md` — This file

## Notes

- Accessibility: semantic landmarks, skip link, alt text, focusable table region.
- Responsive layout for tablet/phone widths.
- Only the data for **Jessica Taylor** is displayed; other patients are ignored by design.
