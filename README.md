# CodeOrbit Notes Manager

A Bootstrap 5 dashboard for the **existing Notes REST API** (Node.js + Express) built for the
CodeOrbit Tech Backend Development Internship (Task 1).

```
CodeOrbit_Notes_Manager/
├── backend/                  <- your existing Express API (routes unchanged)
│   ├── server.js
│   ├── package.json
│   └── README.md
├── frontend/                 <- NEW: HTML5 + CSS3 + Bootstrap 5 + vanilla JavaScript
│   ├── index.html
│   ├── css/style.css
│   ├── js/config.js          (API address / timeout)
│   ├── js/app.js             (all UI logic + Fetch API calls)
│   └── README.md
├── screenshots/              <- screenshots from the automated test run
├── TEST_REPORT.md
├── run.bat / run.sh          <- one-click start
├── package.json
└── README.md
```

## 1. What was found in the backend (read from `backend/server.js`)

| Item | Value |
|---|---|
| Port | `process.env.PORT` or **3000** |
| Storage | in-memory array (data is lost when the server restarts); a "Welcome" note with id 1 is pre-loaded |
| Note shape | `{ "id": number, "title": string, "content": string }` (no timestamps) |
| Validation | `title` and `content` must be non-empty strings (whitespace is trimmed) |
| Errors | always JSON: `{ "message": "..." }` |

### API endpoints

| Method | URL | Request body | Success response | Error responses |
|---|---|---|---|---|
| GET | `/notes` | - | `200` + array of notes (not wrapped in an object) | - |
| GET | `/notes/:id` | - | `200` + note | `404 {"message":"Note not found"}` (also for a non-numeric id) |
| POST | `/notes` | `{"title":"..","content":".."}` | `201` + created note (with new `id`) | `400 {"message":"title is required"}` / `"content is required"` / `"Invalid JSON body"` |
| PUT | `/notes/:id` | `{"title":"..","content":".."}` (**both fields required**) | `200` + updated note | `404` unknown id, `400` invalid body |
| DELETE | `/notes/:id` | - | `200 {"message":"Note deleted","note":{...}}` | `404 {"message":"Note not found"}` |

Any unexpected error returns `500 {"message":"Internal server error"}`.

**Things worth knowing (so nothing is assumed):**
- Update is `PUT` (full replacement), not `PATCH`. The front end always sends both `title` and `content`.
- There is **no search endpoint** and **no created/updated date**, so search runs in the browser on the notes returned by `GET /notes`, and "Newest first" sorts by the highest `id`.
- Maximum lengths are not enforced by the API. The front end limits titles to 100 and content to 2000 characters (UI only).

### The only change made to the backend
Your routes, validation, storage and error handling are untouched. A small block marked
`ADDED FOR THE FRONT END` was added to `backend/server.js`, replacing the old static-files line:

1. **CORS headers + OPTIONS handling**, so the front end works when opened from another origin
   (VS Code Live Server on port 5500, a separately hosted site, or `index.html` opened directly).
2. **`express.static("../frontend")`**, so `npm start` serves the website at http://localhost:3000.

The earlier demo page in `backend/public` was replaced by this front end, so that folder is not included.

## 2. Features

Dashboard of all notes · add · edit · delete with confirmation · search by title or content (with
highlighting) · sort · success/error toasts · skeleton loading · empty states · form validation
(required, whitespace-only, length, live counters) · graceful handling of server-down, timeouts,
HTTP 400/404/500 and notes changed or deleted elsewhere · responsive (mobile, tablet, desktop) ·
keyboard shortcuts (`/` search, `Esc` clear, `Ctrl+Enter` save).

## 3. Run locally

Requires **Node.js 18+** (https://nodejs.org, LTS).

**Easiest**
- Windows: double-click `run.bat` (installs packages on first run, opens the browser)
- Mac/Linux: `./run.sh`

**Manual**
```bash
cd backend
npm install
npm start
```
Open **http://localhost:3000**. That is the whole app: the backend serves the front end.

**Using VS Code Live Server** (optional): start the backend as above, then right-click
`frontend/index.html` → *Open with Live Server*. The page finds the API at `http://localhost:3000`
automatically. To use another port: `set PORT=4000` (Windows) / `PORT=4000` (Mac/Linux) before `npm start`,
and set `API_BASE` in `frontend/js/config.js`.

## 4. Deployment

> The API stores notes in memory. They are lost whenever the server restarts or redeploys
> (and on free hosting plans that sleep). Use a database before using this for real data.

**Option A - one service (simplest): Render / Railway**
1. Push this whole folder to a GitHub repository.
2. Create a *Web Service* from the repo (root directory = repo root).
3. Build command: `npm --prefix backend install`  ·  Start command: `npm --prefix backend start`
4. The host provides `PORT` automatically (the server already reads it). Open the public URL.
   The front end uses the same origin automatically, so no configuration is needed.

**Option B - split hosting: API on Render, website on Netlify / Vercel / GitHub Pages**
1. Deploy the backend as in Option A (or with root directory `backend` and no front end).
2. Set the environment variable `CORS_ORIGIN=https://your-site.netlify.app` on the API service.
3. In `frontend/js/config.js` set `API_BASE: "https://your-api.onrender.com"` and redeploy the `frontend` folder
   as a static site (no build step, publish directory `frontend`).

## 5. Testing

An automated browser test ran every feature against the real backend code: 55 checks, all passing
(create, read all, read one, update, delete, empty/whitespace/oversized input, invalid ids, malformed JSON,
500/400/network errors, server down and recovery, empty state, XSS safety, search, sort, CORS from another
origin and from `file://`, no horizontal scroll on mobile). See `TEST_REPORT.md` and `screenshots/`.

## 6. Troubleshooting
| Problem | Fix |
|---|---|
| `npm` is not recognized | Install Node.js LTS, then restart VS Code/terminal |
| Page says "Can't reach the Notes API" | The backend is not running: `cd backend && npm start`, then press *Try again* |
| `Port 3000 is already in use` | Close the other server, or run with another port (see above) |
| `Cannot find module 'express'` | Run `npm install` inside `backend` |
| Page unstyled / no icons | Bootstrap loads from the jsDelivr CDN, so an internet connection is needed |
