// Task 1: Simple REST API with Node.js + Express
// Storage: in-memory array (data resets when the server restarts)

const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware: parse JSON request bodies
app.use(express.json());

// ---------------------------------------------------------------------------
// ADDED FOR THE FRONT END (the only change to this file; API routes below are untouched)
// 1) CORS: lets the front end call this API when it is opened from another origin
//    (e.g. VS Code Live Server on :5500 or a separately hosted site).
//    Restrict it in production with:  CORS_ORIGIN=https://your-site.com
// 2) Static hosting: serves ../frontend at http://localhost:3000 so one command runs everything.
// ---------------------------------------------------------------------------
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", process.env.CORS_ORIGIN || "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end(); // preflight request
  next();
});
app.use(express.static(path.join(__dirname, "..", "frontend")));

// In-memory "database"
let notes = [
  { id: 1, title: "Welcome to CodeOrbit", content: "This note lives in an in-memory array." },
];
let nextId = 2;

// Helper: validate title/content and return an error message (or null)
function validate({ title, content } = {}) {
  if (typeof title !== "string" || title.trim().length < 1) return "title is required";
  if (typeof content !== "string" || content.trim().length < 1) return "content is required";
  return null;
}

// CREATE - POST /notes
app.post("/notes", (req, res) => {
  const error = validate(req.body);
  if (error) return res.status(400).json({ message: error });

  const note = { id: nextId++, title: req.body.title.trim(), content: req.body.content.trim() };
  notes.push(note);
  res.status(201).json(note);
});

// READ ALL - GET /notes
app.get("/notes", (req, res) => {
  res.json(notes);
});

// READ ONE - GET /notes/:id
app.get("/notes/:id", (req, res) => {
  const note = notes.find((n) => n.id === Number(req.params.id));
  if (!note) return res.status(404).json({ message: "Note not found" });
  res.json(note);
});

// UPDATE - PUT /notes/:id
app.put("/notes/:id", (req, res) => {
  const note = notes.find((n) => n.id === Number(req.params.id));
  if (!note) return res.status(404).json({ message: "Note not found" });

  const error = validate(req.body);
  if (error) return res.status(400).json({ message: error });

  note.title = req.body.title.trim();
  note.content = req.body.content.trim();
  res.json(note);
});

// DELETE - DELETE /notes/:id
app.delete("/notes/:id", (req, res) => {
  const index = notes.findIndex((n) => n.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ message: "Note not found" });
  const [removed] = notes.splice(index, 1);
  res.json({ message: "Note deleted", note: removed });
});

// Handles invalid JSON bodies and unexpected errors
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON body" });
  }
  res.status(500).json({ message: "Internal server error" });
});

const server = app.listen(PORT, () =>
  console.log(`Notes API running -> open http://localhost:${PORT}`)
);
server.on("error", (e) => {
  if (e.code === "EADDRINUSE") console.error(`Port ${PORT} is already in use. Close the other server or run: set PORT=3001 && npm start`);
  else console.error(e);
  process.exit(1);
});
