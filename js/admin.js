import { sb, configured, h, money, hexOk, picture, setupNotice, BUCKET } from "./common.js";

const app = document.getElementById("app");
let products = [];
let settings = {};
let editor = null;

/* ---------- Awal: cek login ---------- */
async function start() {
  const { data } = await sb.auth.getSession();
  if (!data.session) return showLogin();
  const { data: ok, error } = await sb.rpc("is_admin");
  if (error || ok !== true) return showNoAccess(data.session.user.email);
  await loadAll();
  showDashboard();
}

function showLogin(message) {
  app.textContent = "";
  const email = h("input", { type: "email", id: "email", autocomplete: "username", required: "" });
  const pass = h("input", { type: "password", id: "password", autocomplete: "current-password", required: "" });
  const status = h("p", { class: "status" + (message ? " err" : ""), text: message || "" });
  const btn = h("button", { class: "btn", type: "submit", text: "Masuk" });
  const form = h("form", { class: "form" }, [
    h("h1", { text: "Masuk pemilik" }),
    h("label", { class: "field" }, [h("span", { text: "Email" }), email]),
    h("label", { class: "field" }, [h("span", { text: "Kata sandi" }), pass]),
    btn, status,
  ]);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    btn.disabled = true; status.className = "status"; status.textContent = "Masuk…";
    const { error } = await sb.auth.signInWithPassword({ email: email.value.trim(), password: pass.value });
    if (error) { btn.disabled = false; status.className = "status err"; status.textContent = "Email atau kata sandi salah."; return; }
    start();
  });
  app.appendChild(h("div", { class: "wrap login" }, [form]));
}

function showNoAccess(email) {
  app.textContent = "";
  app.appendChild(h("div", { class: "wrap login" }, [h("div", { class: "form" }, [
    h("h1", { text: "Akun ini belum jadi admin" }),
    h("p", { text: email + " belum terdaftar sebagai admin. Tambahkan emailnya di tabel admin_emails pada Supabase (lihat README), lalu muat ulang halaman ini." }),
    h("button", { class: "btn ghost", type: "button", text: "Keluar", onclick: logout }),
  ])]));
}

async function logout() { await sb.auth.signOut(); showLogin(); }

async function loadAll() {
  const [s, p] = await Promise.all([
    sb.from("shop_settings").select("*").eq("id", 1).maybeSingle(),
    sb.from("products").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false }),
  ]);
  settings = s.data || {};
  products = p.data || [];
}

/* ---------- Daftar baju ---------- */
function showDashboard() {
  app.textContent = "";
  const wrap = h("div", { class: "wrap" });
  wrap.appendChild(h("div", { class: "admin-head" }, [
    h("h1", { text: "Kelola koleksi" }),
    h("div", { class: "row", style: "display:flex;gap:.5rem;flex-wrap:wrap" }, [
      h("a", { class: "btn ghost small", href: "./", text: "Lihat katalog" }),
      h("button", { class: "btn ghost small", type: "button", text: "Keluar", onclick: logout }),
    ]),
  ]));
  wrap.appendChild(h("div", { class: "toolbar" }, [
    h("button", { class: "btn small", type: "button", text: "Tambah baju", onclick: () => itemForm(null) }),
    h("button", { class: "btn small ghost", type: "button", text: "Pengaturan toko", onclick: settingsForm }),
  ]));
  const list = h("div", { class: "list" });
  if (!products.length) list.appendChild(h("p", { class: "status", text: "Belum ada baju. Ketuk Tambah baju untuk mulai." }));
  products.forEach((p) => {
    const pic = picture(p, "thumb");
    if (!p.is_published) pic.appendChild(h("span", { class: "draft-mark", text: "Draf" }));
    list.appendChild(h("div", { class: "item" }, [
      pic,
      h("div", { class: "meta" }, [h("strong", { text: p.name }), h("span", { class: "price", text: p.category + " · " + money(p.price) })]),
      h("button", { class: "btn ghost small", type: "button", text: "Ubah", onclick: () => itemForm(p) }),
    ]));
  });
  wrap.appendChild(list);
  app.appendChild(wrap);
}

/* ---------- Lembar form ---------- */
function closeEditor() {
  if (editor) { editor.remove(); editor = null; }
  document.documentElement.style.overflow = "";
}
function openEditor(content, buttons) {
  closeEditor();
  editor = h("section", { class: "sheet top", role: "dialog", "aria-modal": "true" }, [h("div", { class: "wrap" }, [
    h("div", { class: "sheet-bar" }, [h("button", { class: "btn ghost small", type: "button", text: "Batal", onclick: closeEditor }), h("div", { class: "row" }, buttons)]),
    h("div", { class: "sheet-body" }, [content]),
  ])]);
  app.appendChild(editor);
  document.documentElement.style.overflow = "hidden";
}
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && editor) closeEditor(); });
const field = (label, input, hint) => h("label", { class: "field" }, [h("span", { text: label }), input, hint ? h("small", { text: hint }) : null]);
const errText = (e) => "Gagal menyimpan" + (e && e.message ? ": " + e.message : ".");

/* ---------- Pengaturan toko ---------- */
function settingsForm() {
  const f = {
    eyebrow: h("input", { type: "text", value: settings.eyebrow || "" }),
    title: h("input", { type: "text", value: settings.title || "" }),
    subtitle: h("textarea"),
    name: h("input", { type: "text", value: settings.name || "" }),
    wa: h("input", { type: "tel", inputmode: "tel", value: settings.wa || "", placeholder: "08123456789" }),
  };
  f.subtitle.value = settings.subtitle || "";
  const status = h("p", { class: "status" });
  const save = h("button", { class: "btn small", type: "button", text: "Simpan" });
  save.addEventListener("click", async () => {
    save.disabled = true; status.className = "status"; status.textContent = "Menyimpan…";
    const row = { id: 1, eyebrow: f.eyebrow.value.trim(), title: f.title.value.trim(), subtitle: f.subtitle.value.trim(), name: f.name.value.trim(), wa: f.wa.value.trim() };
    const { error } = await sb.from("shop_settings").upsert(row);
    if (error) { save.disabled = false; status.className = "status err"; status.textContent = errText(error); return; }
    settings = row; closeEditor(); showDashboard();
  });
  openEditor(h("div", { class: "form" }, [
    h("h2", { text: "Pengaturan toko" }),
    field("Teks kecil di atas judul", f.eyebrow), field("Judul cover", f.title), field("Kalimat pembuka", f.subtitle),
    field("Nama toko (tampil di bawah halaman)", f.name),
    field("Nomor WhatsApp", f.wa, "Kalau diisi, tombol Tanya via WhatsApp muncul di tiap baju."),
    status,
  ]), [save]);
}

/* ---------- Foto ---------- */
async function shrink(file) {
  try {
    const bmp = await createImageBitmap(file);
    const sc = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((res) => c.toBlob(res, "image/jpeg", 0.85));
    return blob || file;
  } catch (e) { return file; }
}
async function uploadPhoto(file) {
  const blob = await shrink(file);
  const path = crypto.randomUUID() + ".jpg";
  const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
  if (error) throw error;
  return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
function pathFromUrl(u) {
  const marker = "/" + BUCKET + "/";
  const i = String(u).indexOf(marker);
  return i < 0 ? "" : decodeURIComponent(String(u).slice(i + marker.length).split("?")[0]);
}
async function removePhotos(urls) {
  const paths = urls.map(pathFromUrl).filter(Boolean);
  if (paths.length) { try { await sb.storage.from(BUCKET).remove(paths); } catch (e) {} }
}

/* ---------- Form baju ---------- */
function itemForm(item) {
  const isNew = !item;
  const d = item ? structuredClone(item) : { name: "", category: "", price: 0, description: "", material: "", care: "", colors: [], sizes: ["S", "M", "L", "XL"], size_chart: [], photos: [], shape: "shirt", is_published: true };
  const originalPhotos = [...(d.photos || [])];

  const f = {
    name: h("input", { type: "text", value: d.name, placeholder: "Contoh: Kemeja Linen Pasir" }),
    cat: h("input", { type: "text", value: d.category, placeholder: "Atasan, Dress, Bawahan…", list: "cats" }),
    price: h("input", { type: "text", inputmode: "numeric", value: d.price ? String(d.price) : "", placeholder: "245000" }),
    desc: h("textarea"),
    material: h("input", { type: "text", value: d.material }),
    care: h("input", { type: "text", value: d.care }),
    sizes: h("input", { type: "text", value: (d.sizes || []).join(", "), placeholder: "S, M, L, XL" }),
    chart: h("textarea", { placeholder: "S 98 68\nM 104 70" }),
    pub: h("input", { type: "checkbox", id: "pub" }),
  };
  f.desc.value = d.description;
  f.chart.value = (d.size_chart || []).map((r) => r.join(" ")).join("\n");
  f.pub.checked = d.is_published !== false;
  const dl = h("datalist", { id: "cats" });
  [...new Set(products.map((p) => p.category).filter(Boolean))].forEach((c) => dl.appendChild(h("option", { value: c })));

  // foto
  const entries = (d.photos || []).map((u) => ({ url: u, preview: u }));
  const photoBox = h("div", { class: "photos" });
  const drawPhotos = () => {
    photoBox.textContent = "";
    entries.forEach((en, idx) => {
      const cell = h("div", { class: "ph" }, [h("img", { src: en.preview, alt: "" })]);
      cell.appendChild(h("button", { type: "button", "aria-label": "Hapus foto", text: "×", onclick: () => { entries.splice(idx, 1); drawPhotos(); } }));
      if (idx === 0) cell.appendChild(h("span", { class: "tag", text: "Utama" }));
      else cell.appendChild(h("button", { class: "mk", type: "button", text: "Jadikan utama", onclick: () => { entries.unshift(entries.splice(idx, 1)[0]); drawPhotos(); } }));
      photoBox.appendChild(cell);
    });
  };
  drawPhotos();
  const fileIn = h("input", { type: "file", accept: "image/*", multiple: "", id: "photo-input" });
  fileIn.addEventListener("change", () => {
    [...fileIn.files].forEach((fl) => entries.push({ file: fl, preview: URL.createObjectURL(fl) }));
    fileIn.value = ""; drawPhotos();
  });

  // warna
  const colorBox = h("div", { class: "field" });
  const colorRows = [];
  const addBtn = h("button", { class: "btn ghost small", type: "button", text: "Tambah warna", onclick: () => addColor("", "#888888") });
  function addColor(name, hex) {
    const n = h("input", { type: "text", value: name || "", placeholder: "Nama warna" });
    const c = h("input", { type: "color", value: hexOk(hex) ? hex : "#888888", "aria-label": "Pilih warna" });
    const r = { n, c };
    const line = h("div", { class: "rowline" }, [n, c, h("button", { class: "btn ghost small", type: "button", text: "Hapus", onclick: () => { colorRows.splice(colorRows.indexOf(r), 1); line.remove(); } })]);
    colorRows.push(r);
    colorBox.insertBefore(line, addBtn);
  }
  colorBox.append(h("span", { text: "Warna tersedia" }), addBtn);
  (d.colors || []).forEach((c) => addColor(c[0], c[1]));
  if (!colorRows.length) addColor("", "#888888");

  const status = h("p", { class: "status" });
  const save = h("button", { class: "btn small", type: "button", text: "Simpan" });
  save.addEventListener("click", async () => {
    const name = f.name.value.trim();
    if (!name) { status.className = "status err"; status.textContent = "Isi nama baju dulu."; return; }
    save.disabled = true; status.className = "status";
    try {
      const urls = [];
      const total = entries.filter((e) => e.file).length;
      let n = 0;
      for (const en of entries) {
        if (en.file) { n++; status.textContent = "Mengunggah foto " + n + " dari " + total + "…"; urls.push(await uploadPhoto(en.file)); }
        else urls.push(en.url);
      }
      status.textContent = "Menyimpan…";
      const colors = colorRows.filter((r) => r.n.value.trim()).map((r) => [r.n.value.trim(), r.c.value]);
      const row = {
        name,
        category: f.cat.value.trim() || "Lainnya",
        price: parseInt(f.price.value.replace(/\D/g, ""), 10) || 0,
        description: f.desc.value.trim(),
        material: f.material.value.trim(),
        care: f.care.value.trim(),
        colors: colors.length ? colors : [["Warna utama", "#888888"]],
        sizes: f.sizes.value.split(",").map((z) => z.trim()).filter(Boolean),
        size_chart: f.chart.value.split("\n").map((l) => l.trim().split(/[\s,]+/))
          .filter((p) => p.length >= 3 && p[0]).map((p) => [p[0], Number(p[1]) || p[1], Number(p[2]) || p[2]]),
        photos: urls,
        shape: d.shape || "shirt",
        is_published: f.pub.checked,
      };
      const res = isNew ? await sb.from("products").insert(row) : await sb.from("products").update(row).eq("id", item.id);
      if (res.error) throw res.error;
      await removePhotos(originalPhotos.filter((u) => !urls.includes(u)));
      await loadAll(); closeEditor(); showDashboard();
    } catch (e) { save.disabled = false; status.className = "status err"; status.textContent = errText(e); }
  });

  let del = null;
  if (!isNew) {
    del = h("button", { class: "btn ghost danger small", type: "button", text: "Hapus baju ini" });
    let armed = false;
    del.addEventListener("click", async () => {
      if (!armed) { armed = true; del.textContent = "Ketuk lagi untuk menghapus"; return; }
      del.disabled = true;
      const { error } = await sb.from("products").delete().eq("id", item.id);
      if (error) { del.disabled = false; status.className = "status err"; status.textContent = errText(error); return; }
      await removePhotos(originalPhotos);
      await loadAll(); closeEditor(); showDashboard();
    });
  }

  openEditor(h("div", { class: "form" }, [
    h("h2", { text: isNew ? "Tambah baju" : "Ubah baju" }), dl,
    h("div", { class: "field" }, [h("span", { text: "Foto (bisa banyak, foto pertama jadi foto utama)" }), photoBox, fileIn]),
    field("Nama baju", f.name), field("Kategori", f.cat), field("Harga (Rp)", f.price),
    field("Keterangan", f.desc), colorBox,
    field("Ukuran tersedia", f.sizes, "Pisahkan dengan koma."),
    field("Bahan", f.material), field("Perawatan", f.care),
    field("Tabel ukuran (opsional)", f.chart, "Satu baris per ukuran: ukuran, lingkar dada, panjang. Contoh: M 104 70"),
    h("label", { class: "check", for: "pub" }, [f.pub, "Tampilkan di katalog"]),
    status, del,
  ]), [save]);
}

if (!configured) setupNotice(app); else start();
