/* app.js - UI do dashboard "Ofertas que valem ouro" */
(function () {
  const $ = (s) => document.querySelector(s);
  const charts = {};
  let editingId = null;
  let todayId = null;
  function cssUrl(u){ return String(u).replace(/['\\)]/g,""); }

  const THUMB_COLORS = ["#f59e0b","#7c3aed","#16a34a","#0ea5e9","#ef4444","#db2777","#0d9488"];
  function thumbColor(id) { let h=0; for (const c of id) h=(h*31+c.charCodeAt(0))>>>0; return THUMB_COLORS[h % THUMB_COLORS.length]; }
  function initials(name) { return (name||"?").trim().slice(0,2).toUpperCase(); }

  // ---------- Tabs ----------
  function renderTabs() {
    const el = $("#tabs"); el.innerHTML = "";
    Store.boards().forEach((b) => {
      const count = Store.offersOf(b.id).length;
      const btn = document.createElement("button");
      btn.className = "tab" + (b.id === Store.activeBoard() ? " on" : "");
      btn.innerHTML = escapeHtml(b.name) + '<span class="count">' + count + '</span>';
      btn.onclick = () => { Store.setActiveBoard(b.id); render(); };
      btn.ondblclick = () => { const n = prompt("Renomear aba:", b.name); if (n) { Store.renameBoard(b.id, n.trim()); render(); } };
      el.appendChild(btn);
    });
    const add = document.createElement("button");
    add.className = "tab tab-add";
    add.textContent = "+ Nova Tab";
    add.onclick = () => { const n = prompt("Nome da nova aba:", "Nova aba"); if (n) { Store.addBoard(n.trim()); render(); } };
    el.appendChild(add);
  }

  // ---------- Cards ----------
  function render() {
    renderTabs();
    const q = $("#search").value.trim();
    const list = Store.offersOf(Store.activeBoard(), q);
    const grid = $("#grid");
    Object.values(charts).forEach((c) => c.destroy());
    grid.innerHTML = "";
    $("#empty").classList.toggle("hidden", list.length > 0);
    list.forEach((o, i) => grid.appendChild(cardEl(o, i + 1)));
    list.forEach((o) => drawChart(o));
  }

  function cardEl(o, num) {
    const days = Store.daysSince(o.startDate);
    const cur = Store.latest(o);
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML =
      '<div class="card-top">'+
        '<div class="thumb'+(o.image?" has-img":"")+'" style="'+(o.image?("background-image:url(\''+cssUrl(o.image)+'\');background-size:cover;background-position:center;"):("background:"+thumbColor(o.id)+";"))+'"><span class="num">'+String(num).padStart(2,"0")+'</span>'+
          '<span class="init" style="margin:auto;color:#fff;font-weight:800;font-family:Fraunces,serif;font-size:22px;">'+escapeHtml(initials(o.name))+'</span></div>'+
        '<div class="card-info">'+
          '<div class="status"><span class="sdot"></span> MINERADO</div>'+
          '<div class="card-name">'+escapeHtml(o.name)+'</div>'+
          '<div class="card-sub">Biblioteca Meta · '+days+' dias rodando</div>'+
        '</div>'+
        '<button class="card-trash" title="Excluir">🗑</button>'+
      '</div>'+
      '<div class="card-row">'+
        '<span class="results"><b>'+cur+'</b> resultados</span>'+
        '<span class="card-actions">'+
          '<button class="mini edit" title="Editar">✎</button>'+
          '<button class="mini today" title="Registrar hoje">+ Hoje</button>'+
          '<button class="mini open" title="Abrir na Meta">↗</button>'+
        '</span>'+
      '</div>'+
      '<div class="chart-wrap">'+
        '<div class="chart-head">EVOLUÇÃO DIÁRIA</div>'+
        '<div class="chart-sub">'+o.measurements.length+' medições</div>'+
        '<div class="chart-box"><canvas></canvas></div>'+
        '<div class="chart-foot"><span>'+footVal(o,"min")+'</span><span>'+footVal(o,"max")+'</span></div>'+
      '</div>';
    card.querySelector(".card-trash").onclick = () => { if (confirm("Excluir a oferta \""+o.name+"\"?")) { Store.removeOffer(o.id); render(); } };
    card.querySelector(".edit").onclick = () => openModal(o);
    card.querySelector(".today").onclick = () => openToday(o);
    card.querySelector(".open").onclick = () => { if (o.url) window.open(o.url, "_blank"); else alert("Sem URL cadastrada."); };
    card._offer = o;
    return card;
  }
  function footVal(o, which) {
    if (!o.measurements.length) return which==="min" ? "sem dados" : "";
    const first = o.measurements[0], last = o.measurements[o.measurements.length-1];
    if (which==="min") return first.value + " · " + fmtDate(first.date);
    return last.value + " · " + fmtDate(last.date);
  }
  function fmtDate(iso){ const m=/^\d{4}-(\d{2})-(\d{2})/.exec(iso); return m ? (m[2]+"/"+m[1]) : iso; }

  function drawChart(o) {
    const canvas = [...document.querySelectorAll(".card")].find((c)=>c._offer===o)?.querySelector("canvas");
    if (!canvas) return;
    const ms = o.measurements;
    const labels = ms.map((m)=>fmtDate(m.date));
    const data = ms.map((m)=>m.value);
    if (data.length === 1) { labels.unshift(""); data.unshift(data[0]); }
    charts[o.id] = new Chart(canvas, {
      type: "line",
      data: { labels, datasets: [{ data, borderColor:"#ff5b34", backgroundColor:"rgba(199,242,74,.45)", borderWidth:2, fill:true, tension:.25, pointRadius:3, pointBackgroundColor:"#fff", pointBorderColor:"#ff5b34" }] },
      options: { responsive:true, maintainAspectRatio:false, plugins:{ legend:{display:false}, tooltip:{enabled:true} },
        scales:{ x:{ display:false }, y:{ display:false, beginAtZero:true } } }
    });
  }

  // ---------- Modal oferta ----------
  function openModal(o) {
    editingId = o ? o.id : null;
    $("#modalTitle").textContent = o ? "Editar oferta" : "Nova oferta";
    $("#fName").value = o ? o.name : "";
    $("#fUrl").value = o ? o.url : "";
    $("#fResults").value = o ? Store.latest(o) : "";
    $("#fDays").value = o ? Store.daysSince(o.startDate) : "";
    $("#fResults").parentElement.style.display = o ? "none" : "flex";
    $("#modal").classList.remove("hidden");
  }
  function closeModal(){ $("#modal").classList.add("hidden"); editingId=null; }
  function setSaving(on){ const b=$("#modalSave"); b.disabled=on; b.textContent = on ? "Buscando dados do anúncio…" : "Salvar oferta"; }

  async function saveModal() {
    const d = { name:$("#fName").value.trim(), url:$("#fUrl").value.trim(), results:$("#fResults").value, days:$("#fDays").value };
    if (!d.name && !d.url) { alert("Preencha ao menos o nome ou a URL da Biblioteca."); return; }

    if (editingId) { Store.updateOffer(editingId, d); closeModal(); render(); return; }

    // Nova oferta: se tem URL, pede os dados para a extensão
    if (d.url) {
      setSaving(true);
      const info = await requestOfferData(d.url);
      setSaving(false);
      if (info) {
        d.name = d.name || info.name || info.advertiser || "Oferta";
        if (info.image) d.image = info.image;
        if ((d.results===""||d.results==null) && info.results!=null) d.results = info.results;
        if ((d.days===""||d.days==null) && info.days!=null) d.days = info.days;
        flash("Dados puxados da Biblioteca Meta pela extensão. ✔");
      } else {
        flash("Extensão não detectada (ou dados indisponíveis). Instale a extensão para puxar tudo automaticamente. Salvei com o que foi informado.");
      }
    }
    if (!d.name) d.name = "Oferta";
    Store.addOffer(d); closeModal(); render();
  }

  // Pede à extensão os dados de uma oferta a partir da URL da Biblioteca
  function requestOfferData(url) {
    return new Promise((resolve) => {
      const reqId = "req" + Date.now() + Math.random().toString(36).slice(2,6);
      let done = false;
      function handler(ev){
        const d = ev.data;
        if (d && d.source==="escala-extension" && d.type==="offer-data" && d.reqId===reqId) {
          done = true; window.removeEventListener("message", handler); resolve(d.data || null);
        }
      }
      window.addEventListener("message", handler);
      window.postMessage({ source:"escala-app", type:"fetch-offer", reqId, url }, "*");
      setTimeout(()=>{ if(!done){ window.removeEventListener("message", handler); resolve(null); } }, 12000);
    });
  }

  // ---------- Modal +Hoje ----------
  function openToday(o){ todayId=o.id; $("#tValue").value = Store.latest(o) || ""; $("#todayModal").classList.remove("hidden"); $("#tValue").focus(); }
  function closeToday(){ $("#todayModal").classList.add("hidden"); todayId=null; }
  function saveToday(){ const v=parseInt($("#tValue").value,10); if(isNaN(v)){alert("Digite um número.");return;} Store.addMeasurement(todayId, v); closeToday(); render(); }

  // ---------- Import / Share ----------
  function importFromExtension() {
    const raw = prompt("Cole aqui o JSON de ofertas exportado pela extensão (ou uma lista de URLs da Biblioteca Meta, uma por linha):");
    if (!raw) return;
    let items = [];
    try {
      const parsed = JSON.parse(raw);
      items = Array.isArray(parsed) ? parsed : (parsed.offers || []);
    } catch (e) {
      items = raw.split(/\n+/).map((l)=>l.trim()).filter(Boolean).map((url)=>({ url, name:"Oferta importada" }));
    }
    const n = Store.importOffers(items);
    render(); flash(n + " oferta(s) importada(s) para esta aba.");
  }
  function share() {
    const data = Store.exportAll();
    navigator.clipboard?.writeText(data).then(()=>flash("Dados copiados! Cole onde quiser para compartilhar/salvar."), ()=>downloadJson(data));
  }
  function downloadJson(data){ const b=new Blob([data],{type:"application/json"}); const u=URL.createObjectURL(b); const a=document.createElement("a"); a.href=u; a.download="ofertas.json"; a.click(); setTimeout(()=>URL.revokeObjectURL(u),1000); }

  // Ponte automática: extensão pode enviar via window.postMessage
  window.addEventListener("message", (ev) => {
    const d = ev.data;
    if (d && d.source === "escala-extension" && Array.isArray(d.offers)) {
      const n = Store.importOffers(d.offers); render(); flash(n + " oferta(s) recebida(s) da extensão.");
    }
  });

  function flash(msg){ const f=$("#flash"); f.textContent=msg; f.classList.remove("hidden"); clearTimeout(flash._t); flash._t=setTimeout(()=>f.classList.add("hidden"),4000); }
  function escapeHtml(s){ return String(s||"").replace(/[&<>"']/g,(c)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

  // ---------- Install modal ----------
  // Quando publicar na Chrome Web Store, cole o link aqui para o botão instalar com 1 clique:
  const EXT_STORE_URL = "";
  function openInstall(){ if (EXT_STORE_URL) { window.open(EXT_STORE_URL, "_blank"); } else { $("#installModal").classList.remove("hidden"); } }
  function closeInstall(){ $("#installModal").classList.add("hidden"); }

  // ---------- Bind ----------
  $("#newBtn").onclick = () => openModal(null);
  $("#modalClose").onclick = closeModal;
  $("#modalCancel").onclick = closeModal;
  $("#modalSave").onclick = saveModal;
  $("#installBtn").onclick = openInstall;
  $("#installX").onclick = closeInstall;
  $("#installOk").onclick = closeInstall;
  $("#todayCancel").onclick = closeToday;
  $("#todaySave").onclick = saveToday;
  $("#shareBtn").onclick = share;
  $("#search").oninput = render;
  $("#sortBtn").onclick = () => { const s = Store.state.sort==="recent"?"results":"recent"; Store.setSort(s); $("#sortBtn").textContent = s==="recent"?"↓ Mais recentes":"↓ Mais resultados"; render(); };
  document.querySelectorAll(".modal-bg").forEach((bg)=>bg.addEventListener("click",(e)=>{ if(e.target===bg){ closeModal(); closeToday(); } }));

  render();
})();
