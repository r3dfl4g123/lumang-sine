{
const CFG = window.SITE_CONFIG || {};
const API = "https://archive.org/advancedsearch.php";
// Public domain lang: may label na public domain sa Internet Archive, O inilabas bago 1931 (PD na sa US).
const PD = '(licenseurl:*publicdomain* OR year:[1890 TO 1930])';
const BASE = `collection:feature_films AND mediatype:movies AND ${PD}`;

const ROWS = [
  { id: "popular", title: "Pinakapinapanood", q: BASE },
  { id: "silent",  title: "Silent era (bago 1931)", q: "collection:feature_films AND mediatype:movies AND year:[1890 TO 1930]" },
  { id: "horror",  title: "Katatakutan", q: `${BASE} AND subject:(horror)` },
  { id: "comedy",  title: "Komedya", q: `${BASE} AND subject:(comedy)` },
  { id: "noir",    title: "Film noir at krimen", q: `${BASE} AND subject:(noir OR crime)` },
  { id: "scifi",   title: "Sci-fi", q: `${BASE} AND subject:(science fiction OR sci-fi)` },
  { id: "western", title: "Western", q: `${BASE} AND subject:(western)` },
  { id: "war",     title: "Digmaan", q: `${BASE} AND subject:(war)` }
];

const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const strip = s => { const d = document.createElement("div"); d.innerHTML = String(s ?? ""); return d.textContent.trim(); };
const first = v => Array.isArray(v) ? v[0] : v;
const img = id => `https://archive.org/services/img/${encodeURIComponent(id)}`;
const cache = new Map();

async function search(q, rows = 24) {
  const p = new URLSearchParams({ q, rows, page: 1, output: "json" });
  ["identifier", "title", "year", "description", "downloads"].forEach(f => p.append("fl[]", f));
  p.append("sort[]", "downloads desc");
  const r = await fetch(`${API}?${p}`);
  if (!r.ok) throw new Error(r.status);
  const docs = (await r.json()).response?.docs || [];
  return docs.map(d => ({ id: d.identifier, title: strip(first(d.title)) || d.identifier, year: first(d.year) || "", desc: strip(first(d.description)) }))
    .map(m => (cache.set(m.id, m), m));
}

function card(m) {
  return `<button class="card" data-id="${esc(m.id)}">
    <span class="thumb" style="background-image:url('${esc(thumb(m))}')"></span>
    <span class="t">${esc(m.title)}</span><span class="y">${esc(m.year)}</span></button>`;
}

const thumb = m => m.thumb || img(m.id);

// ---- Sariling video at YouTube (mula sa config.js) ----
function extraRows() {
  return (CFG.EXTRA_ROWS || []).map((row, r) => ({
    id: "extra" + r,
    title: row.title || "Iba pang video",
    items: (row.items || []).map((it, i) => {
      const yt = String(it.youtube || "").match(/^[\w-]{11}$/)?.[0];
      const m = {
        id: yt ? "yt-" + yt : `my-${r}-${i}`,
        title: it.title || "Walang pamagat", year: it.year || "", desc: it.desc || "",
        kind: yt ? "yt" : "file",
        src: yt ? `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0` : it.video,
        thumb: it.poster || (yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : ""),
        link: yt ? `https://www.youtube.com/watch?v=${yt}` : it.video,
        label: it.label || (yt ? "YouTube" : "Sariling video")
      };
      cache.set(m.id, m);
      return m;
    }).filter(m => m.kind === "yt" || m.src)
  })).filter(r => r.items.length);
}

function rowHTML(id, title, ad) {
  return `<section class="row" id="row-${id}"><h3>${esc(title)}</h3>
    <div class="track">${'<div class="skel"></div>'.repeat(6)}</div></section>${ad ? '<div class="ad" data-slot="banner"></div>' : ""}`;
}

function fill(id, list) {
  const t = document.querySelector(`#row-${id} .track`);
  t.outerHTML = list.length ? `<div class="track">${list.map(card).join("")}</div>` : `<p class="empty">Walang nahanap.</p>`;
}

function hero(m) {
  $("hero").style.backgroundImage = `url('${thumb(m)}')`;
  $("heroTitle").textContent = m.title;
  $("heroDesc").textContent = (m.year ? m.year + " · " : "") + (m.desc || "Klasikong pelikula mula sa Internet Archive.");
  $("heroPlay").hidden = false;
  $("heroPlay").onclick = () => play(m.id);
}

// ---- Player ----
function play(id) {
  const m = cache.get(id) || { id, title: id };
  const file = m.kind === "file";
  $("vid").hidden = !file;
  $("frame").hidden = file;
  if (file) { $("frame").src = "about:blank"; $("vid").src = m.src; $("vid").poster = m.thumb || ""; }
  else { $("vid").removeAttribute("src"); $("vid").load(); $("frame").src = m.src || `https://archive.org/embed/${encodeURIComponent(id)}`; }
  const label = m.label || "Public domain";
  $("pTitle").textContent = m.title;
  $("pMeta").textContent = m.year ? `${m.year} · ${label}` : label;
  $("pDesc").textContent = m.desc || "";
  $("pLink").href = m.link || `https://archive.org/details/${encodeURIComponent(id)}`;
  $("pLink").textContent = m.kind === "yt" ? "Buksan sa YouTube ↗" : file ? "Buksan ang video file ↗" : "Buksan sa Internet Archive ↗";
  $("player").hidden = false;
  if (location.hash !== "#v=" + id) history.replaceState(null, "", "#v=" + id);
  $("player").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  remember(m);
  renderAds();
}
function closePlayer() {
  $("frame").src = "about:blank";
  $("vid").pause(); $("vid").removeAttribute("src"); $("vid").load();
  $("player").hidden = true;
  history.replaceState(null, "", location.pathname + location.search);
}

// ---- Itutuloy panoorin (localStorage) ----
const KEY = "lumangsine.recent";
function recent() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } }
function remember(m) {
  try {
    const list = [{ id: m.id, title: m.title, year: m.year, desc: m.desc, kind: m.kind, src: m.src, thumb: m.thumb, link: m.link, label: m.label }, ...recent().filter(x => x.id !== m.id)].slice(0, 20);
    localStorage.setItem(KEY, JSON.stringify(list));
    showRecent();
  } catch {}
}
function showRecent() {
  const list = recent();
  let sec = $("row-recent");
  if (!list.length) { sec?.remove(); return; }
  list.forEach(m => cache.has(m.id) || cache.set(m.id, m));
  if (!sec) { $("rows").insertAdjacentHTML("afterbegin", rowHTML("recent", "Itutuloy panoorin")); }
  fill("recent", list);
}

// ---- Search ----
async function doSearch(text) {
  $("row-search")?.remove();
  if (!text) return;
  const safe = text.replace(/[^\p{L}\p{N}\s'-]/gu, " ").trim();
  if (!safe) return;
  $("rows").insertAdjacentHTML("afterbegin", rowHTML("search", `Resulta para sa “${safe}”`));
  $("row-search").scrollIntoView({ behavior: "smooth" });
  try { fill("search", await search(`${BASE} AND title:(${safe})`, 40)); }
  catch { fill("search", []); }
}

// ---- AdSense ----
let adsLoaded = false;
function renderAds() {
  const client = (CFG.ADSENSE_CLIENT || "").trim();
  if (!/^ca-pub-\d{10,20}$/.test(client)) return;
  if (!adsLoaded) {
    const s = document.createElement("script");
    s.async = true; s.crossOrigin = "anonymous";
    s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`;
    document.head.appendChild(s);
    adsLoaded = true;
  }
  document.querySelectorAll(".ad[data-slot]:not([data-done])").forEach(box => {
    const slot = (CFG.ADSENSE_SLOTS || {})[box.dataset.slot];
    if (box.offsetParent === null && box.closest("[hidden]")) return;
    box.dataset.done = "1";
    const ins = document.createElement("ins");
    ins.className = "adsbygoogle";
    ins.style.display = "block";
    ins.dataset.adClient = client;
    if (slot) ins.dataset.adSlot = slot;
    ins.dataset.adFormat = "auto";
    ins.dataset.fullWidthResponsive = "true";
    box.appendChild(ins);
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch {}
  });
}

// ---- Start ----
async function start() {
  $("yr").textContent = new Date().getFullYear();
  $("rows").innerHTML = ROWS.map((r, i) => rowHTML(r.id, r.title, i === 1 || i === 4)).join("");
  const extras = extraRows();
  $("rows").insertAdjacentHTML("afterbegin", extras.map(r => rowHTML(r.id, r.title)).join(""));
  extras.forEach(r => fill(r.id, r.items));
  showRecent();

  document.addEventListener("click", e => {
    const c = e.target.closest(".card");
    if (c) play(c.dataset.id);
  });
  $("close").onclick = closePlayer;
  $("searchForm").addEventListener("submit", e => { e.preventDefault(); doSearch($("q").value.trim()); });

  const fromHash = location.hash.match(/^#v=([\w.-]+)$/);
  if (fromHash) play(fromHash[1]);

  let ok = 0;
  await Promise.all(ROWS.map(async (r, i) => {
    try {
      const list = await search(r.q);
      fill(r.id, list);
      ok++;
      if (i === 0 && list.length) hero(list[Math.floor(Math.random() * Math.min(8, list.length))]);
    } catch { fill(r.id, []); }
  }));
  if (!ok) $("heroDesc").textContent = "Hindi makakonekta sa Internet Archive ngayon. Subukan ulit mamaya.";
  renderAds();
}
start();
}
