// Front end configuration.
//
// API_BASE = ""  (default)  -> automatic:
//     1. same origin as this page (works when the backend serves the frontend: http://localhost:3000)
//     2. otherwise http://localhost:3000 (works with VS Code Live Server or when opening index.html directly)
//
// For a separately hosted frontend (Netlify, Vercel, GitHub Pages...), set the URL of your deployed API:
//     API_BASE: "https://your-notes-api.onrender.com"
window.APP_CONFIG = {
  API_BASE: "",
  TIMEOUT_MS: 8000,
};
