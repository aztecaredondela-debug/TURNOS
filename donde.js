import { LIM, tiposTodos, nombreTipo, slugTipo, limpiar, errorPunto, buscarPuntos, contarPorTipo, estadoComprobado, msgPunto, waGenerico } from "./donde-util.js";
window.__MOD = true;
const $ = id => document.getElementById(id), DEMO = !!window.__DEMO;
const h = (t, a = {}, ...k) => { const e = document.createElement(t); for (const [x, v] of Object.entries(a)) x === "class" ? e.className = v : x.startsWith("on") ? e[x] = v : e.setAttribute(x, v); e.append(...k.flat().filter(c => c != null && c !== false)); return e; };
const aviso = m => { $("aviso").textContent = m; $("aviso").hidden = !m; };
const U = "https://www.gstatic.com/firebasejs/10.12.2/";

async function fb() {
  const [ap, au, da] = await Promise.all([import(U + "firebase-app.js"), import(U + "firebase-auth.js"), import(U + "firebase-database.js")]);
  const { firebaseConfig } = await import("./firebase-config.js?v=16");
  const app = ap.initializeApp(firebaseConfig), db = da.getDatabase(app), cred = await au.signInAnonymously(au.getAuth(app));
  const miembro = (await da.get(da.ref(db, "miembros/" + cred.user.uid))).exists();
  return { miembro, uid: cred.user.uid, me: localStorage.getItem("turnos_me"), ts: da.serverTimestamp,
    on: (p, cb) => da.onValue(da.ref(db, p), s => cb(s.val()), e => aviso("No se pudo leer: " + e.message)),
    push: (p, o) => da.push(da.ref(db, p), { ...o, t: da.serverTimestamp() }),
    upd: (p, o) => da.update(da.ref(db, p), o), set: (p, v) => da.set(da.ref(db, p), v) };
}
function mem() { // modo demostración: todo en memoria, sin Firebase
  const dia = 864e5, d = { operarios: { u1: { nombre: "Ana (demo)" }, u2: { nombre: "Luis (demo)" } },
    puntos: {
      p1: { tipo: "fontaneria", zona: "Planta 3 · ala norte", titulo: "Válvula general de agua (demo)", donde: "Pasillo técnico, detrás de la puerta gris junto al ascensor 2.", corta: "Baños y office de la planta", nota: "Avisar a Supervisión antes de cortar.", ref: "", autor: "u2", t: Date.now() - 90 * dia, okPor: "u2", okT: Date.now() - 60 * dia },
      p2: { tipo: "electricidad", zona: "Sótano -1", titulo: "Cuadro general de planta 2 (demo)", donde: "Sala de cuadros, armario 3, junto a la escalera de servicio.", corta: "Alumbrado y tomas de la planta 2", autor: "u1", t: Date.now() - 30 * dia },
      p3: { tipo: "gasesmed", zona: "Planta 1", titulo: "Válvula de zona de oxígeno (demo)", donde: "Caja de válvulas en el control de enfermería.", corta: "Oxígeno de las habitaciones 101-110", nota: "Solo con autorización. Avisar antes de cortar.", autor: "u2", t: Date.now() - 400 * dia, okPor: "u2", okT: Date.now() - 400 * dia },
    }, "config/donde/tipos": { climatizacion: "Climatización" } }, L = {};
  const em = p => (L[p] || []).forEach(f => f(d[p]));
  return { miembro: true, uid: "demo", me: "u1", ts: () => Date.now(),
    on: (p, cb) => { (L[p] = L[p] || []).push(cb); cb(d[p]); },
    push: (p, o) => { (d[p] = d[p] || {})["k" + Date.now() + "_" + (mem.n = (mem.n || 0) + 1)] = { ...o, t: Date.now() }; em(p); return Promise.resolve(); },
    upd: (p, o) => { const [a, b] = p.split("/"), x = d[a][b]; for (const [k, v] of Object.entries(o)) v === null ? delete x[k] : x[k] = v; em(a); return Promise.resolve(); },
    set: (p, v) => { const G = "config/donde/tipos"; (d[G] = d[G] || {})[p.slice(G.length + 1)] = v; em(G); return Promise.resolve(); } };
}

let errFb = "", A;
try { A = DEMO ? mem() : await fb(); } catch (e) { errFb = "No se pudo conectar con Firebase: " + e.message; A = { miembro: false, uid: "", me: null, ts: () => 0, on() {}, push: async () => {}, upd: async () => {}, set: async () => {} }; }
let ops = {}, pts = {}, extra = {}, tipo = "todo", q = "", verBajas = false, editando = null;
const me = A.me, nom = id => ops[id]?.nombre || id || "?";
const sinPermiso = e => alert(/permission/i.test(e?.message || "") ? "No se pudo guardar: faltan las reglas de Firebase para «Dónde está». Avisa a quien administra la app." : "No se pudo guardar: " + (e?.message || e));
const CAMPOS = { zona: "fZona", titulo: "fTit", donde: "fDonde", corta: "fCorta", nota: "fNota", ref: "fRef" };

function tarjeta(id, p, tipos) {
  const ok = estadoComprobado(p), tp = tipos.find(t => t.id === p.tipo), acc = [];
  if (me) acc.push(h("button", { onclick: () => comprobar(id) }, "✅ Sigue así"), h("button", { onclick: () => abrirForm(id) }, "✏️ Editar"));
  acc.push(h("button", { onclick: () => compartir(p, tipos) }, "📲 Compartir"));
  if (me) acc.push(h("button", { class: "f", onclick: () => baja(id, p) }, p.baja ? "↩️ Reactivar" : "🗑️ Ya no existe"));
  return h("div", { class: "card" + (p.baja ? " oc" : "") },
    h("div", { class: "cab" }, h("b", {}, p.titulo), h("span", { class: "u" }, (tp?.icono || "📍") + " " + (tp?.nombre || p.tipo))),
    p.zona ? h("small", {}, "🏢 " + p.zona) : null,
    h("p", {}, "📍 " + p.donde),
    p.corta ? h("p", {}, "🔌 Corta o alimenta: " + p.corta) : null,
    p.nota ? h("p", { class: "ojo" }, "⚠️ " + p.nota) : null,
    p.ref ? h("small", {}, "Mansis: " + p.ref) : null,
    h("small", { class: "ok " + ok.nivel }, ok.texto + (p.okPor ? " · " + nom(p.okPor) : "")),
    h("small", {}, "Añadido por " + nom(p.autor) + (p.baja ? " · DADO DE BAJA" : "")),
    h("div", { class: "acc" }, ...acc));
}
function pintar() {
  const tipos = tiposTodos(extra), cnt = contarPorTipo(pts, verBajas), total = Object.values(cnt).reduce((a, b) => a + b, 0);
  const chip = (id, txt) => h("button", { class: tipo === id ? "on" : "", onclick: () => { tipo = id; pintar(); } }, txt);
  $("chips").replaceChildren(chip("todo", `Todo (${total})`), ...tipos.map(t => chip(t.id, `${t.icono} ${t.nombre} (${cnt[t.id] || 0})`)), me ? h("button", { class: "mas", onclick: nuevoTipo }, "➕ Suministro") : null);
  const res = buscarPuntos(pts, { q, tipo, verBajas }), hayAlgo = buscarPuntos(pts, { tipo, verBajas }).length > 0;
  $("lista").replaceChildren(...(res.length ? res.map(([id, p]) => tarjeta(id, p, tipos)) : [h("p", { class: "vacio" }, hayAlgo ? "Nada coincide con la búsqueda." : "Todavía no hay puntos aquí. Añade el primero con «➕ Añadir punto».")]));
  const nb = Object.values(pts).filter(p => p && p.baja).length;
  $("verbajas").hidden = !nb; $("verbajas").textContent = verBajas ? "Ocultar los dados de baja" : `Ver también los dados de baja (${nb})`;
}

function abrirForm(id) {
  if (!me) return;
  editando = id || null; const p = id ? pts[id] || {} : {};
  $("fTipo").replaceChildren(...tiposTodos(extra).map(t => h("option", { value: t.id }, t.icono + " " + t.nombre)));
  $("fTipo").value = p.tipo || (tipo !== "todo" ? tipo : "electricidad");
  for (const [k, el] of Object.entries(CAMPOS)) $(el).value = p[k] || "";
  $("fOk").checked = !id; $("ftit").textContent = id ? "Editar punto" : "Nuevo punto";
  $("form").hidden = false; $("fTit").focus(); $("form").scrollIntoView();
}
const cerrarForm = () => { $("form").hidden = true; editando = null; };
async function guardar() {
  const o = limpiar({ tipo: $("fTipo").value, ...Object.fromEntries(Object.entries(CAMPOS).map(([k, el]) => [k, $(el).value])) });
  const err = errorPunto(o); if (err) return alert(err);
  const ok = $("fOk").checked ? { okPor: me, okT: A.ts() } : {};
  try {
    if (editando) await A.upd("puntos/" + editando, { ...o, ...ok, mod: A.ts() });
    else await A.push("puntos", { ...Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null)), ...ok, autor: me });
    cerrarForm();
  } catch (e) { sinPermiso(e); }
}
const comprobar = id => { if (confirm("¿Has comprobado en el sitio que sigue como pone aquí?")) Promise.resolve(A.upd("puntos/" + id, { okPor: me, okT: A.ts() })).catch(sinPermiso); };
const baja = (id, p) => { if (confirm(p.baja ? "¿Reactivar este punto?" : "¿Marcar este punto como que ya no existe o ya no es válido? Se puede reactivar.")) Promise.resolve(A.upd("puntos/" + id, { baja: p.baja ? null : true })).catch(sinPermiso); };
const compartir = (p, tipos) => window.open(waGenerico(msgPunto(p, nombreTipo(tipos, p.tipo))), "_blank", "noopener");
function nuevoTipo() {
  const n = (prompt("Nombre del nuevo suministro (ej.: Climatización, Vapor, Contra incendios):") || "").trim();
  if (!n) return;
  if (n.length < 2 || n.length > 30) return alert("El nombre debe tener entre 2 y 30 caracteres.");
  const id = slugTipo(n);
  if (!id) return alert("Usa letras o números en el nombre.");
  if (tiposTodos(extra).some(t => t.id === id)) return alert("Ese suministro ya existe.");
  Promise.resolve(A.set("config/donde/tipos/" + id, n)).then(() => { tipo = id; pintar(); }).catch(sinPermiso);
}

$("nuevo").onclick = () => abrirForm(); $("fS").onclick = guardar; $("fK").onclick = cerrarForm;
$("q").oninput = () => { q = $("q").value; pintar(); };
$("verbajas").onclick = () => { verBajas = !verBajas; pintar(); };
if (!A.miembro) { aviso(errFb || "Para entrar, primero abre Turnos y escribe el código del equipo."); $("app").hidden = true; }
else {
  $("nuevo").hidden = !me; if (!me) aviso("Entra primero en Turnos y elige tu nombre para poder añadir o comprobar puntos.");
  A.on("operarios", v => { ops = v || {}; pintar(); });
  A.on("puntos", v => { pts = v || {}; pintar(); });
  A.on("config/donde/tipos", v => { extra = v || {}; pintar(); });
}
