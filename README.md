# Sabid Mahmud · Portfolio

[Visit sabid-mahmud.vercel.app](https://sabid-mahmud.vercel.app)

My portfolio brings together software development, campus IT and data visualization. The homepage features a WebGL sculpture with drag, keyboard and material controls. A static rendering is available when WebGL is unavailable.

## Interactive projects

- **Event check-in** reads sample QR tickets and checks registration, payment and duplicate entry.
- **Polar Winds** demonstrates a collaborative game mechanic in a solo scene. Switch players to uncover hidden mines, break trails and recover penalty points.
- **Capital project dashboard** filters fictional project budgets by department and phase.
- **Résumé analyzer** compares skill keywords locally. The original Python service also uses semantic similarity.

## Source map

| Feature | Files |
| --- | --- |
| Layout, navigation and project stories | [index.html](dist/index.html), [style.css](dist/style.css), [app.js](dist/app.js) |
| WebGL geometry, lighting and input | [sculpture.js](dist/sculpture.js) |
| Mine visibility, movement and chain reactions | [mines.js](dist/mines.js), [mines.css](dist/mines.css) |
| Check-in, budgets and skill matching | [demos.js](dist/demos.js), [demos.css](dist/demos.css), [tickets.js](dist/tickets.js) |

## Run locally

Open [dist/index.html](dist/index.html) in a browser. The site has no build step. With Chrome and PowerShell on Windows, run `./tests/run.ps1` to exercise the demos at two viewport sizes.

## Deployment

Vercel serves the checked-in files in `dist/` from the main branch. The site bundles [Manrope](dist/manrope-license.txt) and [jsQR](dist/vendor/jsQR-LICENSE.txt) with their licenses.
