import { sb, configured, h, money, hexOk, safeUrl, picture, waLink, setupNotice } from "./common.js";

const app = document.getElementById("app");
const TITLE = document.title;

let settings = {};
let products = [];
let filter = "Semua";
let current = null;
let lastScroll = 0;
let favs = {};
try { favs = JSON.parse(localStorage.getItem("lookbook-favs") || "{}") || {}; } catch (e) { favs = {}; }
const saveFavs = () => { try { localStorage.setItem("lookbook-favs", JSON.stringify(favs)); } catch (e) {} };

const view = h("div");
const sheet = h("section", { class: "sheet", role: "dialog", "aria-modal": "true", "aria-label": "Detail baju", hidden: "" });
app.append(view, sheet);

async function load() {
  view.appendChild(h("p", { class: "wrap notice", text: "Memuat koleksi…" }));
  const [s, p] = await Promise.all([
    sb.from("shop_settings").select("*").eq("id", 1).maybeSingle(),
    sb.from("products").select("*").eq("is_published", true)
      .order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
  ]);
  if (p.error) {
    view.textContent = "";
    view.appendChild(h("div", { class: "wrap notice" }, [
      h("h1", { text: "Koleksi belum bisa dimuat" }),
      h("p", { text: "Coba muat ulang. Kalau tetap gagal, pastikan schema.sql sudah dijalankan di Supabase." }),
    ]));
    return;
  }
  settings = s.data || {};
  products = p.data || [];
  render();
  route();
}

function render() {
  view.textContent = "";
  view.appendChild(h("header", { class: "cover" }, [h("div", { class: "wrap" }, [
    h("span", { class: "eyebrow", text: settings.eyebrow || "" }),
    h("div", { class: "ornament" }),
    h("h1", { text: settings.title || "Koleksi Baju" }),
    h("p", { class: "sub", text: settings.subtitle || "" }),
    h("a", { class: "btn", href: "#koleksi", text: "Lihat koleksi" }),
  ])]));

  const main = h("main", { class: "wrap", id: "koleksi" });
  const cats = ["Semua"];
  products.forEach((i) => { if (i.category && !cats.includes(i.category)) cats.push(i.category); });
  cats.push("Favorit");
  if (!cats.includes(filter)) filter = "Semua";

  const fb = h("div", { class: "filters", role: "group", "aria-label": "Filter kategori" });
  cats.forEach((c) => fb.appendChild(h("button", {
    class: "chip", type: "button", text: c, "aria-pressed": String(c === filter),
    onclick: () => { filter = c; render(); },
  })));
  main.appendChild(fb);

  const grid = h("div", { class: "grid" });
  const list = products.filter((i) => filter === "Semua" ? true : filter === "Favorit" ? !!favs[i.id] : i.category === filter);
  if (!list.length) {
    grid.appendChild(h("p", { class: "empty", text: products.length
      ? (filter === "Favorit" ? "Belum ada favorit. Buka baju lalu ketuk Simpan favorit." : "Belum ada baju di kategori ini.")
      : "Koleksi sedang disiapkan." }));
  }
  list.forEach((item) => {
    const pic = picture(item, "thumb");
    if (favs[item.id]) pic.appendChild(h("span", { class: "fav-mark", text: "Favorit" }));
    const dots = h("span", { class: "dots" });
    (item.colors || []).forEach((c) => { const d = h("span", { class: "dot" }); d.style.background = hexOk(c[1]) ? c[1] : "#888"; dots.appendChild(d); });
    grid.appendChild(h("button", { class: "card", type: "button", onclick: () => { location.hash = "p-" + item.id; } }, [
      pic, h("h3", { text: item.name }), h("span", { class: "price", text: money(item.price) }), dots,
    ]));
  });
  main.appendChild(grid);
  view.appendChild(main);
  view.appendChild(h("footer", null, [h("div", { class: "wrap", text: settings.name || "" })]));
}

function row(dl, label, node) { dl.append(h("dt", { text: label }), h("dd", null, [node])); }

function openItem(item) {
  if (!current) lastScroll = window.scrollY;
  current = item;
  sheet.textContent = "";

  const favBtn = h("button", { class: "btn ghost small", type: "button" });
  const updFav = () => { const on = !!favs[item.id]; favBtn.setAttribute("aria-pressed", String(on)); favBtn.textContent = on ? "Tersimpan di favorit" : "Simpan favorit"; };
  favBtn.addEventListener("click", () => { if (favs[item.id]) delete favs[item.id]; else favs[item.id] = 1; saveFavs(); updFav(); render(); });
  updFav();
  const bar = h("div", { class: "sheet-bar" }, [
    h("button", { class: "btn ghost small", type: "button", text: "Kembali", onclick: () => { location.hash = "koleksi"; } }),
    h("div", { class: "row" }, [favBtn]),
  ]);

  const left = h("div");
  const main = picture(item, "hero-img");
  left.appendChild(main);
  const photos = (item.photos || []).map(safeUrl).filter(Boolean);
  if (photos.length > 1) {
    const tb = h("div", { class: "thumbs" });
    photos.forEach((url, idx) => {
      const b = h("button", { type: "button", "aria-label": "Foto " + (idx + 1), "aria-current": String(idx === 0) }, [h("img", { src: url, alt: "", loading: "lazy" })]);
      b.addEventListener("click", () => {
        main.querySelector("img").src = url;
        [...tb.children].forEach((c) => c.setAttribute("aria-current", "false"));
        b.setAttribute("aria-current", "true");
      });
      tb.appendChild(b);
    });
    left.appendChild(tb);
  }

  const info = h("div", { class: "info" }, [
    h("span", { class: "eyebrow", text: item.category || "" }),
    h("h2", { text: item.name }),
    h("span", { class: "price", text: money(item.price) }),
    item.description ? h("p", { text: item.description }) : null,
  ]);
  const dl = h("dl", { class: "specs" });
  if (item.colors && item.colors.length) {
    const sw = h("div", { class: "swatches" });
    item.colors.forEach((c) => {
      const d = h("span", { class: "dot" }); d.style.background = hexOk(c[1]) ? c[1] : "#888";
      sw.appendChild(h("span", { class: "swatch" }, [d, c[0]]));
    });
    row(dl, "Warna", sw);
  }
  if (item.sizes && item.sizes.length) {
    const pills = h("div", { class: "pills" });
    item.sizes.forEach((z) => pills.appendChild(h("span", { class: "pill", text: z })));
    row(dl, "Ukuran", pills);
  }
  if (item.material) row(dl, "Bahan", h("span", { text: item.material }));
  if (item.care) row(dl, "Perawatan", h("span", { text: item.care }));
  if (item.size_chart && item.size_chart.length) {
    const t = h("table", null, [h("tr", null, [h("th", { text: "Ukuran" }), h("th", { text: "Lingkar dada (cm)" }), h("th", { text: "Panjang (cm)" })])]);
    item.size_chart.forEach((r) => t.appendChild(h("tr", null, r.map((v) => h("td", { text: String(v) })))));
    row(dl, "Tabel ukuran", h("div", { class: "table-scroll" }, [t]));
  }
  info.appendChild(dl);

  const act = h("div", { class: "actions" });
  const wa = waLink(settings.wa, item.name);
  if (wa) act.appendChild(h("a", { class: "btn", href: wa, target: "_blank", rel: "noopener", text: "Tanya via WhatsApp" }));
  const copy = h("button", { class: "btn ghost", type: "button", text: "Salin link baju ini" });
  copy.addEventListener("click", () => {
    const done = (ok) => { copy.textContent = ok ? "Link tersalin" : "Salin dari address bar"; };
    try { navigator.clipboard.writeText(location.href).then(() => done(true), () => done(false)); } catch (e) { done(false); }
  });
  act.appendChild(copy);
  info.appendChild(act);

  sheet.appendChild(h("div", { class: "wrap" }, [bar, h("div", { class: "sheet-body two" }, [left, info])]));
  sheet.hidden = false;
  sheet.scrollTop = 0;
  document.documentElement.style.overflow = "hidden";
  document.title = item.name + " · " + TITLE;
}

function closeItem() {
  current = null;
  sheet.hidden = true;
  document.documentElement.style.overflow = "";
  document.title = TITLE;
  window.scrollTo(0, lastScroll);
}

function route() {
  const hash = location.hash.replace("#", "");
  if (hash.startsWith("p-")) {
    const item = products.find((i) => i.id === hash.slice(2));
    if (item) { openItem(item); return; }
  }
  if (current) closeItem();
}
window.addEventListener("hashchange", route);
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && current) location.hash = "koleksi"; });

if (!configured) setupNotice(view); else load();
