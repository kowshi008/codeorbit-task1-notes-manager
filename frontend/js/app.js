/* Notes Manager front end - vanilla JavaScript + Bootstrap 5
 *
 * Talks to the existing Express API (backend/server.js):
 *   GET    /notes        -> [ {id, title, content}, ... ]
 *   GET    /notes/:id    -> {id, title, content}              | 404 {message}
 *   POST   /notes        -> 201 {id, title, content}          | 400 {message}
 *   PUT    /notes/:id    -> 200 {id, title, content}          | 400/404 {message}
 *   DELETE /notes/:id    -> 200 {message, note}               | 404 {message}
 *
 * The API has no search endpoint and no timestamps, so search is done in the browser on the
 * notes returned by GET /notes, and "newest" means the highest id.
 */
(() => {
  "use strict";

  const cfg = window.APP_CONFIG || {};
  const LIMITS = { title: 100, content: 2000 }; // front-end limits (the API itself has none)

  const $ = (id) => document.getElementById(id);
  const el = {
    grid: $("viewNotes"), loading: $("viewLoading"), error: $("viewError"), empty: $("viewEmpty"), noResults: $("viewNoResults"),
    errorText: $("errorText"), noResultsText: $("noResultsText"), countText: $("countText"), footer: $("footer"),
    search: $("search"), clearSearch: $("clearSearch"), sort: $("sort"), status: $("status"), statusText: $("statusText"),
    form: $("noteForm"), title: $("noteTitle"), content: $("noteContent"), titleFeedback: $("titleFeedback"), contentFeedback: $("contentFeedback"),
    titleCount: $("titleCount"), contentCount: $("contentCount"), formAlert: $("formAlert"), btnSave: $("btnSave"), saveSpinner: $("saveSpinner"), saveLabel: $("saveLabel"),
    modalTitle: $("noteModalTitle"), deleteName: $("deleteName"), btnConfirmDelete: $("btnConfirmDelete"), deleteSpinner: $("deleteSpinner"), toasts: $("toasts"),
  };
  const noteModal = new bootstrap.Modal($("noteModal"));
  const deleteModal = new bootstrap.Modal($("deleteModal"));

  const state = { notes: [], query: "", sort: "newest", base: null, editingId: null, deletingId: null, saving: false, flashId: null, ready: false };

  /* ---------------------------------------------------------------- API layer */
  class ApiError extends Error {
    constructor(message, { status = 0, network = false } = {}) { super(message); this.status = status; this.network = network; }
  }

  async function request(method, path, body, base = state.base) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), cfg.TIMEOUT_MS || 8000);
    let res;
    try {
      res = await fetch(base + path, {
        method,
        headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: ctrl.signal,
      });
    } catch (e) {
      throw new ApiError(e.name === "AbortError" ? "The server took too long to respond." : "Cannot reach the server.", { network: true });
    } finally { clearTimeout(timer); }

    let data = null;
    try { const text = await res.text(); data = text ? JSON.parse(text) : null; } catch { data = null; }
    if (!res.ok) throw new ApiError((data && data.message) || `Request failed (${res.status})`, { status: res.status });
    if (data === null) throw new ApiError("The server sent an unexpected response.", { status: res.status });
    return data;
  }

  const api = {
    list: async () => { const d = await request("GET", "/notes"); if (!Array.isArray(d)) throw new ApiError("Unexpected response from /notes."); return d; },
    get: (id) => request("GET", `/notes/${encodeURIComponent(id)}`),
    create: (note) => request("POST", "/notes", note),
    update: (id, note) => request("PUT", `/notes/${encodeURIComponent(id)}`, note),
    remove: (id) => request("DELETE", `/notes/${encodeURIComponent(id)}`),
  };

  // Finds where the API lives: configured URL, else same origin, else http://localhost:3000
  async function connect() {
    const configured = (cfg.API_BASE || "").replace(/\/+$/, "");
    const candidates = configured ? [configured] : location.protocol === "file:" ? ["http://localhost:3000"] : ["", "http://localhost:3000"];
    let lastError = new ApiError("Cannot reach the server.", { network: true });
    for (const base of [...new Set(candidates)]) {
      try { const notes = await request("GET", "/notes", undefined, base); if (Array.isArray(notes)) { state.base = base; return notes; } }
      catch (e) { lastError = e; }
    }
    throw lastError;
  }

  /* ---------------------------------------------------------------- UI helpers */
  const svg = (name, cls = "icon") => `<svg class="${cls}"><use href="#i-${name}"/></svg>`;

  function setStatus(kind, text) {
    el.status.className = `status-pill is-${kind}`;
    el.statusText.textContent = text;
  }

  function toast(message, type = "ok") {
    const wrap = document.createElement("div");
    wrap.className = `toast app-toast is-${type}`;
    wrap.setAttribute("role", type === "err" ? "alert" : "status");
    wrap.innerHTML = `<div class="toast-body">${svg(type === "ok" ? "check" : "alert")}<span></span></div>`;
    wrap.querySelector("span").textContent = message;
    el.toasts.appendChild(wrap);
    const t = new bootstrap.Toast(wrap, { delay: type === "err" ? 5000 : 3000 });
    wrap.addEventListener("hidden.bs.toast", () => wrap.remove());
    t.show();
  }

  function showView(name) {
    const views = { loading: el.loading, error: el.error, empty: el.empty, noResults: el.noResults, notes: el.grid };
    Object.entries(views).forEach(([key, node]) => node.classList.toggle("d-none", key !== name));
    el.loading.setAttribute("aria-busy", String(name === "loading"));
  }

  function renderSkeleton() {
    el.loading.innerHTML = Array.from({ length: 6 }, () => `
      <div class="col-12 col-md-6 col-xl-4"><div class="skeleton-card">
        <div class="sk mb-3" style="height:14px;width:55%"></div>
        <div class="sk mb-2" style="height:10px;width:100%"></div>
        <div class="sk mb-2" style="height:10px;width:92%"></div>
        <div class="sk mb-4" style="height:10px;width:70%"></div>
        <div class="sk" style="height:26px;width:40%"></div>
      </div></div>`).join("");
  }

  // Safe highlighting: builds DOM nodes, never injects user text as HTML
  function highlight(text, query) {
    const frag = document.createDocumentFragment();
    if (!query) { frag.append(text); return frag; }
    const lower = text.toLowerCase(), q = query.toLowerCase();
    let pos = 0, hit;
    while ((hit = lower.indexOf(q, pos)) !== -1) {
      if (hit > pos) frag.append(text.slice(pos, hit));
      const m = document.createElement("mark"); m.textContent = text.slice(hit, hit + q.length); frag.append(m);
      pos = hit + q.length;
    }
    if (pos < text.length) frag.append(text.slice(pos));
    return frag;
  }

  function visibleNotes() {
    const q = state.query.trim().toLowerCase();
    const list = q ? state.notes.filter((n) => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)) : [...state.notes];
    if (state.sort === "newest") list.sort((a, b) => b.id - a.id);
    else if (state.sort === "oldest") list.sort((a, b) => a.id - b.id);
    else list.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: "base" }));
    return list;
  }

  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

  function render() {
    const total = state.notes.length;
    const list = visibleNotes();
    const q = state.query.trim();
    el.clearSearch.classList.toggle("d-none", !state.query);
    el.footer.textContent = `Connected to ${state.base || location.origin} \u00b7 CodeOrbit Tech Backend Internship`;

    if (total === 0) { el.grid.replaceChildren(); el.countText.textContent = "No notes yet"; return showView("empty"); }
    el.countText.textContent = q ? `${list.length} of ${plural(total, "note")} match "${q}"` : plural(total, "note");
    if (list.length === 0) { el.grid.replaceChildren(); el.noResultsText.textContent = `Nothing matches "${q}". Try a different keyword.`; return showView("noResults"); }

    el.grid.innerHTML = "";
    list.forEach((note, i) => {
      const col = document.createElement("div");
      col.className = "col-12 col-md-6 col-xl-4 note-col";
      col.style.setProperty("--i", Math.min(i, 12));
      const words = note.content.trim().split(/\s+/).filter(Boolean).length;
      col.innerHTML = `
        <article class="note-card${state.flashId === note.id ? " is-new" : ""}" data-accent="${note.id % 4}">
          <div class="note-body"><h2 class="note-title"></h2><p class="note-text"></p></div>
          <div class="note-foot">
            <div class="note-meta"><span class="chip">#${note.id}</span><span class="chip is-blue">${plural(words, "word")}</span></div>
            <div class="note-actions">
              <button class="btn btn-icon" data-action="edit" data-id="${note.id}" aria-label="Edit note ${note.id}" title="Edit">${svg("edit")}</button>
              <button class="btn btn-icon is-danger" data-action="delete" data-id="${note.id}" aria-label="Delete note ${note.id}" title="Delete">${svg("trash")}</button>
            </div>
          </div>
        </article>`;
      col.querySelector(".note-title").replaceChildren(highlight(note.title, q));
      col.querySelector(".note-text").replaceChildren(highlight(note.content, q));
      el.grid.appendChild(col);
    });
    state.flashId = null;
    showView("notes");
  }

  /* ---------------------------------------------------------------- data loading */
  async function load({ silent = false } = {}) {
    if (!silent) { renderSkeleton(); showView("loading"); setStatus("connecting", "Connecting"); }
    try {
      state.notes = state.base === null ? await connect() : await api.list();
      setStatus("online", "API online");
      state.ready = true;
      render();
    } catch (e) {
      setStatus("offline", "Offline");
      if (!(silent && state.notes.length)) state.ready = false;
      if (silent && state.notes.length) { toast(e.message, "err"); return; }
      el.errorText.textContent = e.network ? "The server did not respond. Check that the backend is running." : e.message;
      showView("error");
      el.countText.textContent = "Notes unavailable";
    }
  }

  /* ---------------------------------------------------------------- create / edit form */
  function setBusy(busy) {
    state.saving = busy;
    el.btnSave.disabled = busy; el.title.disabled = busy; el.content.disabled = busy;
    el.saveSpinner.classList.toggle("d-none", !busy);
  }

  function updateCounters() {
    el.titleCount.textContent = `${el.title.value.length} / ${LIMITS.title}`;
    el.contentCount.textContent = `${el.content.value.length} / ${LIMITS.content}`;
    el.titleCount.classList.toggle("is-over", el.title.value.length > LIMITS.title);
    el.contentCount.classList.toggle("is-over", el.content.value.length > LIMITS.content);
  }

  // Bootstrap treats "   " as valid, so required/length rules are checked manually
  function validateForm() {
    const t = el.title.value.trim(), c = el.content.value.trim();
    let titleMsg = "", contentMsg = "";
    if (!t) titleMsg = "Title is required.";
    else if (t.length > LIMITS.title) titleMsg = `Title must be ${LIMITS.title} characters or fewer.`;
    if (!c) contentMsg = "Content is required.";
    else if (c.length > LIMITS.content) contentMsg = `Content must be ${LIMITS.content} characters or fewer.`;
    el.title.setCustomValidity(titleMsg); el.content.setCustomValidity(contentMsg);
    el.titleFeedback.textContent = titleMsg; el.contentFeedback.textContent = contentMsg;
    return !titleMsg && !contentMsg;
  }

  function showFormAlert(message) { el.formAlert.textContent = message; el.formAlert.classList.remove("d-none"); }

  function openForm(note = null) {
    state.editingId = note ? note.id : null;
    el.form.classList.remove("was-validated");
    el.formAlert.classList.add("d-none");
    el.title.setCustomValidity(""); el.content.setCustomValidity("");
    el.title.value = note ? note.title : ""; el.content.value = note ? note.content : "";
    el.modalTitle.textContent = note ? `Edit note #${note.id}` : "New note";
    el.saveLabel.textContent = note ? "Save changes" : "Create note";
    setBusy(false); updateCounters();
    noteModal.show();
  }

  async function openEdit(id) {
    // Fetch the latest copy from the API (GET /notes/:id) so edits start from the real stored note
    try {
      const note = await api.get(id);
      openForm(note);
    } catch (e) {
      if (e.status === 404) { toast("That note no longer exists. The list has been refreshed.", "err"); load({ silent: true }); }
      else toast(e.network ? "Cannot reach the server." : e.message, "err");
      if (e.network) setStatus("offline", "Offline");
    }
  }

  async function submitForm(ev) {
    ev.preventDefault();
    if (state.saving) return;
    el.form.classList.add("was-validated");
    if (!validateForm()) { (el.title.validity.valid ? el.content : el.title).focus(); return; }

    const payload = { title: el.title.value.trim(), content: el.content.value.trim() };
    const editing = state.editingId !== null;
    el.formAlert.classList.add("d-none");
    setBusy(true);
    try {
      const saved = editing ? await api.update(state.editingId, payload) : await api.create(payload);
      noteModal.hide();
      toast(editing ? "Note updated" : "Note created", "ok");
      state.flashId = saved.id;
      setStatus("online", "API online");
      await load({ silent: true });
    } catch (e) {
      if (e.status === 404 && editing) {
        noteModal.hide(); toast("This note was deleted elsewhere. The list has been refreshed.", "err"); load({ silent: true });
      } else if (e.network) {
        setStatus("offline", "Offline"); showFormAlert("Cannot reach the server. Your text is safe - check the backend and try again.");
      } else if (e.status === 400) {
        showFormAlert(e.message);
      } else {
        showFormAlert(`Server error: ${e.message}. Please try again.`);
      }
    } finally {
      setBusy(false);
      if ($("noteModal").classList.contains("show")) el.btnSave.focus();
    }
  }

  /* ---------------------------------------------------------------- delete */
  function askDelete(id) {
    const note = state.notes.find((n) => n.id === id);
    if (!note) return;
    state.deletingId = id;
    el.deleteName.textContent = note.title;
    deleteModal.show();
  }

  async function confirmDelete() {
    const id = state.deletingId;
    if (id === null) return;
    el.btnConfirmDelete.disabled = true; el.deleteSpinner.classList.remove("d-none");
    try {
      await api.remove(id);
      deleteModal.hide(); toast("Note deleted", "ok");
      await load({ silent: true });
    } catch (e) {
      deleteModal.hide();
      if (e.status === 404) { toast("That note was already deleted. The list has been refreshed.", "err"); load({ silent: true }); }
      else { toast(e.network ? "Cannot reach the server. The note was not deleted." : `Delete failed: ${e.message}`, "err"); if (e.network) setStatus("offline", "Offline"); }
    } finally { el.btnConfirmDelete.disabled = false; el.deleteSpinner.classList.add("d-none"); state.deletingId = null; }
  }

  /* ---------------------------------------------------------------- events */
  let searchTimer;
  el.search.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { state.query = el.search.value; if (state.ready) render(); }, 150);
    el.clearSearch.classList.toggle("d-none", !el.search.value);
  });
  const clearSearch = () => { el.search.value = ""; state.query = ""; if (state.ready) render(); el.search.focus(); };
  el.clearSearch.addEventListener("click", clearSearch);
  $("btnClearSearch").addEventListener("click", clearSearch);
  $("searchForm").addEventListener("submit", (e) => e.preventDefault());

  el.sort.addEventListener("change", () => { state.sort = el.sort.value; if (state.ready) render(); });
  $("btnNew").addEventListener("click", () => openForm());
  $("btnEmptyNew").addEventListener("click", () => openForm());
  $("btnRetry").addEventListener("click", () => load());
  $("btnRefresh").addEventListener("click", async (e) => {
    const btn = e.currentTarget; btn.classList.add("spin"); btn.disabled = true;
    await load({ silent: state.notes.length > 0 }); btn.classList.remove("spin"); btn.disabled = false;
  });

  el.grid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const id = Number(btn.dataset.id);
    if (btn.dataset.action === "edit") openEdit(id); else askDelete(id);
  });

  el.form.addEventListener("submit", submitForm);
  [el.title, el.content].forEach((input) => input.addEventListener("input", () => { updateCounters(); if (el.form.classList.contains("was-validated")) validateForm(); }));
  el.content.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) el.form.requestSubmit(); });
  $("noteModal").addEventListener("shown.bs.modal", () => el.title.focus());
  el.btnConfirmDelete.addEventListener("click", confirmDelete);

  document.addEventListener("keydown", (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (e.key === "/" && !typing) { e.preventDefault(); el.search.focus(); }
    if (e.key === "Escape" && document.activeElement === el.search && el.search.value) clearSearch();
  });

  load();
})();
