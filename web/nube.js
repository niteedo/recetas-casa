/* Versión web: sustituye el almacén de Claude por Firebase (acceso con contraseña y datos compartidos).
   Expone window.claude.use("db" | "assets"), que es lo único que app.js necesita. */
(() => {
  const CK = "recetas-firebase", $ = s => document.querySelector(s);
  if (location.hash === "#reset-firebase") { try { localStorage.removeItem(CK); } catch {} location.hash = ""; }
  const config = () => {
    if (window.RECETAS_FIREBASE?.apiKey) return window.RECETAS_FIREBASE;
    try { return JSON.parse(localStorage.getItem(CK)); } catch { return null; }
  };
  const lee = t => { const o = {}; for (const m of t.matchAll(/["']?(apiKey|authDomain|projectId|storageBucket|messagingSenderId|appId)["']?\s*:\s*["']([^"']+)["']/g)) o[m[1]] = m[2]; return o.apiKey && o.projectId && o.appId ? o : null; };

  function puerta(html) {
    let g = $("#puerta");
    if (!g) { g = document.createElement("div"); g.id = "puerta"; document.body.append(g); }
    g.innerHTML = `<form class="stk" novalidate><h1>Recetas de casa</h1>${html}<p class="err" role="alert"></p></form>`;
    return g;
  }
  const pideConfig = () => new Promise(ok => {
    const g = puerta(`<p>Pega la configuración de Firebase (Configuración del proyecto, Tus apps). Solo hace falta una vez.</p><textarea class="in" id="p-c" rows="8" autocapitalize="off" spellcheck="false" aria-label="Configuración de Firebase" placeholder="const firebaseConfig = { … }"></textarea><button class="btn y">Guardar y seguir</button>`);
    g.firstChild.onsubmit = e => { e.preventDefault(); const c = lee($("#p-c").value); if (!c) { g.querySelector(".err").textContent = "Falta apiKey, projectId o appId. Copia el bloque entero."; return; } try { localStorage.setItem(CK, JSON.stringify(c)); } catch {} ok(c); };
  });
  const fallo = e => /credential|password|user-not-found|login/.test(e.code) ? "Correo o contraseña incorrectos." : /invalid-email/.test(e.code) ? "Ese correo no es válido." : /too-many/.test(e.code) ? "Demasiados intentos. Espera unos minutos." : /network/.test(e.code) ? "Sin conexión. Para entrar la primera vez hace falta internet." : `No se ha podido entrar (${e.code || "error"}).`;
  const pideClave = auth => new Promise(ok => {
    const g = puerta(`<p>Entra con el correo y la contraseña de casa. Solo la primera vez en cada móvil.</p><div class="fld"><label for="p-m">Correo</label><input class="in" id="p-m" type="email" autocomplete="username" autocapitalize="off"></div><div class="fld"><label for="p-p">Contraseña</label><input class="in" id="p-p" type="password" autocomplete="current-password"></div><button class="btn y">Entrar</button>`);
    g.firstChild.onsubmit = async e => {
      e.preventDefault(); const b = g.querySelector("button"), er = g.querySelector(".err"); er.textContent = ""; b.disabled = true;
      try { await auth.signInWithEmailAndPassword($("#p-m").value.trim(), $("#p-p").value); ok(); } catch (x) { er.textContent = fallo(x); b.disabled = false; }
    };
  });

  const cod = e => ({ code: { "permission-denied": "invalid_argument", "resource-exhausted": "quota_exceeded" }[e.code] || "unavailable", message: e.message });
  // Sin red, Firestore guarda el cambio en el móvil y lo sube después: no hay que quedarse esperando.
  const escribe = p => Promise.race([p.catch(e => { throw cod(e); }), new Promise(r => setTimeout(r, navigator.onLine ? 6000 : 0))]);
  const META = { includeMetadataChanges: true };
  const doc = d => ({
    set: x => escribe(d.set(x)), update: x => escribe(d.set(x, { merge: true })), delete: () => escribe(d.delete()),
    onSnapshot: (f, m) => d.onSnapshot(META, f, e => m?.(cod(e)))
  });
  let fs;
  const nube = (async () => {
    const c = config()?.apiKey ? config() : await pideConfig();
    firebase.initializeApp(c); fs = firebase.firestore(); const auth = firebase.auth();
    if (window.RECETAS_EMU && location.hostname === "localhost") { fs.useEmulator("localhost", 8180); auth.useEmulator("http://localhost:9199", { disableWarnings: true }); }
    try { await fs.enablePersistence({ synchronizeTabs: true }); } catch {}
    const u = await new Promise(r => { const f = auth.onAuthStateChanged(x => { f(); r(x); }); });
    if (!u) await pideClave(auth);
    $("#puerta")?.remove(); pie(auth);
    return { doc: p => doc(fs.doc(p)), collection: p => ({ onSnapshot: (f, m) => fs.collection(p).onSnapshot(META, f, e => m?.(cod(e))) }) };
  })();
  nube.then(() => fs.collection("recetas").onSnapshot(META, s => { if (!s.metadata.fromCache) ofrece(s.empty); }, () => {}));

  // Primera vez: cargar las recetas de la lista
  function ofrece(vacio) {
    let d = $("#carga"); if (!vacio) return d?.remove(); if (d) return;
    d = document.createElement("div"); d.id = "carga"; d.innerHTML = `<div class="w row"><p>El recetario está vacío.</p><button class="btn t">Cargar nuestras recetas</button></div>`;
    $("main").before(d);
    d.querySelector("button").onclick = async e => {
      e.target.disabled = true; e.target.textContent = "Cargando…";
      try { const l = await (await fetch("semilla.json")).json(), b = fs.batch(); for (const [id, r] of Object.entries(l)) b.set(fs.doc("recetas/" + id), r); await b.commit(); }
      catch { e.target.disabled = false; e.target.textContent = "No ha salido. Probar otra vez"; }
    };
  }
  function pie(auth) {
    const f = document.createElement("footer"); f.className = "w"; f.innerHTML = `<button class="btn">Cerrar sesión</button>`;
    f.firstChild.onclick = async () => { await auth.signOut(); location.reload(); }; $("#v-hoy").append(f);
  }

  // Fotos propias: cada una es un documento de Firestore (el almacén de archivos de Firebase pide tarjeta)
  const urls = new Map();
  const trae = id => { if (!urls.has(id)) urls.set(id, fs.doc("fotos/" + id).get().then(s => { if (!s.exists) throw 0; return URL.createObjectURL(new Blob([s.data().b.toUint8Array()], { type: "image/jpeg" })); }).catch(() => { urls.delete(id); return ""; })); return urls.get(id); };
  const VACIA = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
  window.urlFoto = id => VACIA + "#" + id;
  const llena = r => r.querySelectorAll?.(`img[src^="${VACIA}#"]`).forEach(async i => { const u = await trae(i.getAttribute("src").split("#")[1]); if (u) i.src = u; });
  new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => n.parentNode && llena(n.parentNode)))).observe(document.body, { childList: true, subtree: true });
  async function encoge(b) {
    if (b.size < 7e5) return b;
    const i = await createImageBitmap(b), k = Math.min(1, 1200 / Math.max(i.width, i.height)), c = document.createElement("canvas"); c.width = i.width * k; c.height = i.height * k;
    c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); return new Promise(r => c.toBlob(r, "image/jpeg", .75));
  }
  const fotos = {
    upload: async b => { b = await encoge(b); const id = "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); await escribe(fs.doc("fotos/" + id).set({ b: firebase.firestore.Blob.fromUint8Array(new Uint8Array(await b.arrayBuffer())), t: Date.now() })); return { id }; },
    delete: id => escribe(fs.doc("fotos/" + id).delete())
  };
  window.claude = { use: async k => k === "db" ? nube : k === "assets" ? (await nube, fotos) : null };
  if ("serviceWorker" in navigator && window.isSecureContext) navigator.serviceWorker.register("sw.js");
})();
