import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

export const configured = !SUPABASE_URL.includes("YOUR-PROJECT") && !SUPABASE_ANON_KEY.includes("YOUR-ANON-KEY");
export const sb = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
export const BUCKET = "product-photos";

export function h(tag, attrs, kids) {
  const e = document.createElement(tag);
  if (attrs) {
    for (const k of Object.keys(attrs)) {
      const v = attrs[k];
      if (k === "class") e.className = v;
      else if (k === "text") e.textContent = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) e.setAttribute(k, v);
    }
  }
  for (const c of kids || []) if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
  return e;
}

const nf = new Intl.NumberFormat("id-ID");
export const money = (n) => "Rp " + nf.format(n || 0);
export const hexOk = (s) => /^#[0-9a-fA-F]{6}$/.test(s);
export const safeUrl = (u) => (typeof u === "string" && u.startsWith("https://") ? u : "");

const SHAPES = {
  shirt: '<path d="M70 30 L100 44 L130 30 L172 56 L156 98 L138 88 L138 216 L62 216 L62 88 L44 98 L28 56 Z" fill="currentColor"/><path d="M100 44 L100 216" stroke="#000" stroke-opacity=".18" fill="none"/><path d="M70 30 L100 62 L130 30" stroke="#000" stroke-opacity=".22" fill="none"/>',
  dress: '<path d="M78 24 L100 42 L122 24 L134 30 L128 84 L152 216 L48 216 L72 84 L66 30 Z" fill="currentColor"/><path d="M72 84 L128 84" stroke="#000" stroke-opacity=".22" fill="none"/><path d="M100 42 L100 84" stroke="#000" stroke-opacity=".18" fill="none"/>',
  kulot: '<path d="M62 28 L138 28 L172 216 L108 216 L100 80 L92 216 L28 216 Z" fill="currentColor"/><path d="M62 42 L138 42" stroke="#000" stroke-opacity=".22" fill="none"/><path d="M100 42 L100 80" stroke="#000" stroke-opacity=".18" fill="none"/>',
  jacket: '<path d="M66 26 L100 42 L134 26 L176 62 L166 160 L144 156 L144 216 L56 216 L56 156 L34 160 L24 62 Z" fill="currentColor"/><path d="M100 42 L100 216 M100 42 L82 92 L100 120 M100 42 L118 92 L100 120" stroke="#000" stroke-opacity=".22" fill="none"/>',
  skirt: '<path d="M64 34 L136 34 L170 216 L30 216 Z" fill="currentColor"/><path d="M64 34 L136 34" stroke="#000" stroke-opacity=".22" fill="none"/><path d="M80 34 L62 216 M92 34 L86 216 M104 34 L104 216 M116 34 L122 216 M128 34 L146 216" stroke="#000" stroke-opacity=".16" fill="none"/>',
};
export const SHAPE_NAMES = { shirt: "Atasan", dress: "Dress", kulot: "Celana lebar", jacket: "Outer", skirt: "Rok" };

export function garment(shape) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 200 240");
  s.setAttribute("aria-hidden", "true");
  s.innerHTML = SHAPES[shape] || SHAPES.shirt; // teks konstan dari file ini
  return s;
}

export function picture(item, cls) {
  const box = h("div", { class: cls });
  const c0 = item.colors && item.colors[0] ? item.colors[0][1] : "#888888";
  box.style.setProperty("--tone", hexOk(c0) ? c0 : "#888888");
  const src = item.photos && item.photos.length ? safeUrl(item.photos[0]) : "";
  if (src) box.appendChild(h("img", { src, alt: item.name, loading: "lazy" }));
  else box.appendChild(garment(item.shape));
  return box;
}

export function waLink(wa, name) {
  let n = String(wa || "").replace(/\D/g, "");
  if (!n) return "";
  if (n.startsWith("0")) n = "62" + n.slice(1);
  return "https://wa.me/" + n + "?text=" + encodeURIComponent("Halo, saya tertarik dengan " + name);
}

export function setupNotice(root) {
  root.textContent = "";
  root.appendChild(h("div", { class: "wrap notice" }, [
    h("h1", { text: "Supabase belum disambungkan" }),
    h("p", { text: "Buka file js/config.js, isi SUPABASE_URL dan SUPABASE_ANON_KEY dengan data dari project Supabase kamu, lalu upload ulang ke GitHub." }),
  ]));
}
