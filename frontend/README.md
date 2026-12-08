# Frontend - Notes Manager

HTML5 · CSS3 · Bootstrap 5.3 (CDN) · vanilla JavaScript · Fetch API. No build step, no framework.

| File | Purpose |
|---|---|
| `index.html` | Layout: navbar, dashboard, create/edit modal, delete confirmation, toasts, inline SVG icons |
| `css/style.css` | Theme (white + lavender/blue), cards, hover and entrance animations, skeletons |
| `js/config.js` | `API_BASE` (empty = automatic) and request timeout |
| `js/app.js` | API layer (`GET/POST/PUT/DELETE`), rendering, search, validation, error handling |

## How it connects to the backend
`js/app.js` calls the real endpoints: `GET /notes`, `GET /notes/:id`, `POST /notes`, `PUT /notes/:id`,
`DELETE /notes/:id`. There is no dummy data. With `API_BASE: ""` it tries the same origin first
(backend serves this folder at http://localhost:3000), then `http://localhost:3000`.

## Run
Start the backend (`cd ../backend && npm install && npm start`) and open http://localhost:3000.
Opening `index.html` directly or with Live Server also works while the backend is running.

See the root `README.md` for the API reference and deployment steps.
