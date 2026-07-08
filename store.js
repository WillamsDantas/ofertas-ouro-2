/* store.js - camada de dados
 * Hoje usa localStorage. Amanhã, para hospedar com backend, basta trocar
 * os métodos _load/_save por chamadas fetch() a uma API (os métodos já são
 * assíncronos justamente para essa troca ser simples).
 */
const Store = (function () {
  const KEY = "escala_app_v1";

  function _load() {
    try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; }
  }
  function _save(state) { localStorage.setItem(KEY, JSON.stringify(state)); }

  function uid(p) { return (p || "id") + Math.random().toString(36).slice(2, 9); }
  function today() { const d = new Date(); return d.toISOString().slice(0, 10); }
  function daysSince(iso) { const d = new Date(iso); return Math.max(0, Math.floor((Date.now() - d.getTime()) / 86400000)); }

  let state = _load();
  if (!state) {
    state = { boards: [{ id: "b1", name: "Mineirados" }], activeBoard: "b1", offers: [], sort: "recent" };
    _save(state);
  }
  if (!state.sort) state.sort = "recent";

  const api = {
    get state() { return state; },
    persist() { _save(state); },
    today, daysSince,

    // Boards
    boards() { return state.boards; },
    activeBoard() { return state.activeBoard; },
    setActiveBoard(id) { state.activeBoard = id; _save(state); },
    addBoard(name) { const b = { id: uid("b"), name: name || "Nova aba" }; state.boards.push(b); state.activeBoard = b.id; _save(state); return b; },
    renameBoard(id, name) { const b = state.boards.find((x) => x.id === id); if (b) { b.name = name; _save(state); } },
    removeBoard(id) {
      if (state.boards.length <= 1) return;
      state.boards = state.boards.filter((b) => b.id !== id);
      state.offers = state.offers.filter((o) => o.boardId !== id);
      if (state.activeBoard === id) state.activeBoard = state.boards[0].id;
      _save(state);
    },

    // Offers
    offersOf(boardId, query) {
      let list = state.offers.filter((o) => o.boardId === boardId);
      if (query) {
        const q = query.toLowerCase();
        list = list.filter((o) => (o.name || "").toLowerCase().includes(q) || (o.pageId || "").includes(q) || (o.id || "").includes(q));
      }
      if (state.sort === "results") list.sort((a, b) => latest(b) - latest(a));
      else list.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
      return list;
    },
    addOffer(data) {
      const start = new Date(); start.setDate(start.getDate() - (parseInt(data.days, 10) || 0));
      const offer = {
        id: uid("o"), boardId: state.activeBoard, name: data.name || "Sem nome",
        url: data.url || "", pageId: extractPageId(data.url),
        startDate: start.toISOString().slice(0, 10), createdAt: new Date().toISOString(),
        image: data.image || "", measurements: []
      };
      const v = parseInt(data.results, 10);
      if (!isNaN(v)) offer.measurements.push({ date: today(), value: v });
      state.offers.push(offer); _save(state); return offer;
    },
    updateOffer(id, data) {
      const o = state.offers.find((x) => x.id === id); if (!o) return;
      if (data.name != null) o.name = data.name;
      if (data.url != null) { o.url = data.url; o.pageId = extractPageId(data.url); }
      if (data.days != null && data.days !== "") { const s = new Date(); s.setDate(s.getDate() - (parseInt(data.days,10)||0)); o.startDate = s.toISOString().slice(0,10); }
      if (data.image != null) o.image = data.image;
      _save(state);
    },
    removeOffer(id) { state.offers = state.offers.filter((o) => o.id !== id); _save(state); },
    getOffer(id) { return state.offers.find((o) => o.id === id); },

    // Medições
    addMeasurement(id, value, date) {
      const o = state.offers.find((x) => x.id === id); if (!o) return;
      const d = date || today();
      const existing = o.measurements.find((m) => m.date === d);
      if (existing) existing.value = value; else o.measurements.push({ date: d, value });
      o.measurements.sort((a, b) => a.date.localeCompare(b.date));
      _save(state);
    },

    setSort(s) { state.sort = s; _save(state); },

    // Import (ponte com a extensão)
    importOffers(items) {
      let added = 0;
      (items || []).forEach((it) => {
        const pid = it.pageId || extractPageId(it.url) || it.libId || "";
        const dup = state.offers.find((o) => o.boardId === state.activeBoard && ((pid && o.pageId === pid) || (it.libId && o.pageId === it.libId)));
        const val = parseInt(it.results != null ? it.results : it.variations, 10);
        if (dup) { if (!isNaN(val)) api.addMeasurement(dup.id, val); return; }
        const start = new Date(); start.setDate(start.getDate() - (parseInt(it.days, 10) || 0));
        const offer = { id: uid("o"), boardId: state.activeBoard, name: it.name || it.advertiser || "Oferta", url: it.url || (it.libId ? ("https://www.facebook.com/ads/library/?id=" + it.libId) : ""), pageId: pid, image: it.image || "", startDate: start.toISOString().slice(0,10), createdAt: new Date().toISOString(), measurements: [] };
        if (!isNaN(val)) offer.measurements.push({ date: today(), value: val });
        state.offers.push(offer); added++;
      });
      _save(state); return added;
    },
    exportAll() { return JSON.stringify({ boards: state.boards, offers: state.offers }, null, 2); }
  };

  function latest(o) { return o.measurements.length ? o.measurements[o.measurements.length - 1].value : 0; }
  function extractPageId(url) {
    if (!url) return "";
    let m = url.match(/view_all_page_id=(\d+)/) || url.match(/[?&]id=(\d+)/) || url.match(/page_id=(\d+)/);
    return m ? m[1] : "";
  }

  api.latest = latest;
  return api;
})();
