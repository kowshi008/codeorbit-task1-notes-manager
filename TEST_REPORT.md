# Test Report

Automated end-to-end test: headless Chromium (Playwright) driving the real front end against the real `backend/server.js` routes.

**Result: 55 / 55 checks passed**

| # | Check | Result |
|---|---|---|
| 1 | GET /notes: dashboard shows the seeded note from the real API | PASS |
| 2 | Status pill shows API online | PASS |
| 3 | Footer shows the connected API address | PASS |
| 4 | POST /notes: success toast shown | PASS |
| 5 | POST /notes: note really stored in backend | PASS |
| 6 | Dashboard now shows 2 cards | PASS |
| 7 | Refresh button reloads from API (6 notes) | PASS |
| 8 | Empty submit: title flagged invalid with message | PASS |
| 9 | Empty submit: content flagged invalid with message | PASS |
| 10 | Whitespace-only input rejected | PASS |
| 11 | Title over 100 chars rejected in the browser | PASS |
| 12 | Invalid submits never sent a POST to the API | PASS |
| 13 | Search by title: 1 match, highlighted | PASS |
| 14 | Search by content works | PASS |
| 15 | No-results state shown | PASS |
| 16 | Clear search restores all notes | PASS |
| 17 | Sort A-Z orders titles | PASS |
| 18 | Edit: fetched the note with GET /notes/:id | PASS |
| 19 | Edit: form pre-filled | PASS |
| 20 | PUT /notes/:id: change stored in backend | PASS |
| 21 | PUT /notes/:id: UI shows updated title | PASS |
| 22 | PUT used (not POST) for update | PASS |
| 23 | Delete: confirmation dialog names the note | PASS |
| 24 | Delete: Cancel leaves the note in backend | PASS |
| 25 | DELETE /notes/:id: removed from backend | PASS |
| 26 | Delete: card disappears and success toast shows | PASS |
| 27 | GET /notes/abc -> 404 {message} | PASS |
| 28 | GET /notes/99999 -> 404 {message} | PASS |
| 29 | PUT /notes/99999 -> 404 | PASS |
| 30 | DELETE /notes/99999 -> 404 | PASS |
| 31 | POST {} -> 400 | PASS |
| 32 | POST non-string fields -> 400 | PASS |
| 33 | PUT invalid body on existing id -> 400 | PASS |
| 34 | POST malformed JSON -> 400 Invalid JSON body | PASS |
| 35 | Edit of a note deleted elsewhere: friendly error + list refreshed | PASS |
| 36 | Delete of an already-deleted note: handled gracefully | PASS |
| 37 | Opening edit for a vanished note (invalid id) shows error, no modal | PASS |
| 38 | HTTP 500 from API: inline server-error message, text kept | PASS |
| 39 | HTTP 400 from API: server message displayed | PASS |
| 40 | Network failure while saving: clear message + status Offline | PASS |
| 41 | Backend stopped + Refresh: error toast, existing notes kept visible | PASS |
| 42 | Backend stopped + page load: connection error screen with Retry | PASS |
| 43 | Typing in search while offline does not break the error screen | PASS |
| 44 | Backend restarted + Retry: dashboard recovers | PASS |
| 45 | Empty state shown when API returns no notes | PASS |
| 46 | Empty state CTA opens the create form | PASS |
| 47 | Ctrl+Enter saves, first note appears | PASS |
| 48 | HTML in notes is shown as text (no XSS) | PASS |
| 49 | Frontend on :5500 (Live Server style) loads notes from :3000 via CORS | PASS |
| 50 | Cross-origin PUT (CORS preflight) works | PASS |
| 51 | Cross-origin DELETE (CORS preflight) works | PASS |
| 52 | Opening index.html directly (file://) still connects to the API | PASS |
| 53 | No horizontal scroll at 390px | PASS |
| 54 | No horizontal scroll at 820px | PASS |
| 55 | No JavaScript/console errors during the whole run | PASS |

## Test environment notes (please read)
- The test sandbox had no internet, so `express` could not be installed from npm. The backend's own `server.js` was run on a small stand-in implementation of Express's routing, JSON parsing, static serving and error-handler behaviour. The API logic, validation, status codes and CORS headers all come from your `server.js`; real Express behaves the same for these features, but please run `npm install && npm start` once yourself to confirm on your machine.
- Bootstrap was loaded from a local copy of 5.3.2 instead of the jsDelivr CDN (5.3.3), and Google Fonts were unavailable. Default Bootstrap colours may therefore differ very slightly from what you see online; the custom theme in `style.css` is unaffected.
- Issues found and fixed during testing: keyboard focus was lost after a failed save (Esc did not close the dialog), and stale cards stayed in the hidden grid when showing the empty/no-results states.

Screenshots from this run are in the `screenshots/` folder.
