{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ico = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"], MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const TIPOS = { legumbre: "Legumbres", pasta: "Pasta", arroz: "Arroz", carne: "Carne", pescado: "Pescado", verdura: "Verdura", sopa: "Sopas", huevos: "Huevos", otro: "Otros" };
const MOM = { comida: "Comida", cena: "Cena" };

// Fechas (siempre locales)
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fecha = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const mas = (s, n) => { const d = fecha(s); d.setDate(d.getDate() + n); return iso(d); };
const hoy = () => iso(new Date());
const idx = s => (fecha(s).getDay() + 6) % 7;
const lunes = s => mas(s, -idx(s));
const corta = s => { const d = fecha(s); return `${d.getDate()} ${MES[d.getMonth()]}`; };
const diasEntre = (a, b) => Math.round((fecha(b) - fecha(a)) / 864e5);

// Estado
let db = null, assets = null, sample = null;
let recetas = [], menus = {}, compra = {}, personas = 2, lista = false;
let okM = false, okC = false; // no se escribe en menú ni compra hasta haber leído lo guardado
const espera = ok => { if (!ok) toast("Un momento, aún se están cargando los datos."); return !ok; };
let semana = lunes(hoy()), vista = "hoy", fichaId = null;
let momento = new Date().getHours() < 16 ? "comida" : "cena", elegida = null;
let filtro = { m: "", tipo: "", fav: false };
const tachados = {}, escala = {};
const rec = id => recetas.find(r => r.id === id);
const arr = x => Array.isArray(x) ? x : [];
const ultima = r => arr(r.hechas).slice().sort().pop() || "";

// Escrituras: una a una por documento
const colas = {};
function guarda(path, op, data) {
  const p = (colas[path] || Promise.resolve()).then(() => {
    if (!db) throw { code: "unavailable" };
    const d = db.doc(path); return op === "delete" ? d.delete() : d[op](data);
  });
  colas[path] = p.catch(() => {});
  return p.then(() => true, e => {
    toast(e.code === "quota_exceeded" ? "No queda espacio para guardar más." : e.code === "invalid_argument" ? "No tienes permiso para cambiar esto. Pide acceso de edición." : "No se ha podido guardar. Prueba otra vez.");
    return false;
  });
}
let tT, tFin;
function toast(t, deshacer, fin) {
  clearTimeout(tT); tFin?.(); tFin = fin;
  const el = $("#toast"); el.innerHTML = `<span>${esc(t)}</span>${deshacer ? "<button>Deshacer</button>" : ""}`; el.hidden = false;
  try { el.hidePopover(); } catch {} try { el.showPopover(); } catch {}
  const cierra = () => { el.hidden = true; try { el.hidePopover(); } catch {} const f = tFin; tFin = null; f?.(); };
  if (deshacer) el.querySelector("button").onclick = () => { tFin = null; clearTimeout(tT); cierra(); deshacer(); };
  tT = setTimeout(cierra, deshacer ? 8000 : 3500);
}
async function copia(t, ok) { try { await navigator.clipboard.writeText(t); toast(ok); } catch { abre(`<h2>Copia el texto</h2><textarea class="in" readonly style="min-height:260px">${esc(t)}</textarea><button class="btn" data-x>Cerrar</button>`); } }

// Imagen de cada plato
const foto = (r, i = 0) => arr(r.fotos)[i];
const src = id => window.urlFoto ? window.urlFoto(id) : "/_blob/" + encodeURIComponent(id);
const archivo = r => foto(r) ? null : FOTOS[r.id];
const dibujo = r => foto(r) ? `<img src="${esc(src(foto(r)))}" alt="${esc(r.nombre)}" loading="lazy">` : archivo(r) ? `<img src="fotos/${archivo(r).f}" alt="${esc(r.nombre)}" loading="lazy">` : plato(r);
const marco = r => `<span class="ph" style="--f:${CAMPO[r.tipo] || CAMPO.otro}">${dibujo(r)}</span>`;
const datos = r => [r.tiempo && r.tiempo + " min", TIPOS[r.tipo]].filter(Boolean).join(" · ");
const tarjeta = r => `<article class="rc"><a href="#r-${esc(r.id)}">${marco(r)}<h3>${esc(r.nombre)}</h3><span class="meta">${esc(datos(r))}</span></a><button class="ib fav" data-fav="${esc(r.id)}" aria-pressed="${!!r.fav}" aria-label="Favorita: ${esc(r.nombre)}">${ico("heart")}</button></article>`;

// Menú
const clave = (d, m) => d + "-" + m;
const hueco = (lun, d, m) => { const s = menus[lun]?.slots?.[clave(d, m)] || {}; return { r: rec(s.r) ? s.r : null, txt: s.txt || "", lock: !!s.lock }; };
const llenos = lun => { let n = 0; for (let d = 0; d < 7; d++) for (const m in MOM) { const h = hueco(lun, d, m); if (h.r || h.txt) n++; } return n; };
const copiaSem = lun => { const o = {}; for (let d = 0; d < 7; d++) for (const m in MOM) o[clave(d, m)] = hueco(lun, d, m); return o; };
const ponSem = (lun, slots) => { if (espera(okM)) return; menus[lun] = { slots }; pinta(); return guarda("menus/" + lun, "set", { slots }); };
function ponHueco(lun, d, m, v) {
  if (espera(okM)) return;
  const h = { r: null, txt: "", lock: false, ...v }, existe = !!menus[lun], slots = { ...copiaSem(lun), [clave(d, m)]: h };
  menus[lun] = { slots }; pinta();
  return existe ? guarda("menus/" + lun, "update", { slots: { [clave(d, m)]: h } }) : guarda("menus/" + lun, "set", { slots });
}
// Elige un plato: evita repetir, alterna tipos y deja descansar lo reciente
function elige(m, ctx, lun, d) {
  const usados = {}, tipos = {}, cerca = [], mismoDia = [];
  for (let k = 0; k < 7; k++) for (const mm in MOM) {
    const r = rec(ctx[clave(k, mm)]?.r); if (!r || (k === d && mm === m)) continue;
    usados[r.id] = 1; tipos[r.tipo] = (tipos[r.tipo] || 0) + 1;
    if (Math.abs(k * 2 + (mm === "cena") - d * 2 - (m === "cena")) < 3) cerca.push(r.tipo);
    if (k === d) mismoDia.push(r.id);
  }
  const antes = new Set(Object.values(menus[mas(lun, -7)]?.slots || {}).map(s => s.r)), actual = ctx[clave(d, m)]?.r;
  let mejor = null, min = 1e9;
  for (const r of recetas) {
    if (!arr(r.momentos).includes(m)) continue;
    const u = ultima(r);
    const p = Math.random() * 4 - (r.fav ? 1.2 : 0) + (r.id === actual ? 500 : 0) + (mismoDia.includes(r.id) ? 200 : 0) + (usados[r.id] ? 100 : 0) + (antes.has(r.id) ? 3 : 0) + (cerca.includes(r.tipo) ? 4 : 0) + (tipos[r.tipo] || 0) * 1.2 + (m === "cena" && d < 5 && r.tiempo > 45 ? 2.5 : 0) + (u && diasEntre(u, hoy()) < 10 ? 2 : 0);
    if (p < min) { min = p; mejor = r; }
  }
  return mejor;
}
function genera() {
  if (espera(okM)) return;
  const antes = copiaSem(semana), n = { ...antes }, lun = semana;
  for (const k in n) if (!n[k].lock && !n[k].txt) n[k] = { r: null, txt: "", lock: false };
  for (let d = 0; d < 7; d++) for (const m in MOM) { const h = n[clave(d, m)]; if (h.lock || h.txt) continue; const r = elige(m, n, lun, d); n[clave(d, m)] = { r: r?.id || null, txt: "", lock: false }; }
  ponSem(lun, n); toast("Menú listo de lunes a domingo.", () => ponSem(lun, antes));
}

// Compra
const UD = { kg: "g", g: "g", l: "ml", ml: "ml", cda: "cda", cdas: "cda", cdta: "cdta", cdtas: "cdta", bote: "bote", botes: "bote", lata: "lata", latas: "lata", diente: "diente", dientes: "diente", loncha: "loncha", lonchas: "loncha", manojo: "manojo", manojos: "manojo", rebanada: "rebanada", rebanadas: "rebanada", bolsa: "bolsa", bolsas: "bolsa", sobre: "sobre", sobres: "sobre", "puñado": "puñado", "puñados": "puñado" };
const RX = new RegExp("^\\s*(\\d+\\s*/\\s*\\d+|\\d+(?:[.,]\\d+)?|[½¼¾])\\s*(?:(" + Object.keys(UD).sort((a, b) => b.length - a.length).join("|") + ")\\.?(?=\\s))?\\s*(?:de\\s+)?(.+)$", "i");
function parte(l) {
  const m = l.match(RX); if (!m) return { q: 0, u: "", n: l.trim() };
  let q = { "½": .5, "¼": .25, "¾": .75 }[m[1]] ?? (m[1].includes("/") ? m[1].split("/")[0] / m[1].split("/")[1] : +m[1].replace(",", "."));
  const o = (m[2] || "").toLowerCase(); if (o === "kg" || o === "l") q *= 1000;
  return { q, u: UD[o] || "", n: m[3].trim() };
}
const num = q => { const f = Math.floor(q), r = q - f; return r > .2 && r < .3 ? (f || "") + "¼" : r > .4 && r < .6 ? (f || "") + "½" : String(Math.round(q * 10) / 10).replace(".", ","); };
function cant(q, u) {
  if (!q) return "";
  if (u === "g" || u === "ml") return q >= 1000 ? num(q / 1000) + (u === "g" ? " kg" : " l") : (q >= 20 ? Math.round(q / 5) * 5 : Math.round(q)) + " " + u;
  q = Math.max(.25, Math.round(q * 4) / 4); if (q > 1) q = Math.ceil(q * 2) / 2;
  return num(q) + (u ? " " + u + (q > 1 ? "s" : "") : "");
}
const llave = n => quita(n).replace(/\(.*?\)/g, "").split(",")[0].replace(/[^a-z0-9 ]/g, "").trim().split(/\s+/).map(w => w.length > 4 ? w.replace(/ones$/, "on").replace(/s$/, "") : w).join("-") || "x";
const PASILLO = [
  ["Seguramente ya tenéis", /\blaurel|^nuez moscada|^(sal|pimienta|aceite|agua|vinagre|pimenton|comino|oregano|laurel|harina|azucar|salsa de soja|curry en polvo|especias|canela|tomillo)\b/],
  ["Despensa", /caldo|choricero|\blata|\bbote|en conserva|triturado|frito|cocid|leche de coco|evaporada|pasta|curry paste|salsa|vino|seco|arroz|lenteja|noodle|tallarin|torta|\bpan\b/],
  ["Pescadería", /calamar|langostino|gamba|atun|salmon|merluza|bacalao|mejillon|pescado/],
  ["Carne y charcutería", /ternera|pollo|pavo|chorizo|jamon|carne|conejo|cerdo|bacon/],
  ["Lácteos y huevos", /queso|feta|leche|huevo|nata|yogur|mantequilla|mozzarella|parmesano/],
  ["Fruta y verdura", /ceboll|ajo|tomat|cherry|pimiento|calabac|berenjena|brocoli|coliflor|espinaca|choi|boniato|calabaza|patata|zanahoria|guisante|habita|puerro|aguacate|lima|limon|cilantro|perejil|pepino|lechuga|jengibre|guindilla|maiz|seta|champin|fruta|apio/]];
const ORDEN = ["Fruta y verdura", "Carne y charcutería", "Pescadería", "Lácteos y huevos", "Despensa", "Seguramente ya tenéis"];
function listaCompra(lun) {
  const it = {};
  for (let d = 0; d < 7; d++) for (const m in MOM) {
    const r = rec(hueco(lun, d, m).r); if (!r) continue;
    for (const l of arr(r.ingredientes)) { const p = parte(l), k = llave(p.n), o = it[k] ||= { k, n: p.n.replace(/\s*\(.*?\)/g, "").split(",")[0], u: {}, de: new Set() }; o.u[p.u] = (o.u[p.u] || 0) + p.q * personas / (r.raciones || 2); o.de.add(r.nombre); }
  }
  const g = {}; for (const o of Object.values(it)) { const t = (o.u.lata || o.u.bote ? "bote " : "") + quita(o.n), s = (PASILLO.find(p => p[1].test(t)) || ["Despensa"])[0]; o.q = Object.entries(o.u).map(([u, q]) => cant(q, u)).filter(Boolean).join(" + "); if (s === ORDEN[5]) o.q = ""; (g[s] ||= []).push(o); }
  return ORDEN.filter(s => g[s]).map(s => [s, g[s].sort((a, b) => a.n.localeCompare(b.n, "es"))]);
}
const comp = () => compra[semana] || { hechos: {}, extra: {} };
function ponCompra(parche) {
  if (espera(okC)) return pinta();
  const c = comp(), existe = !!compra[semana], n = { hechos: { ...c.hechos, ...parche.hechos }, extra: { ...c.extra, ...parche.extra } };
  compra[semana] = n; pinta(); guarda("compra/" + semana, existe ? "update" : "set", existe ? parche : n);
}

// Pintar
const May = s => s.charAt(0).toUpperCase() + s.slice(1);
const huecoH = (lun, d, m, simple) => {
  const h = hueco(lun, d, m), r = rec(h.r), a = `data-lun="${lun}" data-d="${d}" data-m="${m}"`;
  return `<div class="slot ${r || h.txt ? "" : "off"}"><button class="go" data-slot ${a}>${r ? marco(r) : ""}<span style="${r ? "" : "padding-left:10px"}"><small>${MOM[m]}</small><b>${esc(r ? r.nombre : h.txt || "Elegir plato")}</b></span></button>${simple || h.txt ? "" : `<button class="ib" data-otra ${a} aria-label="Otro plato para ${DIAS[d]}, ${MOM[m]}" title="Otro al azar">${ico("dice")}</button>`}${simple || !r ? "" : `<button class="ib lock" data-lock ${a} aria-pressed="${h.lock}" aria-label="Fijar ${esc(r.nombre)}" title="Fijar: no cambia al generar">${ico("lock")}</button>`}</div>`;
};
function pintaHoy() {
  const r = rec(elegida);
  $$("#segM button").forEach(b => b.setAttribute("aria-pressed", b.dataset.m === momento));
  if (!girando) $("#dish").innerHTML = r ? dibujo(r) : plato({ nombre: "Pasta con langostinos y guisantes", ingredientes: ["tomate cherry"] });
  $("#hTit").textContent = r ? r.nombre : "¿Qué comemos hoy?";
  $("#hSub").textContent = r ? `${datos(r)}${ultima(r) ? " · última vez, " + corta(ultima(r)) : ""}` : `Elegimos entre vuestras ${recetas.filter(x => arr(x.momentos).includes(momento)).length} ${momento === "comida" ? "comidas" : "cenas"}.`;
  $("#spin").textContent = r ? "Dime otra" : "¿Qué como hoy?"; $("#spin").disabled = !recetas.length;
  $("#hAct").innerHTML = r ? `<a class="btn o" style="text-decoration:none" href="#r-${esc(r.id)}">Ver receta</a><button class="btn o" id="alMenu">Ponerla en el menú</button>` : "";
  const l = lunes(hoy()), d = idx(hoy()); $("#hoyMenu").innerHTML = huecoH(l, d, "comida", 1) + huecoH(l, d, "cena", 1);
  $("#olvT").textContent = recetas.some(ultima) ? "Hace tiempo que no las hacéis" : "Ideas para esta semana";
  $("#olvid").innerHTML = recetas.slice().sort((a, b) => ultima(a).localeCompare(ultima(b)) || quita(a.nombre + hoy()).length % 5 - quita(b.nombre + hoy()).length % 5).slice(0, 4).map(tarjeta).join("");
}
let girando = false;
function gira() {
  let c = recetas.filter(r => arr(r.momentos).includes(momento) && ($("#fRap").ariaPressed !== "true" || (r.tiempo && r.tiempo <= 30)) && ($("#fFav").ariaPressed !== "true" || r.fav));
  if (!c.length) return toast("Ninguna receta cumple esos filtros.");
  if (c.length > 1) c = c.filter(r => r.id !== elegida);
  const peso = r => { const u = ultima(r); return (r.fav ? 1.5 : 1) * (u ? Math.min(3, .2 + diasEntre(u, hoy()) / 10) : 2); };
  let t = Math.random() * c.reduce((s, r) => s + peso(r), 0); const r = c.find(x => (t -= peso(x)) <= 0) || c[0];
  const el = $("#dish"), quieto = matchMedia("(prefers-reduced-motion:reduce)").matches;
  if (quieto) { elegida = r.id; return pintaHoy(); }
  girando = true; $("#spin").disabled = true; el.innerHTML = dibujo(r); el.classList.remove("spin"); void el.offsetWidth; el.classList.add("spin");
  setTimeout(() => { girando = false; el.classList.remove("spin"); elegida = r.id; pintaHoy(); }, 900);
}
function pintaRecetas() {
  const ch = (on, a, t) => `<button class="chip" aria-pressed="${!!on}" ${a}>${t}</button>`;
  const tipos = Object.keys(TIPOS).filter(t => recetas.some(r => r.tipo === t));
  const sx = $("#fil").scrollLeft;
  $("#fil").innerHTML = ch(!filtro.m && !filtro.tipo && !filtro.fav, "data-f=todo", "Todas") + ch(filtro.m === "comida", "data-f=comida", "Comidas") + ch(filtro.m === "cena", "data-f=cena", "Cenas") + ch(filtro.fav, "data-f=fav", "Favoritas") + tipos.map(t => ch(filtro.tipo === t, `data-t=${t}`, TIPOS[t])).join("");
  $("#fil").scrollLeft = sx;
  const q = quita($("#q").value).split(/[\s,]+/).filter(Boolean), o = $("#ord").value;
  const l = recetas.filter(r => (!filtro.m || arr(r.momentos).includes(filtro.m)) && (!filtro.tipo || r.tipo === filtro.tipo) && (!filtro.fav || r.fav) && q.every(w => quita([r.nombre, TIPOS[r.tipo], ...arr(r.ingredientes)].join(" ")).includes(w)))
    .sort((a, b) => (o === "t" ? (a.tiempo || 999) - (b.tiempo || 999) : o === "n" ? arr(b.hechas).length - arr(a.hechas).length : o === "u" ? (b.creada || 0) - (a.creada || 0) : 0) || a.nombre.localeCompare(b.nombre, "es"));
  $("#grid").innerHTML = l.map(tarjeta).join("");
  const vacio = $("#vacio"); vacio?.remove();
  if (lista && !l.length) $("#grid").insertAdjacentHTML("afterend", `<div class="empty" id="vacio"><h2>${recetas.length ? "Nada con ese filtro" : "Aún no hay recetas"}</h2><p>${recetas.length ? "Prueba con otro ingrediente o quita filtros." : "Añade la primera: con el nombre ya sirve."}</p><button class="btn t" data-new>Añadir receta</button></div>`);
}
function pintaFicha() {
  const r = rec(fichaId), v = $("#v-ficha");
  if (!r) { v.innerHTML = lista ? `<div class="empty"><h2>Esta receta ya no está</h2><a class="btn" href="#recetas">Ver todas</a></div>` : ""; return; }
  const n = escala[r.id] || personas, f = n / (r.raciones || 2), t = tachados[r.id] ||= new Set(), fs = arr(r.fotos), g = v.querySelector(".gal")?.scrollLeft;
  v.innerHTML = `<a class="btn" style="margin-bottom:18px;text-decoration:none" href="#recetas">${ico("left")}Recetas</a><div class="fi"><div class="stk">
  ${fs.length > 1 ? `<div class="gal" tabindex="0" aria-label="Fotos, desliza para ver más">${fs.map((x, i) => `<span class="ph"><img src="${esc(src(x))}" alt="${esc(r.nombre)}, foto ${i + 1}"></span>`).join("")}</div>` : marco(r)}
  ${archivo(r) ? `<p class="meta">Foto de archivo: <a href="${esc(archivo(r).url)}" target="_blank" rel="noopener">${esc(archivo(r).autor)}</a>, ${esc(archivo(r).lic)}, recortada. Sube la vuestra y la sustituye.</p>` : ""}
  <div class="row">${assets ? `<label class="btn addl" style="cursor:pointer">${ico("cam")}Añadir foto<input class="vh" type="file" accept="image/*" id="fFoto"></label>` : ""}<button class="btn" id="hecha">La hemos hecho hoy</button></div>
  <p class="meta">${arr(r.hechas).length ? `Hecha ${arr(r.hechas).length} ${arr(r.hechas).length === 1 ? "vez" : "veces"}. La última, ${corta(ultima(r))}.` : "Todavía no la habéis marcado como hecha."}</p></div>
  <div class="stk"><h1>${esc(r.nombre)}</h1><p>${esc([arr(r.momentos).map(m => MOM[m]).join(" y "), datos(r)].filter(Boolean).join(" · "))}</p>
  <div class="row"><button class="btn y" id="fMenu">Poner en el menú</button><button class="btn" data-edit="${esc(r.id)}">Editar</button><button class="btn" data-fav="${esc(r.id)}" aria-pressed="${!!r.fav}">${r.fav ? "Quitar de favoritas" : "Favorita"}</button><button class="btn danger" id="borra">Borrar</button></div>
  ${r.sugerida ? `<div class="note"><p>Ingredientes y pasos son una propuesta de Claude a partir del nombre. Cambiadlos por cómo la hacéis en casa.</p><button class="btn o" id="vale">Está bien así</button></div>` : ""}
  ${r.notas ? `<div class="note"><p style="white-space:pre-line">${esc(r.notas)}</p></div>` : ""}
  <div class="top" style="margin:8px 0 0"><h2>Ingredientes</h2><div class="step"><button class="ib" data-esc="-1" aria-label="Menos personas">${ico("minus")}</button><b>${n} ${n === 1 ? "persona" : "personas"}</b><button class="ib" data-esc="1" aria-label="Más personas">${ico("plus")}</button></div></div>
  <div>${arr(r.ingredientes).map((l, i) => { const p = parte(l); return `<label class="it"><input type="checkbox" data-ing="${i}" ${t.has(i) ? "checked" : ""}><span>${esc(May(p.n))}</span><em>${esc(cant(p.q * f, p.u))}</em></label>`; }).join("") || `<p class="meta">Sin ingredientes. Añádelos para que salgan en la compra.</p>`}</div>
  <h2 style="margin-top:8px">Preparación</h2><ol>${arr(r.pasos).map(p => `<li><span style="padding-top:5px">${esc(p)}</span></li>`).join("")}</ol>${arr(r.pasos).length ? "" : `<p class="meta">Sin pasos todavía.</p>`}</div></div>`;
  if (g) v.querySelector(".gal")?.scrollTo(g, 0);
}
function pintaMenu() {
  const n = llenos(semana), h = hoy();
  $("#gen span").textContent = n ? "Generar otro menú" : "Generar menú"; $("#gen").disabled = !recetas.length;
  $("#clr").hidden = $("#cpMenu").hidden = !n;
  $("#days").innerHTML = DIAS.map((x, d) => { const f = mas(semana, d); return `<div class="day ${f === h ? "now" : ""}"><h3>${x}<span>${f === h ? "Hoy, " : ""}${corta(f)}</span></h3>${huecoH(semana, d, "comida")}${huecoH(semana, d, "cena")}</div>`; }).join("");
}
function pintaCompra() {
  $("#pn").textContent = personas + (personas === 1 ? " persona" : " personas");
  const c = comp(), g = listaCompra(semana), ex = Object.entries(c.extra || {}).filter(([, x]) => x && !x.del), n = g.reduce((s, x) => s + x[1].length, 0) + ex.length;
  const ok = g.flatMap(x => x[1]).filter(o => c.hechos?.[o.k]).length + ex.filter(([, x]) => x.ok).length;
  $("#cpShop").hidden = !n; $("#sSum").textContent = n ? `${ok} de ${n} en el carro` : "";
  $("#shop").innerHTML = (ex.length ? `<div><h3>Además</h3>${ex.map(([k, x]) => `<label class="it"><input type="checkbox" data-ex="${esc(k)}" ${x.ok ? "checked" : ""}><span>${esc(x.t)}</span><button class="ib" data-exdel="${esc(k)}" aria-label="Quitar ${esc(x.t)}">${ico("x")}</button></label>`).join("")}</div>` : "")
    + g.map(([s, l]) => `<div><h3>${s}</h3>${l.map(o => `<label class="it" title="${esc([...o.de].join(", "))}"><input type="checkbox" data-buy="${esc(o.k)}" ${c.hechos?.[o.k] ? "checked" : ""}><span>${esc(May(o.n))}</span><em>${esc(o.q)}</em></label>`).join("")}</div>`).join("")
    || (lista ? `<div class="empty"><h2>Sin menú esta semana</h2><p>Genera el menú y aquí salen los ingredientes sumados y por secciones.</p><a class="btn t" href="#menu" style="text-decoration:none">Ir al menú</a></div>` : "");
}
function pinta() {
  $$("[data-week]").forEach(w => { const act = lunes(hoy()); w.innerHTML = `<button class="ib" data-sem="-7" aria-label="Semana anterior">${ico("left")}</button><strong>${semana === act ? "Esta semana" : semana === mas(act, 7) ? "Semana que viene" : "Semana"}<br><span class="meta">${corta(semana)} – ${corta(mas(semana, 6))}</span></strong><button class="ib" data-sem="7" aria-label="Semana siguiente">${ico("right")}</button>`; });
  ({ hoy: pintaHoy, recetas: pintaRecetas, ficha: pintaFicha, menu: pintaMenu, compra: pintaCompra })[vista]();
}
function ruta() {
  const h = decodeURIComponent(location.hash.slice(1)), antes = vista + fichaId;
  if (h.startsWith("r-")) { vista = "ficha"; fichaId = h.slice(2); } else { vista = ["recetas", "menu", "compra"].includes(h) ? h : "hoy"; fichaId = null; }
  for (const v of ["hoy", "recetas", "ficha", "menu", "compra"]) $("#v-" + v).hidden = v !== vista;
  $("#nav").innerHTML = [["hoy", "Hoy"], ["recetas", "Recetas"], ["menu", "Menú"], ["compra", "Compra"]].map(([k, t]) => `<a href="#${k}" ${k === vista || (k === "recetas" && vista === "ficha") ? 'aria-current="page"' : ""}>${ico(k)}${t}</a>`).join("");
  pinta(); if (antes !== vista + fichaId) scrollTo(0, 0);
}

// Diálogos
const dl = $("#dl");
function abre(html) { $("#dlB").innerHTML = html; if (!dl.open) dl.showModal(); dl.scrollTop = 0; }
dl.addEventListener("click", e => { if (e.target === dl || e.target.closest("[data-x]")) dl.close(); });
const cab = t => `<div class="top" style="margin:0"><h2>${esc(t)}</h2><button class="ib" data-x aria-label="Cerrar">${ico("x")}</button></div>`;
function dialogoHueco(lun, d, m) {
  const h = hueco(lun, d, m), r = rec(h.r); if (!r && !h.txt) return dialogoElegir(lun, d, m);
  abre(cab(`${DIAS[d]}, ${MOM[m].toLowerCase()}`) + `<p>${esc(r ? r.nombre : h.txt)}</p><div class="opts">${r ? `<a class="opt" style="text-decoration:none" data-x href="#r-${esc(r.id)}">Ver receta</a>` : ""}<button class="opt" id="oEl">Elegir otro plato</button><button class="opt" id="oAz">Otro al azar</button><button class="opt danger" id="oVa">Dejar vacío</button></div>`);
  $("#oEl").onclick = () => dialogoElegir(lun, d, m);
  $("#oAz").onclick = () => { dl.close(); otra(lun, d, m); };
  $("#oVa").onclick = () => { dl.close(); ponHueco(lun, d, m, {}); };
}
function otra(lun, d, m) { const r = elige(m, copiaSem(lun), lun, d); if (r) ponHueco(lun, d, m, { r: r.id }); }
function dialogoElegir(lun, d, m) {
  abre(cab(`${DIAS[d]}, ${MOM[m].toLowerCase()}`) + `<div class="row"><button class="chip" data-txt="Sobras">Sobras</button><button class="chip" data-txt="Comemos fuera">Comemos fuera</button></div><input class="in" type="search" id="oq" placeholder="Busca un plato" aria-label="Busca un plato"><div class="opts" id="ol"></div>`);
  const pon = () => { const q = quita($("#oq").value); $("#ol").innerHTML = recetas.filter(r => quita(r.nombre + " " + arr(r.ingredientes).join(" ")).includes(q)).sort((a, b) => arr(b.momentos).includes(m) - arr(a.momentos).includes(m) || a.nombre.localeCompare(b.nombre, "es")).map(r => `<button class="opt" data-r="${esc(r.id)}">${marco(r)}<span>${esc(r.nombre)}</span></button>`).join("") || `<p class="meta">Ningún plato con ese nombre.</p>`; };
  pon(); $("#oq").oninput = pon;
  $("#dlB").onclick = e => { const b = e.target.closest("[data-r],[data-txt]"); if (!b) return; $("#dlB").onclick = null; dl.close(); ponHueco(lun, d, m, b.dataset.r ? { r: b.dataset.r, lock: true } : { txt: b.dataset.txt }); };
}
function dialogoCuando(r) {
  const op = []; for (let i = 0; i < 8; i++) { const f = mas(hoy(), i); op.push([f, lunes(f), idx(f)]); }
  abre(cab("¿Qué día?") + `<p>${esc(r.nombre)}</p><div class="opts">${op.map(([f, l, d], i) => `<div class="row" style="justify-content:space-between;flex-wrap:nowrap;padding:4px 0"><span><b style="font-weight:600">${i === 0 ? "Hoy" : i === 1 ? "Mañana" : DIAS[d]}</b> <span class="meta">${corta(f)}</span></span><span class="row" style="flex-wrap:nowrap">${Object.keys(MOM).map(m => `<button class="chip" data-cu="${l}|${d}|${m}" title="${esc(rec(hueco(l, d, m).r)?.nombre || "Libre")}">${MOM[m]}</button>`).join("")}</span></div>`).join("")}</div>`);
  $("#dlB").onclick = e => { const b = e.target.closest("[data-cu]"); if (!b) return; $("#dlB").onclick = null; const [l, d, m] = b.dataset.cu.split("|"), a = hueco(l, d, m); dl.close(); ponHueco(l, +d, m, { r: r.id, lock: true }); toast(`${DIAS[d]}, ${MOM[m].toLowerCase()}: ${r.nombre}.`, () => ponHueco(l, +d, m, a)); };
}
dl.addEventListener("close", () => { $("#dlB").onclick = null; });

// Fotos: se reducen antes de subir
async function sube(file) {
  let img; try { img = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch { toast("No se puede leer esa imagen. Prueba con JPG o PNG."); return null; }
  const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  const b = await new Promise(r => c.toBlob(r, "image/jpeg", .85));
  try { return (await assets.upload(b)).id; } catch (e) { toast(e.message || "No se ha podido subir la foto."); return null; }
}
const tira = ids => ids.forEach(i => assets?.delete(i).catch(() => {}));

// Editor
const ed = $("#ed"), lineas = s => s.split("\n").map(x => x.trim()).filter(Boolean);
let bor = null, subiendo = 0;
$("#e-t").innerHTML = Object.entries(TIPOS).map(([k, t]) => `<option value="${k}">${t}</option>`).join("");
const leeEd = () => ({ ...bor, nombre: $("#e-n").value.trim(), tipo: $("#e-t").value, tiempo: +$("#e-m").value || null, raciones: +$("#e-r").value || 2, ingredientes: lineas($("#e-i").value), pasos: lineas($("#e-p").value), notas: $("#e-o").value.trim() });
function escribeEd(r) { $("#e-n").value = r.nombre || ""; $("#e-t").value = TIPOS[r.tipo] ? r.tipo : "otro"; $("#e-m").value = r.tiempo || ""; $("#e-r").value = r.raciones || 2; $("#e-i").value = arr(r.ingredientes).join("\n"); $("#e-p").value = arr(r.pasos).join("\n"); $("#e-o").value = r.notas || ""; pintaMo(); pintaFo(); }
const pintaMo = () => $$("[data-mo]").forEach(b => b.setAttribute("aria-pressed", bor.momentos.includes(b.dataset.mo)));
function pintaFo() {
  $("#e-phw").hidden = !assets;
  $("#e-ph").innerHTML = bor.fotos.map((f, i) => `<div class="th"><img src="${esc(src(f))}" alt="Foto ${i + 1}" data-port="${i}" title="Toca para que sea la portada"><button type="button" data-qf="${i}" aria-label="Quitar foto ${i + 1}">${ico("x")}</button></div>`).join("") + `<label class="addp">${ico("cam")}${subiendo ? "Subiendo…" : "Añadir"}<input class="vh" type="file" accept="image/*" multiple id="eFoto"></label>`;
}
function edita(r, borrador) {
  bor = borrador || { id: r?.id || null, momentos: r ? [...arr(r.momentos)] : [momento], fotos: r ? [...arr(r.fotos)] : [], nuevas: [] };
  $("#edT").textContent = bor.id ? "Editar receta" : "Nueva receta"; $("#e-err").textContent = $("#aiS").textContent = ""; $("#aiW").hidden = !sample;
  escribeEd(borrador || r || {}); if (!ed.open) ed.showModal(); ed.scrollTop = 0;
}
function cierraEd(guardado) { if (!guardado && bor) tira(bor.nuevas); aiCtl?.abort(); bor = null; ed.close(); }
ed.addEventListener("cancel", e => { e.preventDefault(); cierraEd(); });
$("#edX").onclick = () => cierraEd();
$("#e-n").oninput = () => { $("#e-err").textContent = ""; };
$("#edF").addEventListener("submit", async e => {
  e.preventDefault(); const d = leeEd();
  if (!d.nombre) { $("#e-err").textContent = "Ponle un nombre al plato."; return $("#e-n").focus(); }
  if (subiendo) return toast("Espera a que termine de subir la foto.");
  const v = rec(d.id), id = d.id || "x" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const { nuevas, id: _, ...o } = d; if (!o.momentos.length) o.momentos = ["comida", "cena"];
  o.sugerida = !!v?.sugerida && String(v.ingredientes) === String(o.ingredientes) && String(v.pasos) === String(o.pasos);
  $("#edS").disabled = true;
  const ok = await guarda("recetas/" + id, v ? "update" : "set", v ? o : { ...o, fav: false, hechas: [], creada: Date.now() });
  $("#edS").disabled = false; if (!ok) return;
  tira([...arr(v?.fotos), ...nuevas].filter(f => !o.fotos.includes(f)));
  cierraEd(true); toast(v ? "Cambios guardados." : "Receta añadida."); location.hash = "r-" + id;
});
ed.addEventListener("click", e => {
  const m = e.target.closest("[data-mo]"), q = e.target.closest("[data-qf]"), p = e.target.closest("[data-port]");
  if (m) { const k = m.dataset.mo; bor.momentos = bor.momentos.includes(k) ? bor.momentos.filter(x => x !== k) : [...bor.momentos, k]; pintaMo(); }
  if (q) { bor.fotos.splice(+q.dataset.qf, 1); pintaFo(); }
  if (p) { bor.fotos.unshift(...bor.fotos.splice(+p.dataset.port, 1)); pintaFo(); }
});
ed.addEventListener("change", async e => {
  if (e.target.id !== "eFoto") return; const fs = [...e.target.files], este = bor; subiendo++; pintaFo();
  for (const f of fs) { const id = await sube(f); if (!id) continue; if (bor === este) { bor.fotos.push(id); bor.nuevas.push(id); } else tira([id]); }
  subiendo--; if (bor === este) pintaFo();
});
let aiCtl = null;
$("#ai").onclick = async () => {
  if (aiCtl) return aiCtl.abort();
  const d = leeEd(), S = $("#aiS"); if (!d.nombre) { $("#e-err").textContent = "Escribe primero el nombre."; return $("#e-n").focus(); }
  const ctl = aiCtl = new AbortController(), este = bor; $("#ai").textContent = "Parar"; S.textContent = "Claude está pensando la receta…";
  try {
    const x = await sample.json(`Eres un cocinero de casa español. Completa esta receta casera en español de España.\nPlato: ${d.nombre}\nPara ${d.raciones} personas.\nIngredientes que ya hay: ${d.ingredientes.join("; ") || "ninguno"}\nPasos que ya hay: ${d.pasos.join(" ") || "ninguno"}\nNotas: ${d.notas || "ninguna"}\nRespeta lo que ya hay y complétalo. Ingredientes con cantidad delante y sin "de", por ejemplo "400 g garbanzos cocidos", "2 dientes ajo", "1 cda aceite de oliva", "Sal". De 3 a 6 pasos cortos.\nResponde solo con JSON: {"tipo": uno de ${Object.keys(TIPOS).join("|")}, "tiempo": minutos totales (número), "momentos": lista con "comida" y/o "cena", "ingredientes": [textos], "pasos": [textos]}`, { signal: ctl.signal, cache: false });
    if (bor !== este) return;
    const tx = l => arr(l).map(String).filter(Boolean); if (!tx(x?.ingredientes).length) throw { code: "invalid_json" };
    $("#e-i").value = tx(x.ingredientes).join("\n"); $("#e-p").value = tx(x.pasos).join("\n"); if (TIPOS[x.tipo]) $("#e-t").value = x.tipo; if (+x.tiempo) $("#e-m").value = Math.round(+x.tiempo);
    const mo = arr(x.momentos).filter(k => MOM[k]); if (mo.length && !d.id) { bor.momentos = mo; pintaMo(); }
    S.textContent = "Listo. Revísala antes de guardar.";
  } catch (e) { S.textContent = e.code === "cancelled" ? "" : ["not_granted", "sampling_disabled", "not_declared"].includes(e.code) ? "Claude no está disponible aquí. Puedes escribirla a mano." : e.code === "rate_limited" ? "Has llegado al límite de uso por ahora. Prueba más tarde." : "No ha salido bien. Prueba otra vez."; }
  finally { if (aiCtl === ctl) aiCtl = null; $("#ai").textContent = "Completar con Claude"; }
};

// Clics
document.addEventListener("click", e => {
  const b = e.target.closest("button,a"); if (!b) return; const x = b.dataset, r = rec(fichaId);
  if ("new" in x) edita();
  else if (x.edit) edita(rec(x.edit));
  else if (x.fav) { const z = rec(x.fav); if (z) guarda("recetas/" + z.id, "update", { fav: !z.fav }); }
  else if ("slot" in x) dialogoHueco(x.lun, +x.d, x.m);
  else if ("otra" in x) otra(x.lun, +x.d, x.m);
  else if ("lock" in x) { const h = hueco(x.lun, +x.d, x.m); ponHueco(x.lun, +x.d, x.m, { ...h, lock: !h.lock }); }
  else if (x.sem) { semana = mas(semana, +x.sem); pinta(); }
  else if (x.f) { if (x.f === "todo") filtro = { m: "", tipo: "", fav: false }; else if (x.f === "fav") filtro.fav = !filtro.fav; else filtro.m = filtro.m === x.f ? "" : x.f; pintaRecetas(); }
  else if (x.t) { filtro.tipo = filtro.tipo === x.t ? "" : x.t; pintaRecetas(); }
  else if (x.esc) { escala[r.id] = Math.max(1, (escala[r.id] || personas) + +x.esc); pintaFicha(); }
  else if (x.exdel) { e.preventDefault(); ponCompra({ extra: { [x.exdel]: { ...comp().extra[x.exdel], del: true } } }); }
  else if (b.closest("#segM")) { momento = x.m; elegida = null; pintaHoy(); }
  else if (b.id === "fRap" || b.id === "fFav") b.ariaPressed = b.ariaPressed !== "true";
  else if (b.id === "spin") gira();
  else if (b.id === "alMenu") { const z = rec(elegida), l = lunes(hoy()), d = idx(hoy()), a = hueco(l, d, momento); ponHueco(l, d, momento, { r: z.id, lock: true }); toast(`Hoy, ${momento}: ${z.nombre}.`, () => ponHueco(l, d, momento, a)); }
  else if (b.id === "gen") genera();
  else if (b.id === "clr") { const l = semana, a = copiaSem(l); ponSem(l, {}); toast("Semana vacía.", () => ponSem(l, a)); }
  else if (b.id === "cpMenu") copia(`Menú del ${corta(semana)} al ${corta(mas(semana, 6))}\n\n` + DIAS.map((n, d) => `${n}\n` + Object.keys(MOM).map(m => { const h = hueco(semana, d, m); return `  ${MOM[m]}: ${rec(h.r)?.nombre || h.txt || "–"}`; }).join("\n")).join("\n"), "Menú copiado. Pégalo en WhatsApp.");
  else if (b.id === "cpShop") { const c = comp(), ex = Object.values(c.extra || {}).filter(x => x && !x.del && !x.ok); copia([ex.length && "Además\n" + ex.map(x => "- " + x.t).join("\n"), ...listaCompra(semana).map(([s, l]) => { const p = l.filter(o => !c.hechos?.[o.k]); return p.length && s + "\n" + p.map(o => `- ${May(o.n)}${o.q ? ": " + o.q : ""}`).join("\n"); })].filter(Boolean).join("\n\n"), "Lista copiada."); }
  else if (b.id === "pm" || b.id === "pp") { personas = Math.min(20, Math.max(1, personas + (b.id === "pp" ? 1 : -1))); pinta(); guarda("ajustes/casa", "set", { personas }); }
  else if (r && b.id === "fMenu") dialogoCuando(r);
  else if (r && b.id === "vale") guarda("recetas/" + r.id, "update", { sugerida: false });
  else if (r && b.id === "hecha") { const a = arr(r.hechas); if (a.includes(hoy())) return toast("Hoy ya la habéis apuntado."); guarda("recetas/" + r.id, "update", { hechas: [...a, hoy()].slice(-60) }); toast("Apuntada. Tardará más en volver a salir.", () => guarda("recetas/" + r.id, "update", { hechas: a })); }
  else if (r && b.id === "borra") { const { id, ...d } = r; guarda("recetas/" + id, "delete").then(ok => { if (!ok) return; location.hash = "recetas"; toast(`${r.nombre}, borrada.`, () => guarda("recetas/" + id, "set", d), () => tira(arr(d.fotos))); }); }
});
document.addEventListener("change", async e => {
  const t = e.target, x = t.dataset;
  if (x.buy) ponCompra({ hechos: { [x.buy]: t.checked } });
  else if (x.ex) ponCompra({ extra: { [x.ex]: { ...comp().extra[x.ex], ok: t.checked } } });
  else if (x.ing) tachados[fichaId][t.checked ? "add" : "delete"](+x.ing);
  else if (t.id === "ord") pintaRecetas();
  else if (t.id === "fFoto") { const id = fichaId, f = t.files[0]; if (!f) return; toast("Subiendo foto…"); const a = await sube(f); if (a && await guarda("recetas/" + id, "update", { fotos: [...arr(rec(id)?.fotos), a] })) toast("Foto añadida."); }
});
$("#q").oninput = pintaRecetas;
$("#xf").addEventListener("submit", e => { e.preventDefault(); const t = $("#xt").value.trim(); if (!t) return; $("#xt").value = ""; ponCompra({ extra: { ["e" + Date.now().toString(36)]: { t, ok: false } } }); });
addEventListener("hashchange", ruta);
addEventListener("claude:export", e => { if (vista === "recetas") e.detail.setRows("#grid", recetas.map(r => ({ Plato: r.nombre, Cuándo: arr(r.momentos).join(", "), Tipo: TIPOS[r.tipo] || "", Minutos: String(r.tiempo || ""), Ingredientes: arr(r.ingredientes).join("; "), Pasos: arr(r.pasos).join(" "), Notas: r.notas || "" }))); });

// Arranque
const aviso = t => { $("#state").hidden = !t; if (t) $("#stateT").textContent = t; };
async function arranca(prev) {
  ruta();
  const C = window.claude; if (!C?.use) return aviso("Abre la app desde Claude para ver vuestras recetas.");
  if (prev?.semana) semana = prev.semana;
  C.use("assets").then(a => { assets = a; if (vista === "ficha") pinta(); if (bor) pintaFo(); });
  C.use("sample").then(s => { sample = s; if (bor) $("#aiW").hidden = !s; });
  if (prev?.bor) { edita(null, prev.bor); }
  db = await C.use("db"); if (!db) return aviso("Inicia sesión en Claude para ver vuestras recetas.");
  let t = setTimeout(() => aviso("No se puede conectar ahora. En cuanto vuelva, aparecerán las recetas."), 10000);
  const mal = e => { clearTimeout(t); aviso(e.code === "revoked" ? "Se ha perdido el acceso a las recetas. Vuelve a abrir la app." : "No se han podido cargar los datos. Vuelve a abrir la app."); };
  const mapa = s => Object.fromEntries(s.docs.map(d => [d.id, d.data()]));
  db.collection("recetas").onSnapshot(s => { recetas = s.docs.map(d => ({ ...d.data(), id: d.id, nombre: String(d.data().nombre || "Sin nombre") })); if (!s.metadata.fromCache || recetas.length) lista = true; if (!s.metadata.fromCache) { clearTimeout(t); aviso(""); } pinta(); }, mal);
  db.collection("menus").onSnapshot(s => { menus = mapa(s); if (!s.metadata.fromCache) okM = true; pinta(); }, mal);
  db.collection("compra").onSnapshot(s => { compra = mapa(s); if (!s.metadata.fromCache) okC = true; pinta(); }, mal);
  db.doc("ajustes/casa").onSnapshot(s => { personas = +s.data()?.personas || personas; pinta(); }, mal);
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ semana, bor: bor && ed.open ? leeEd() : null }));
if (hot?.ready) hot.ready(arranca); else arranca(hot?.data);
}
