# 2027 Year Blueprint

A free, browser-based planner for setting a word of the year, organizing goals across six life pillars, and tracking progress by quarter. Built by rdanusha.

**[Open the live app](https://rdanusha.github.io/new-year-blueprint/)**

![2027 Year Blueprint with fictional example goals](social-preview.png)

## Features

- Choose an optional Word of the Year and set goals across Career, Finance, Travel, Health, Learning, and Personal.
- Assign quarters and priorities, check off goals, and follow progress in the pillar rings and timeline.
- Copy a text summary or save a JSON backup. Import validates the file before asking to replace an existing plan.

## Run locally

Serve the project with `python3 -m http.server 4178 --bind 127.0.0.1`, then open http://127.0.0.1:4178/. No build or installation is required to use the app. Using the same address and browser profile preserves your plan between visits.

## Development and verification

Node.js 22+ is required for tests. Playwright is only a development dependency.

```sh
npm ci
npm run check
npm test
npx playwright install chromium
npm run test:e2e
```

The tests cover validated imports, goal creation and completion, timeline rendering, reload persistence, clipboard copy, JSON round trips, and mobile widths. The GitHub Pages workflow runs the tests before deployment and publishes only `index.html`, `styles.css`, `app.js`, `social-preview.png`, and `LICENSE`.

## Privacy and backups

There is no app backend, account, analytics, or automatic sync. Your plan stays in your browser storage. The hosting provider may keep ordinary web request logs. Use **Save Blueprint (JSON)** to make a backup before clearing site data, switching browsers, or moving between local and hosted versions. Your JSON export can contain private goals; share it only if you intend to share those details.

## License

MIT. See [LICENSE](LICENSE).
