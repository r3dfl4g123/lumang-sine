{
const CFG = window.SITE_CONFIG || {};
// Lahat ng pelikula ay nasa data/pelikula.json (gawa ng tools/build_list.py):
// mga Tagalog na pelikulang inilabas 1975 pababa, na public domain na sa Pilipinas.
const DATA_URL = "data/pelikula.json";
const by = (...names) => m => names.some(n => (m.director || "").toLowerCase().includes(n));
const decade = (a, b) => m => m.year >= a && m.year <= b;
const ROWS = [
  { id: "70s",       title: "Dekada '70",                 test: decade(1970, 1979) },
  { id: "60s",       title: "Dekada '60",                 test: decade(1960, 1969) },
  { id: "50s",       title: "Dekada '50: gintong panahon", test: decade(1950, 1959) },
  { id: "40s",       title: "Dekada '40",                 test: decade(1900, 1949) },
  { id: "avellana",  title: "Mga pelikula ni Lamberto V. Avellana", test: by("avellana") },
  { id: "deguzman",  title: "Mga pelikula ni Susana C. de Guzman",  test: by("guzman") },
  { id: "constantino", title: "Mga pelikula ni F. H. Constantino",  test: by("constantino") },
  { id: "brocka",    title: "Mga pelikula ni Lino Brocka",          test: by("brocka") }
];
let FILMS = [];

const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const img = id => `https://archive.org/services/img/${encodeURIComponent(id)}`;
const cache = new Map();

async function loadFilms() {
  const r = await fetch(DATA_URL);
  if (!r.ok) throw new Error(r.status);
  FILMS = (await r.json()).map(f => ({ ...f, label: "Public domain sa Pilipinas" }));
  FILMS.forEach(m => cache.set(m.id, m));
}
const meta = m => [m.year, m.minutes ? m.minutes + " min" : "", m.director].filter(Boolean).join(" · ");

function card(m) {
  return `<button class="card" data-id="${esc(m.id)}">
    <span class="thumb" style="background-image:url('${esc(thumb(m))}')"></span>
    <span class="t">${esc(m.title)}</span><span class="y">${esc([m.year, m.minutes ? m.minutes + " min" : ""].filter(Boolean).join(" · "))}</span></button>`;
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
  $("heroDesc").textContent = meta(m) + (m.desc ? " — " + m.desc : "");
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
  $("pMeta").textContent = [meta(m), label].filter(Boolean).join(" · ");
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
function doSearch(text) {
  $("row-search")?.remove();
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return;
  $("rows").insertAdjacentHTML("afterbegin", rowHTML("search", `Resulta para sa “${text}”`));
  fill("search", FILMS.filter(m => words.every(w => [m.title, m.director, m.year, m.desc].join(" ").toLowerCase().includes(w))));
  $("row-search").scrollIntoView({ behavior: "smooth" });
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
  if (fromHash && cache.has(fromHash[1])) play(fromHash[1]);

  try {
    await loadFilms();
    ROWS.forEach(r => fill(r.id, FILMS.filter(r.test).sort((x, y) => y.year - x.year)));
    const picks = FILMS.filter(m => m.desc && m.minutes >= 60);
    if (picks.length) hero(picks[Math.floor(Math.random() * picks.length)]);
    const v = location.hash.match(/^#v=([\w.-]+)$/);
    if (v && cache.has(v[1]) && $("player").hidden) play(v[1]);
  } catch {
    ROWS.forEach(r => fill(r.id, []));
    $("heroDesc").textContent = "Hindi ma-load ang listahan ng pelikula. Subukan ulit mamaya.";
  }
  renderAds();
}
start();
}
