import { tiposTodos, nombreTipo, esBase, slugTipo, limpiar, errorPunto, buscarPuntos, contarPorTipo, estadoComprobado, msgPunto, waGenerico, iconoDe, sugerencias, zonasDe, agruparPorZona, fechaCorta, opcionesZona, MAX_FOTOS, MAX_B64 } from "./donde-util.js?v=6";
window.__MOD = true;
const $ = id => document.getElementById(id), DEMO = !!window.__DEMO;
const h = (t, a = {}, ...k) => { const e = document.createElement(t); for (const [x, v] of Object.entries(a)) x === "class" ? e.className = v : x === "html" ? e.innerHTML = v : x.startsWith("on") ? e[x] = v : e.setAttribute(x, v); e.append(...k.flat().filter(c => c != null && c !== false)); return e; };
const aviso = (m, nivel = "") => { $("aviso").textContent = m; $("aviso").className = nivel; $("aviso").hidden = !m; };
const U = "https://www.gstatic.com/firebasejs/10.12.2/", CACHE = "donde_cache_v1";

// ---- copia local: para poder consultar sin cobertura (sótanos, salas de máquinas…)
const leerCache = () => { if (DEMO) return null; try { const c = JSON.parse(localStorage.getItem(CACHE)); return c && c.pts ? c : null; } catch { return null; } };
const guardarCache = () => { if (!DEMO && online) try { localStorage.setItem(CACHE, JSON.stringify({ t: Date.now(), pts, ops, extra })); } catch { /* sin espacio: no pasa nada */ } };
const borrarCache = () => { try { localStorage.removeItem(CACHE); } catch { /* nada */ } idb.limpiar(); };

async function fb() {
  const [ap, au, da] = await Promise.all([import(U + "firebase-app.js"), import(U + "firebase-auth.js"), import(U + "firebase-database.js")]);
  const { firebaseConfig } = await import("./firebase-config.js?v=16");
  const app = ap.initializeApp(firebaseConfig), db = da.getDatabase(app), cred = await au.signInAnonymously(au.getAuth(app));
  const miembro = (await da.get(da.ref(db, "miembros/" + cred.user.uid))).exists();
  return { miembro, uid: cred.user.uid, me: localStorage.getItem("turnos_me"), ts: da.serverTimestamp,
    on: (p, cb) => da.onValue(da.ref(db, p), s => cb(s.val()), e => aviso("No se pudo leer: " + e.message)),
    get: p => da.get(da.ref(db, p)).then(x => x.val()),
    push: async (p, o) => (await da.push(da.ref(db, p), { ...o, t: da.serverTimestamp() })).key,
    upd: (p, o) => da.update(da.ref(db, p), o), set: (p, v) => da.set(da.ref(db, p), v), root: o => da.update(da.ref(db), o) };
}
function mem() { // modo demostración: todo en memoria, sin Firebase
  const dia = 864e5, d = { operarios: { u1: { nombre: "Ana (demo)" }, u2: { nombre: "Luis (demo)" } },
    puntos: {
      p1: { tipo: "fontaneria", zona: "P3", titulo: "Llave general de agua (demo)", donde: "Ala norte, pasillo técnico, detrás de la puerta gris junto al ascensor 2.", corta: "Baños y office de la planta", nota: "Avisar a Supervisión antes de cortar.", ref: "", autor: "u2", t: Date.now() - 90 * dia, okPor: "u2", okT: Date.now() - 60 * dia },
      p2: { tipo: "electricidad", zona: "S-1", titulo: "Cuadro general de planta 2 (demo)", donde: "Sala de cuadros, armario 3, junto a la escalera de servicio.", corta: "Alumbrado y tomas de la planta 2", autor: "u1", t: Date.now() - 30 * dia },
      p3: { tipo: "gasesmed", zona: "P1", titulo: "Válvula de zona de oxígeno (demo)", donde: "Caja de válvulas en el control de enfermería.", corta: "Oxígeno de las habitaciones 101-110", nota: "Solo con autorización. Avisar antes de cortar.", autor: "u2", t: Date.now() - 400 * dia, okPor: "u2", okT: Date.now() - 400 * dia },
      p4: { tipo: "fontaneria", zona: "S-1", titulo: "Llave general del edificio (demo)", donde: "Sala de bombas, a la derecha de la entrada.", corta: "Todo el edificio", autor: "u2", t: Date.now() - 20 * dia, okPor: "u1", okT: Date.now() - 2 * dia },
    }, config: { donde: { tipos: { climatizacion: "Climatización" } } }, fotos: {} }, L = [];
  window.__DEMO_AJUSTE?.(d); // las pruebas pueden cambiar los datos de demostración
  const val = p => p.split("/").reduce((o, k) => o?.[k], d);
  const poner = (p, v) => { const ks = p.split("/"), u = ks.pop(), o = ks.reduce((a, k) => a[k] ??= {}, d); v === null || v === undefined ? delete o[u] : o[u] = v; };
  const avisar = () => L.forEach(([p, cb]) => cb(val(p) ?? null));
  return { miembro: true, uid: "demo", me: "u1", ts: () => Date.now(),
    on: (p, cb) => { L.push([p, cb]); cb(val(p) ?? null); },
    get: p => Promise.resolve(val(p) ?? null),
    push: (p, o) => { const k = "k" + Date.now() + "_" + (mem.n = (mem.n || 0) + 1); poner(p + "/" + k, { ...o, t: Date.now() }); avisar(); return Promise.resolve(k); },
    upd: (p, o) => { for (const [k, v] of Object.entries(o)) poner(p + "/" + k, v); avisar(); return Promise.resolve(); },
    set: (p, v) => { poner(p, v); avisar(); return Promise.resolve(); },
    root: o => { for (const [k, v] of Object.entries(o)) poner(k, v); avisar(); return Promise.resolve(); } };
}

// ---- fotos: copia en el móvil (IndexedDB) para verlas también sin cobertura
const idb = (() => {
  let db;
  const abrir = () => db ??= new Promise((ok, no) => { if (!window.indexedDB) return no(new Error("sin IndexedDB")); const r = indexedDB.open("donde-fotos", 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const op = (modo, f) => abrir().then(d => new Promise((ok, no) => { const t = d.transaction("f", modo), q = f(t.objectStore("f")); t.oncomplete = () => ok(q?.result); t.onerror = () => no(t.error); })).catch(() => undefined);
  return { leer: id => op("readonly", s => s.get(id)), guardar: (id, v) => op("readwrite", s => s.put(v, id)), borrar: id => op("readwrite", s => s.delete(id)), limpiar: () => op("readwrite", s => s.clear()) };
})();
// Reduce la foto del móvil (varios MB) a unos 60-100 KB para que se guarde y cargue rápido.
async function redimensionar(file) {
  const img = (window.createImageBitmap && await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => null))
    || await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("No se pudo leer la foto.")); i.src = URL.createObjectURL(file); });
  for (const [lado, q] of [[900, .62], [900, .5], [800, .45], [640, .45], [480, .4]]) {
    const k = Math.min(1, lado / Math.max(img.width, img.height)), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const d = c.toDataURL("image/jpeg", q);
    if (d.length <= MAX_B64) return d;
  }
  throw new Error("La foto es demasiado grande.");
}

let A = null, online = false, me = null, ops = {}, pts = {}, extra = {}, tipo = null, zona = "", q = "", verBajas = false, editando = null, fTipo = "electricidad", abierta = new Set(), fotosMem = {}, fotosV = {}, sinFoto = new Set(), pidiendo = new Set(), visorId = null, fotoDestino = null, tp = 0, precargando = false, fPend = [], fExist = 0;
const FORM = "__form", redim = f => (window.__REDIM || redimensionar)(f);
const nom = id => ops[id]?.nombre || id || "?";
const sinPermiso = e => alert(/permission/i.test(e?.message || "") ? "No se pudo guardar: faltan las reglas de Firebase para «Dónde está». Avisa a quien administra la app." : "No se pudo guardar: " + (e?.message || e));
const puedeEscribir = () => { if (online && me) return true; alert(online ? "Entra primero en Turnos y elige tu nombre." : "Sin conexión: ahora solo puedes consultar."); return false; };
const clase = id => "t-" + (esBase(id) ? id : "extra");
const CAMPOS = { zona: "fZona", titulo: "fTit", donde: "fDonde", corta: "fCorta", nota: "fNota", ref: "fRef" };

// ---- navegación: el botón «atrás» del móvil vuelve a los botones grandes
const irA = id => { const nuevo = id || ""; if (decodeURIComponent((window.location?.hash || "").slice(1)) !== nuevo && window.location) window.location.hash = nuevo; else desdeHash(); };
function desdeHash() {
  const id = decodeURIComponent((window.location?.hash || "").slice(1));
  tipo = id && tiposTodos(extra).some(t => t.id === id) ? id : null; zona = ""; q = $("q").value = ""; pintar();
}

// ---- pantalla
function tarjeta(id, p, tipos) {
  const ok = estadoComprobado(p), abre = abierta.has(id), acc = [], n = p.nfotos || 0, fl = fotosMem[id];
  if (n && !fl && !sinFoto.has(id)) pedirFotos(id);
  if (abre) {
    if (online && me) acc.push(h("button", { onclick: () => comprobar(id) }, "✓ Sigue así"), h("button", { onclick: () => abrirForm(id) }, "Editar"));
    acc.push(h("button", { onclick: () => compartir(p, tipos) }, "Compartir"));
    if (online && me && n < MAX_FOTOS) acc.push(h("button", { onclick: () => elegirFoto(id) }, "📷 Añadir foto"), h("small", {}, "Solo el cuadro o la llave y su entorno: sin personas, pacientes ni documentos."));
    if (online && me) acc.push(h("button", { class: "f", onclick: () => baja(id, p) }, p.baja ? "↩ Reactivar" : "Ya no existe"));
  }
  const meta = [p.ref && "Mansis: " + p.ref, "Añadido por " + nom(p.autor), p.baja && "DADO DE BAJA"].filter(Boolean).join(" · ");
  return h("div", { class: "pt " + clase(p.tipo) + (p.baja ? " oc" : "") },
    n ? h("button", { class: "foto", "aria-label": `Ver ${n} foto${n > 1 ? "s" : ""}`, onclick: () => abrirVisor(id) }, fl?.[0] ? h("img", { src: fl[0].d, alt: "" }) : "📷 " + n, n > 1 ? h("span", { class: "fn" }, "+" + (n - 1)) : null) : null,
    h("b", { class: "pt-n" }, p.titulo),
    tipo && !q.trim() ? null : h("span", { class: "pt-tipo" }, h("span", { class: "ic", html: iconoDe(p.tipo) }), nombreTipo(tipos, p.tipo)),
    h("p", { class: "pt-donde" }, "📍 " + p.donde),
    p.corta ? h("p", { class: "pt-corta" }, h("b", {}, p.tipo === "electricidad" ? "Alimenta: " : "Corta: "), p.corta) : null,
    p.nota ? h("p", { class: "pt-ojo" }, "⚠ " + p.nota) : null,
    h("div", { class: "pt-ok " + ok.nivel }, ok.texto + (p.okPor ? " · " + nom(p.okPor) : "")),
    h("div", { class: "pt-pie" }, h("span", { class: "pt-meta" }, meta), h("button", { class: "mas", onclick: () => { abre ? abierta.delete(id) : abierta.add(id); pintar(); } }, abre ? "Cerrar" : "⋯ Más")),
    acc.length ? h("div", { class: "acc" }, ...acc) : null);
}
function pintar() {
  const tipos = tiposTodos(extra), cnt = contarPorTipo(pts, verBajas), busca = q.trim() !== "", enLista = !!tipo || busca;
  $("inicio").hidden = enLista; $("detalle").hidden = !tipo || busca;
  $("nuevoTipo").hidden = !(online && me);
  $("nuevo").hidden = !(online && me) || !$("form").hidden;
  if (!enLista) {
    $("tiles").replaceChildren(...tipos.map(t => h("button", { class: "tile " + clase(t.id) + (esBase(t.id) ? "" : " wide"), onclick: () => irA(t.id) },
      h("span", { class: "ic", html: iconoDe(t.id) }), h("span", {}, t.nombre), h("small", {}, `${cnt[t.id] || 0} ${cnt[t.id] === 1 ? "punto" : "puntos"}`))));
    $("lista").replaceChildren(); $("verbajas").hidden = true; return;
  }
  if (tipo && !busca) {
    $("cabtipo").className = "cabtipo " + clase(tipo);
    $("cabtipo").replaceChildren(h("button", { class: "volver", onclick: () => irA(null) }, "‹ Volver"), h("span", { class: "ic", html: iconoDe(tipo) }), h("b", {}, nombreTipo(tipos, tipo)));
    const zs = zonasDe(pts, tipo, verBajas), chip = (z, txt) => h("button", { class: zona === z ? "on" : "", onclick: () => { zona = z; pintar(); } }, txt);
    $("zonas").hidden = zs.length < 2; $("zonas").replaceChildren(chip("", "Todas"), ...zs.map(z => chip(z, z)));
  }
  const res = buscarPuntos(pts, { q, tipo: busca ? "todo" : tipo, zona: busca ? "" : zona, verBajas, tipos });
  const hayAlgo = buscarPuntos(pts, { tipo: busca ? "todo" : tipo, verBajas }).length > 0;
  $("lista").replaceChildren(...(res.length ? agruparPorZona(res).flatMap(g => [h("h3", { class: "zona" }, g.zona ? "🏢 " + g.zona : "Sin zona"), ...g.items.map(([id, p]) => tarjeta(id, p, tipos))])
    : [h("p", { class: "vacio" }, hayAlgo ? "Nada coincide con la búsqueda." : online && me ? "Todavía no hay puntos aquí. Añade el primero con «＋ Añadir»." : "Todavía no hay puntos aquí.")]));
  const nb = Object.values(pts).filter(p => p && p.baja).length;
  $("verbajas").hidden = !nb; $("verbajas").textContent = verBajas ? "Ocultar los dados de baja" : `Ver también los dados de baja (${nb})`;
}

// ---- fotos
const repintar = () => { clearTimeout(tp); tp = setTimeout(() => { pintar(); if (visorId) pintarVisor(); }, 60); };
async function pedirFotos(id) {
  if (pidiendo.has(id) || fotosMem[id] || sinFoto.has(id)) return;
  pidiendo.add(id);
  try {
    const v = pts[id]?.fotosT || 0, c = await idb.leer(id);
    if (c && c.v === v) { fotosMem[id] = c.lista; fotosV[id] = v; }
    else if (online) {
      const o = (await A.get("fotos/" + id)) || {};
      const lista = Object.entries(o).map(([fid, x]) => ({ fid, d: x.d, t: x.t || 0 })).sort((a, b) => a.t - b.t || a.fid.localeCompare(b.fid));
      fotosMem[id] = lista; fotosV[id] = v; await idb.guardar(id, { v, lista });
    } else if (c) { fotosMem[id] = c.lista; fotosV[id] = c.v; } // sin conexión: la copia que haya, aunque no sea la última
  } catch { /* se queda sin foto por ahora */ }
  pidiendo.delete(id); if (!fotosMem[id]) sinFoto.add(id); repintar();
}
// Con cobertura (y sin gastar datos móviles) se bajan todas las fotos, para tenerlas luego sin conexión.
function precargar() {
  if (precargando || !online || navigator.connection?.saveData || navigator.connection?.type === "cellular") return;
  precargando = true;
  (async () => { try { for (const [id, p] of Object.entries(pts)) if (p?.nfotos && !fotosMem[id]) { await pedirFotos(id); await new Promise(r => setTimeout(r, 150)); } } finally { precargando = false; } })();
}
function pintarVisor() {
  const id = visorId; if (!id) return; const p = pts[id] || {}, fl = fotosMem[id];
  $("vtit").textContent = p.titulo || "";
  $("vfotos").replaceChildren(...(fl ? (fl.length ? fl.map(f => h("div", { class: "vf" }, h("img", { src: f.d, alt: "Foto de " + (p.titulo || "") }), online && me ? h("button", { onclick: () => quitarFoto(id, f.fid) }, "Quitar esta foto") : null))
    : [h("p", { class: "vacio" }, "Sin fotos.")]) : [h("p", { class: "vacio" }, sinFoto.has(id) ? "Esta foto no está guardada en el móvil: hace falta conexión." : "Cargando…")]));
}
async function abrirVisor(id) { visorId = id; $("visor").hidden = false; document.body.style.overflow = "hidden"; pintarVisor(); await pedirFotos(id); pintarVisor(); }
function cerrarVisor() { visorId = null; $("visor").hidden = true; document.body.style.overflow = ""; }
const elegirFoto = id => { if (!puedeEscribir()) return; fotoDestino = id; $("fFoto").click(); };
// Sube varias fotos ya reducidas a un punto (como mucho 3 en total) en una sola escritura.
async function subirDatos(id, datas) {
  const cur = (await A.get("fotos/" + id)) || {}, n = Object.keys(cur).length, lote = datas.slice(0, Math.max(0, MAX_FOTOS - n));
  if (!lote.length) return 0;
  const up = {};
  lote.forEach((d, i) => { up["fotos/" + id + "/f" + Date.now().toString(36) + String(i).padStart(2, "0") + Math.random().toString(36).slice(2, 6)] = { d, t: A.ts(), por: me }; }); // el número mantiene el orden en que se eligieron
  up["puntos/" + id + "/nfotos"] = n + lote.length; up["puntos/" + id + "/fotosT"] = Date.now();
  await A.root(up); delete fotosMem[id]; sinFoto.delete(id); await idb.borrar(id);
  return lote.length;
}
async function subir(id, file) {
  if (!id || !file || !puedeEscribir()) return;
  try {
    aviso("Subiendo la foto…", "info");
    const n = await subirDatos(id, [await redim(file)]); aviso("");
    if (!n) alert("Ya hay " + MAX_FOTOS + " fotos. Quita una antes de añadir otra.");
  } catch (e) { aviso(""); /permission/i.test(e?.message || "") ? sinPermiso(e) : alert("No se pudo subir la foto: " + (e?.message || e)); }
}
// Fotos elegidas en el formulario: se preparan al momento (para verlas) y se suben al pulsar Guardar.
const hueco = () => MAX_FOTOS - fExist - fPend.length;
function pintarFormFotos() {
  $("fFotos").replaceChildren(...fPend.map((d, i) => h("div", { class: "fmini" }, h("img", { src: d, alt: "Foto " + (i + 1) }), h("button", { "aria-label": "Quitar esta foto", onclick: () => { fPend.splice(i, 1); pintarFormFotos(); } }, "✕"))));
  $("fFotoBtn").hidden = hueco() <= 0;
  $("fFotoAyuda").textContent = (fExist ? `Este punto ya tiene ${fExist} foto${fExist > 1 ? "s" : ""}. ` : "") + (hueco() > 0 ? "Solo el cuadro o la llave y su entorno: sin personas, pacientes ni documentos." : "Ya no caben más fotos (máximo " + MAX_FOTOS + ").");
}
async function anadirPend(file) {
  if (!file || hueco() <= 0) return;
  try { aviso("Preparando la foto…", "info"); fPend.push(await redim(file)); aviso(""); pintarFormFotos(); }
  catch (e) { aviso(""); alert("No se pudo usar la foto: " + (e?.message || e)); }
}
async function quitarFoto(id, fid) {
  if (!puedeEscribir() || !confirm("¿Quitar esta foto?")) return;
  try {
    const cur = (await A.get("fotos/" + id)) || {};
    await A.root({ ["fotos/" + id + "/" + fid]: null, ["puntos/" + id + "/nfotos"]: Math.max(0, Object.keys(cur).length - 1), ["puntos/" + id + "/fotosT"]: Date.now() });
    delete fotosMem[id]; sinFoto.delete(id); await idb.borrar(id);
  } catch (e) { sinPermiso(e); }
}

// ---- formulario
function pintarFormTipos() {
  $("fTipos").replaceChildren(...tiposTodos(extra).map(t => h("button", { class: "ftile " + clase(t.id) + (fTipo === t.id ? " on" : ""), onclick: () => { fTipo = t.id; pintarFormTipos(); } }, h("span", { class: "ic", html: iconoDe(t.id) }), t.nombre)));
  $("fSug").replaceChildren(...sugerencias(fTipo).map(s => h("button", { onclick: () => { $("fTit").value = s; } }, s)));
}
function pintarPlantas() {
  const v = $("fZona").value;
  $("fPlantas").replaceChildren(...opcionesZona(v).map(z => h("button", { class: v === z ? "on" : "", onclick: () => { $("fZona").value = z; pintarPlantas(); } }, z)));
}
function abrirForm(id) {
  if (!puedeEscribir()) return;
  editando = id || null; const p = id ? pts[id] || {} : {}; fTipo = p.tipo || tipo || "electricidad";
  for (const [k, el] of Object.entries(CAMPOS)) $(el).value = p[k] || "";
  if (!id && zona) $("fZona").value = zona; // si estabas viendo una planta, ya sale elegida
  pintarPlantas(); fPend = []; fExist = id ? p.nfotos || 0 : 0; pintarFormFotos();
  $("fMasBox").hidden = !(p.nota || p.ref); $("ftit").textContent = id ? "Editar punto" : "Nuevo punto";
  pintarFormTipos(); $("vista").hidden = true; $("form").hidden = false; $("nuevo").hidden = true; window.scrollTo?.(0, 0);
}
function cerrarForm() { $("form").hidden = true; $("vista").hidden = false; editando = null; pintar(); }
async function guardar() {
  const o = limpiar({ tipo: fTipo, ...Object.fromEntries(Object.entries(CAMPOS).map(([k, el]) => [k, $(el).value])) });
  const err = errorPunto(o); if (err) return alert(err);
  if (!puedeEscribir()) return;
  let id = editando;
  try {
    if (editando) await A.upd("puntos/" + editando, { ...o, mod: A.ts() });
    else id = await A.push("puntos", { ...Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null)), okPor: me, okT: A.ts(), autor: me });
  } catch (e) { return sinPermiso(e); }
  if (fPend.length) {
    try { aviso("Subiendo las fotos…", "info"); await subirDatos(id, fPend); aviso(""); }
    catch (e) { aviso(""); alert("El punto se ha guardado, pero las fotos no se han podido subir" + (/permission/i.test(e?.message || "") ? " (faltan las reglas de Firebase para las fotos)" : "") + ". Puedes añadirlas desde «⋯ Más» en el punto."); }
  }
  cerrarForm(); irA(o.tipo);
}
const comprobar = id => { if (confirm("¿Has comprobado en el sitio que sigue como pone aquí?")) Promise.resolve(A.upd("puntos/" + id, { okPor: me, okT: A.ts() })).catch(sinPermiso); };
const baja = (id, p) => { if (confirm(p.baja ? "¿Reactivar este punto?" : "¿Marcar este punto como que ya no existe o ya no es válido? Se puede reactivar.")) Promise.resolve(A.upd("puntos/" + id, { baja: p.baja ? null : true })).catch(sinPermiso); };
const compartir = (p, tipos) => window.open(waGenerico(msgPunto(p, nombreTipo(tipos, p.tipo))), "_blank", "noopener");
function nuevoTipo() {
  if (!puedeEscribir()) return;
  const n = (prompt("Nombre del nuevo suministro (ej.: Climatización, Vapor, Contra incendios):") || "").trim();
  if (!n) return;
  if (n.length < 2 || n.length > 30) return alert("El nombre debe tener entre 2 y 30 caracteres.");
  const id = slugTipo(n);
  if (!id) return alert("Usa letras o números en el nombre.");
  if (tiposTodos(extra).some(t => t.id === id)) return alert("Ese suministro ya existe.");
  Promise.resolve(A.set("config/donde/tipos/" + id, n)).then(() => irA(id)).catch(sinPermiso);
}

// ---- arranque: primero la copia local (instantáneo), luego Firebase
function conectar(a) {
  A = a; me = a.me;
  if (!a.miembro) { borrarCache(); aviso("Para entrar, primero abre Turnos y escribe el código del equipo."); $("app").hidden = true; return; }
  online = true; $("app").hidden = false; aviso(me ? "" : "Entra primero en Turnos y elige tu nombre para poder añadir o comprobar puntos.", me ? "" : "info");
  A.on("operarios", v => { ops = v || {}; guardarCache(); pintar(); });
  sinFoto.clear();
  A.on("puntos", v => {
    pts = v || {};
    for (const id of Object.keys(fotosV)) if ((pts[id]?.fotosT || 0) !== fotosV[id]) { delete fotosMem[id]; delete fotosV[id]; sinFoto.delete(id); idb.borrar(id); } // alguien cambió las fotos
    guardarCache(); pintar(); precargar();
  });
  A.on("config/donde/tipos", v => { extra = v || {}; guardarCache(); desdeHash(); });
}
async function iniciar() {
  $("nuevo").onclick = () => abrirForm(); $("nuevoTipo").onclick = nuevoTipo; $("fS").onclick = guardar; $("fK").onclick = cerrarForm;
  $("fMas").onclick = () => { $("fMasBox").hidden = !$("fMasBox").hidden; };
  $("q").oninput = () => { q = $("q").value; pintar(); };
  $("verbajas").onclick = () => { verBajas = !verBajas; pintar(); };
  $("fFoto").onchange = e => { const f = e.target.files[0]; e.target.value = ""; fotoDestino === FORM ? anadirPend(f) : subir(fotoDestino, f); };
  $("fFotoBtn").onclick = () => { if (puedeEscribir()) { fotoDestino = FORM; $("fFoto").click(); } };
  $("vcerrar").onclick = cerrarVisor; document.addEventListener?.("keydown", e => { if (e.key === "Escape" && visorId) cerrarVisor(); });
  window.addEventListener?.("hashchange", desdeHash);
  const c = leerCache();
  if (c) { pts = c.pts || {}; ops = c.ops || {}; extra = c.extra || {}; $("app").hidden = false; desdeHash(); aviso("Mostrando los datos guardados el " + fechaCorta(c.t) + " · conectando…", "info"); }
  const quiere = DEMO ? Promise.resolve(mem()) : fb();
  const r = await Promise.race([quiere.then(a => ({ a }), e => ({ e })), new Promise(ok => setTimeout(() => ok({ tarde: true }), window.__ESPERA ?? 6000))]);
  if (r.a) return conectar(r.a);
  const sinRed = c ? "Sin conexión: mostrando los datos guardados el " + fechaCorta(c.t) + ". Solo consulta." : "";
  if (r.tarde) { // la conexión va lenta: seguimos con lo guardado y entramos cuando llegue
    if (!c) aviso("Conectando…", "info"); else aviso(sinRed, "");
    quiere.then(conectar).catch(() => { if (!c) { aviso("No se pudo conectar. Revisa la cobertura e inténtalo de nuevo."); $("app").hidden = true; } });
    return;
  }
  if (c) aviso(sinRed); else { aviso("No se pudo conectar con Firebase: " + (r.e?.message || "sin conexión") + ". Sin conexión no hay datos guardados todavía."); $("app").hidden = true; }
}
iniciar();
