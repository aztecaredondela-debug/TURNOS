import { URG, CATS, numOK, buscar, msgPedido, waURL, tiempo, msgInc, msgRelevo, UNIDADES, normRAL, numES, fmtEnvase, clavePintura, descPintura, msgPintura, buscarPintura, pedidosAbiertos, gruposArt, slugGrupo, descArt, msgArt, buscarArt, pedidosAbiertosArt, claveArt, parseStock, stockBajo, sugerido, avisoStock, bajosMinimo } from "./oficios-util.js?v=3";
window.__MOD = true;
const $ = id => document.getElementById(id), DEMO = !!window.__DEMO;
const h = (t, a = {}, ...k) => { const e = document.createElement(t); for (const [x, v] of Object.entries(a)) x === "class" ? e.className = v : x.startsWith("on") ? e[x] = v : e.setAttribute(x, v); e.append(...k); return e; };
const aviso = m => { $("aviso").textContent = m; $("aviso").hidden = !m; };
const U = "https://www.gstatic.com/firebasejs/10.12.2/";
async function fb() {
  const [ap, au, da] = await Promise.all([import(U + "firebase-app.js"), import(U + "firebase-auth.js"), import(U + "firebase-database.js")]);
  const { firebaseConfig } = await import("./firebase-config.js?v=16");
  const app = ap.initializeApp(firebaseConfig), db = da.getDatabase(app), cred = await au.signInAnonymously(au.getAuth(app));
  const miembro = (await da.get(da.ref(db, "miembros/" + cred.user.uid))).exists();
  return { miembro, uid: cred.user.uid, me: localStorage.getItem("turnos_me"), ts: da.serverTimestamp,
    on: (p, cb, lim) => da.onValue(lim ? da.query(da.ref(db, p), da.limitToLast(lim)) : da.ref(db, p), s => cb(s.val()), e => aviso("No se pudo leer: " + e.message)),
    push: (p, o) => da.push(da.ref(db, p), { ...o, t: da.serverTimestamp() }),
    upd: (p, o) => da.update(da.ref(db, p), o), set: (p, v) => da.set(da.ref(db, p), v) };
}
function mem() { // modo demostración: todo en memoria, sin Firebase
  const d = { operarios: { u1: { nombre: "Ana (demo)", admin: true }, u2: { nombre: "Luis (demo)" } },
    relevos: { r1: { autor: "u2", ubic: "Hab. 214", texto: "Primera mano dada. Falta la segunda. No tocar hasta mañana (secado).", para: "todos", t: Date.now() - 36e5, disp: "demo" } },
    incidencias: { i1: { autor: "u2", ubic: "Planta 3 · baño", texto: "Pérdida de agua en el lavabo.", urg: "a", estado: "abierta", t: Date.now() - 72e5, disp: "demo" } },
    articulos: { "123456": { desc: "Rueda cama 50 mm (demo)", cat: "Ruedas", validado: true }, "87654321": { desc: "Tornillo cama M8 x 40 (demo)", cat: "Tornillería", validado: true } }, pedidos: {}, pinturas: { p1: { nombre: "Blanco mate interior (demo)", ral: "RAL 9010", fq: 15, fu: "L", min: 3, stock: 2, marca: "Marca demo", tipo: "Plástica", acabado: "Mate", autor: "u2", t: Date.now() - 9e8 }, p2: { nombre: "Blanco mate interior (demo)", ral: "RAL 9010", fq: 750, fu: "ml", min: 3, stock: 10, marca: "Marca demo", tipo: "Plástica", acabado: "Mate", autor: "u2", t: Date.now() - 9e8 } }, pedidosPintura: { x1: { pintura: "p1", desc: "Blanco mate interior (demo) · RAL 9010 · Marca demo · Mate · ENVASE 15 L", cant: 1, autor: "u2", estado: "pedido", t: Date.now() - 864e5 } }, "config/oficios/tel": "600000000", "config/oficios/grupos": {}, catalogo: { c1: { grupo: "camas", nombre: "Cama eléctrica (demo)", num: "123456", min: 2, stock: 5, marca: "Marca demo", ubic: "Almacén 2", autor: "u2", t: Date.now() - 9e8 }, c2: { grupo: "consumibles", nombre: "Guantes nitrilo M (demo)", min: 5, stock: 20, autor: "u2", t: Date.now() - 9e8 } }, pedidosCatalogo: {} }, L = {};
  const em = p => (L[p] || []).forEach(f => f(d[p])), top = p => p.split("/")[0];
  return { miembro: true, uid: "demo", me: "u1", ts: () => Date.now(),
    on: (p, cb) => { (L[p] = L[p] || []).push(cb); cb(d[p]); },
    push: (p, o) => { (d[p] = d[p] || {})["k" + Date.now() + "_" + (mem.n = (mem.n || 0) + 1)] = { ...o, t: Date.now() }; em(p); },
    upd: (p, o) => { const [a, b] = p.split("/"); Object.assign(d[a][b], o); em(a); },
    set: (p, v) => { const G = "config/oficios/grupos"; if (p.startsWith(G + "/")) { (d[G] = d[G] || {})[p.slice(G.length + 1)] = v; return em(G); } if (p in d || p.split("/").length > 2) { d[p] = v; em(p); } else { const [a, b] = p.split("/"); (d[a] = d[a] || {})[b] = v; em(a); } } };
}
let errFb = "", A;
try { A = DEMO ? mem() : await fb(); } catch (e) { errFb = "No se pudo conectar con Firebase: " + e.message; A = { miembro: false, uid: "", me: null, ts: () => 0, on() {}, push: async () => {}, upd: async () => {}, set: async () => {} }; }
let ops = {}, rel = {}, inc = {}, tel = "", vista = "rel", solo = true, art = {}, ped = {}, cesta = [], pin = {}, pp = {}, verBajas = false, editando = null, grupo = "pinturas", gex = {}, cat = {}, pc = {}, bajasG = false, edG = null;
const me = A.me, nom = id => ops[id]?.nombre || id || "?", admin = () => !!ops[me]?.admin;
function enviarWA(texto) {
  if (!tel) return alert(admin() ? "Pulsa «⚙️ Nº encargado» para guardar el número." : "El administrador aún no ha guardado el número del encargado.");
  const u = waURL(tel, texto); u ? window.open(u, "_blank", "noopener") : alert("El número guardado no es válido.");
}
function tarjeta(k, d, tipo) {
  const oc = d.oculto; if (oc && !admin()) return null;
  const base = `${nom(d.autor)} · ${tiempo(d.t)}` + (tipo === "rel" && d.para && d.para !== "todos" ? ` · para ${nom(d.para)}` : "") + (admin() && d.disp ? ` · ${d.disp.slice(0, 40)}` : "");
  const acc = h("div", { class: "acc" }, h("button", { onclick: () => enviarWA((tipo === "inc" ? msgInc : msgRelevo)(d, nom(me))) }, "📲 Al encargado"));
  if (tipo === "inc" && d.estado !== "resuelta") {
    if (d.estado !== "curso") acc.append(h("button", { onclick: () => A.upd("incidencias/" + k, { estado: "curso" }) }, "En curso"));
    acc.append(h("button", { onclick: () => A.upd("incidencias/" + k, { estado: "resuelta", cierra: me, tc: A.ts() }) }, "✔ Resuelta"));
  }
  if (!oc && (d.autor === me || admin())) acc.append(h("button", { class: "f", onclick: () => confirm("¿Ocultar este mensaje? Quedará registrado.") && A.upd((tipo === "inc" ? "incidencias/" : "relevos/") + k, { oculto: { por: me, t: A.ts() } }) }, "🙈 Ocultar"));
  return h("div", { class: "card" + (oc ? " oc" : "") },
    h("div", { class: "cab" }, h("b", {}, d.ubic), tipo === "inc" ? h("span", { class: "u " + d.urg }, URG[d.urg] + " · " + (d.estado === "resuelta" ? "Resuelta" : d.estado === "curso" ? "En curso" : "Abierta")) : ""),
    h("p", {}, d.texto), h("small", {}, base + (d.estado === "resuelta" && d.cierra ? ` · cerrada por ${nom(d.cierra)} (${tiempo(d.tc)})` : "") + (oc ? ` · OCULTO por ${nom(oc.por)} (${tiempo(oc.t)})` : "")), acc);
}
function pintar() {
  const r = vista === "rel", src = r ? rel : inc, keys = Object.keys(src).sort().reverse().filter(k => r || !solo || src[k].estado !== "resuelta");
  $("lista").replaceChildren(...keys.map(k => tarjeta(k, src[k], r ? "rel" : "inc")).filter(Boolean));
  if (!$("lista").children.length) $("lista").append(h("p", { class: "vacio" }, r ? "Aún no hay notas de relevo." : "No hay incidencias pendientes."));
  $("urg").hidden = r; $("para").hidden = !r; $("filtro").hidden = r;
  $("sRel").classList.toggle("on", r); $("sInc").classList.toggle("on", !r);
  $("txt").placeholder = r ? "En qué estado lo dejo, qué falta, qué no tocar…" : "Qué ocurre…";
}
$("sRel").onclick = () => { vista = "rel"; pintar(); }; $("sInc").onclick = () => { vista = "inc"; pintar(); };
$("filtro").onclick = () => { solo = !solo; $("filtro").textContent = solo ? "Ver también resueltas" : "Solo pendientes"; pintar(); };
$("enviar").onclick = async () => {
  const ubic = $("ubic").value.trim(), texto = $("txt").value.trim();
  if (!ubic || !texto) return alert("Escribe la ubicación y el mensaje.");
  try {
    if (vista === "rel") await A.push("relevos", { autor: me, ubic, texto, para: $("para").value, disp: navigator.userAgent.slice(0, 100) });
    else await A.push("incidencias", { autor: me, ubic, texto, urg: $("urg").value, estado: "abierta", disp: navigator.userAgent.slice(0, 100) });
    $("txt").value = ""; $("ubic").value = "";
  } catch (e) { alert("No se pudo enviar: " + e.message); }
};
$("avisar").onclick = () => enviarWA(`Hola, soy ${nom(me)} (Oficios varios): `);
const sinPermiso = e => alert(/permission|denied/i.test(e.message) ? "No tienes permiso de administrador en este dispositivo.\n\nSi eres el administrador, una sola vez: en la consola de Firebase (Realtime Database) crea el nodo admins/" + A.uid + " con el valor true y vuelve a intentarlo." : "No se pudo guardar: " + e.message);
$("cfg").onclick = () => { if (!admin()) return; const v = prompt("Teléfono del encargado (con o sin 34):", tel); if (v !== null) Promise.resolve(A.set("config/oficios/tel", v.replace(/\D/g, ""))).catch(sinPermiso); };
document.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { const t = b.dataset.tab; document.querySelectorAll("[data-tab]").forEach(x => x.classList.toggle("on", x === b)); $("vCom").hidden = t !== "com"; $("vPed").hidden = t !== "ped"; $("vPin").hidden = t !== "pin"; });
if (!A.miembro) aviso(errFb || "Para entrar, primero abre Turnos y escribe el código del equipo.");
else {
  A.on("operarios", v => { ops = v || {}; $("para").replaceChildren(h("option", { value: "todos" }, "Para: todos"), ...Object.keys(ops).filter(k => k !== me).map(k => h("option", { value: k }, "Para: " + ops[k].nombre))); $("cfg").hidden = !admin(); $("form").hidden = !me; if (!me) aviso("Entra primero en Turnos y elige tu nombre para poder escribir."); pintar(); pintarPin(); });
  A.on("relevos", v => { rel = v || {}; pintar(); }, 100); A.on("incidencias", v => { inc = v || {}; pintar(); }, 100);
  A.on("config/oficios/tel", v => { tel = v || ""; }); A.on("articulos", v => { art = v || {}; pintarPed(); }); A.on("pedidos", v => { ped = v || {}; pintarPed(); }, 30);
  A.on("pinturas", v => { pin = v || {}; pintarPin(); }); A.on("pedidosPintura", v => { pp = v || {}; pintarPin(); }, 100);
  A.on("config/oficios/grupos", v => { gex = v || {}; pintarPin(); }); A.on("catalogo", v => { cat = v || {}; pintarPin(); }); A.on("pedidosCatalogo", v => { pc = v || {}; pintarPin(); }, 100);
}

// ---------- Pedidos
function add(n, d, c, nuevo) { const x = cesta.find(l => l.n === n); x ? x.q++ : cesta.push({ n, d, c, q: 1, nuevo: !!nuevo }); pintarCesta(); }
function pintarPed() {
  const q = $("pq").value.trim(), res = buscar(art, q);
  $("pres").replaceChildren(...res.map(([n, a]) => h("div", { class: "card" }, h("b", {}, n + " · " + a.desc), h("small", {}, " " + a.cat + (a.validado ? "" : " · sin validar")),
    h("div", { class: "acc" }, h("button", { onclick: () => add(n, a.desc, a.cat) }, "+ Añadir"), !a.validado && admin() ? h("button", { onclick: () => A.upd("articulos/" + n, { validado: true }) }, "✔ Validar") : ""))));
  $("pnuevo").hidden = !(!res.length && numOK(q)); $("pnn").textContent = q;
  $("phist").replaceChildren(...Object.keys(ped).sort().reverse().slice(0, 8).map(k => { const p = ped[k]; return h("div", { class: "card" }, h("b", {}, p.zona), h("small", {}, ` ${nom(p.autor)} · ${tiempo(p.t)} · ${Object.keys(p.lineas || {}).length} artículos `),
    h("div", { class: "acc" }, h("button", { onclick: () => { cesta = Object.values(p.lineas).map(l => ({ n: l.n, d: l.d, q: l.q, c: art[l.n]?.cat || "Varios" })); $("pzona").value = p.zona; pintarCesta(); } }, "↻ Repetir"))); }));
}
function pintarCesta() {
  $("pcesta").replaceChildren(...cesta.map(l => h("div", { class: "lin" }, h("span", {}, `${l.n} · ${l.d}${l.nuevo ? " (nuevo)" : ""}`),
    h("input", { type: "number", min: 1, max: 9999, value: l.q, onchange: e => { l.q = Math.max(1, Math.min(9999, parseInt(e.target.value) || 1)); } }), h("button", { onclick: () => { cesta = cesta.filter(x => x !== l); pintarCesta(); } }, "✖"))));
  $("penv").hidden = !cesta.length;
}
$("pq").oninput = pintarPed;
$("padd").onclick = () => { const d = $("pnd").value.trim(), n = $("pq").value.trim(); if (!d) return alert("Escribe la descripción del artículo."); add(n, d, $("pnc").value, true); $("pnd").value = ""; $("pq").value = ""; pintarPed(); };
$("pnc").replaceChildren(...CATS.map(c => h("option", {}, c)));
$("penv").onclick = async () => {
  const zona = $("pzona").value.trim(); if (!zona) return alert("Indica la zona o el destino del pedido.");
  if (!cesta.length) return;
  for (const l of cesta.filter(x => x.nuevo)) { try { await A.set("articulos/" + l.n, { desc: l.d.slice(0, 80), cat: l.c, validado: false, autor: me, t: A.ts() }); } catch (e) { /* ya existía */ } }
  try { await A.push("pedidos", { autor: me, zona, lineas: cesta.map(l => ({ n: l.n, d: l.d.slice(0, 80), q: l.q })), disp: navigator.userAgent.slice(0, 100) }); } catch (e) { return alert("No se pudo guardar el pedido: " + e.message); }
  enviarWA(msgPedido(cesta, zona, nom(me), Date.now())); cesta = []; pintarCesta();
};
pintarPed();

// ---------- Pinturas
const PTIPOS = ["Plástica", "Esmalte", "Imprimación", "Antioxidante", "Barniz", "Otro"], PACAB = ["Mate", "Satinado", "Brillo", "Otro"];
function pintarPin() {
  pintarAlerta(); pintarGrupos(); if (grupo !== "pinturas") return pintarGen();
  const ab = Object.entries(pp).filter(([, o]) => o.estado === "pedido").sort((a, b) => b[1].t - a[1].t);
  $("ppend").replaceChildren(...(ab.length ? ab.map(([k, o]) => h("div", { class: "card" },
    h("b", {}, o.cant + " × " + o.desc), h("br"), h("small", {}, "Pedida por " + nom(o.autor) + " · " + tiempo(o.t)),
    h("div", { class: "acc" }, h("button", { onclick: () => llegada("pin", k, o) }, "✔ Ha llegado")))) : [h("p", { class: "vacio" }, "Nada pendiente de llegar.")]));
  const lista = buscarPintura(pin, $("pbq").value, verBajas);
  $("pblist").replaceChildren(...(lista.length ? lista.slice(0, 80).map(([id, p]) => {
    const a = pedidosAbiertos(pp, id), acc = h("div", { class: "acc" });
    if (!p.baja) {
      acc.append(h("button", { class: "on", onclick: () => pedirPintura(id, p) }, "🛒 Pedir"), h("button", { onclick: () => abrirForm(id) }, "✏️ Editar"));
      if (p.autor === me || admin()) acc.append(h("button", { class: "f", onclick: () => confirm("¿Dar de baja esta pintura? Se oculta de la lista y el administrador puede recuperarla.") && A.upd("pinturas/" + id, { baja: { por: me, t: A.ts() } }) }, "Dar de baja"));
    } else if (admin()) acc.append(h("button", { onclick: () => A.upd("pinturas/" + id, { baja: null }) }, "↩ Recuperar"));
    return h("div", { class: "card" + (p.baja ? " oc" : "") + (!p.baja && stockBajo(p) ? " bajo" : "") },
      h("div", { class: "cab" }, h("b", {}, p.nombre), h("span", { class: "env" }, fmtEnvase(p.fq, p.fu))),
      h("small", {}, [p.ral, p.codigo ? "cód. " + p.codigo : "", p.marca, p.tipo, p.acabado, p.ubic ? "📍 " + p.ubic : ""].filter(Boolean).join(" · ") + (p.baja ? " · DE BAJA" : "")),
      ...bloqueStock("pin", id, p),
      a.length ? h("p", { class: "yaped" }, `🕒 Ya pedida por ${nom(a[0][1].autor)} el ${tiempo(a[0][1].t)} (${a[0][1].cant} ud.)${a.length > 1 ? " y " + (a.length - 1) + " pedido(s) más" : ""}. Pendiente de llegar.`) : "", acc);
  }) : [h("p", { class: "vacio" }, Object.keys(pin).length ? "Ninguna pintura coincide." : "Todavía no hay pinturas. Da de alta la primera.")]));
  $("pbajas").hidden = !admin(); $("pbajas").textContent = verBajas ? "Ocultar las de baja" : "Ver también las de baja";
}
function pedirPintura(id, p) {
  const a = pedidosAbiertos(pp, id);
  if (a.length && !confirm(`⚠️ Ya está pedida por ${nom(a[0][1].autor)} el ${tiempo(a[0][1].t)} (${a[0][1].cant} ud.) y está pendiente de llegar.\n\n¿Pedirla otra vez de todos modos?`)) return;
  const r = prompt(`Pedir pintura:\n${descPintura(p)}${stockBajo(p) ? "\n" + avisoStock(p) : ""}\n\n¿Cuántos envases de ${fmtEnvase(p.fq, p.fu)}?`, String(stockBajo(p) ? sugerido(p) : 1));
  if (r === null) return;
  const cant = parseInt(r, 10);
  if (!(cant >= 1 && cant <= 99)) return alert("Pon un número de envases entre 1 y 99.");
  Promise.resolve(A.push("pedidosPintura", { pintura: id, desc: descPintura(p).slice(0, 250), cant, autor: me, estado: "pedido" }))
    .then(() => enviarWA(msgPintura(p, cant, nom(me), Date.now(), stockBajo(p) ? avisoStock(p) : ""))).catch(e => alert("No se pudo guardar el pedido: " + e.message));
}
function abrirForm(id) {
  editando = id || null; const p = id ? pin[id] : {};
  $("fN").value = p.nombre || ""; $("fR").value = p.ral || ""; $("fC").value = p.codigo || ""; $("fM").value = p.marca || "";
  $("fT").value = p.tipo || ""; $("fA").value = p.acabado || ""; $("fQ").value = p.fq != null ? String(p.fq).replace(".", ",") : ""; $("fU").value = p.fu || "L"; $("fX").value = p.ubic || ""; $("fMin").value = p.min != null ? p.min : ""; $("fStk").value = p.stock != null ? p.stock : "";
  $("ftit").textContent = id ? "Editar pintura" : "Nueva pintura"; $("pform").hidden = false; $("pform").scrollIntoView({ block: "start" }); $("fN").focus();
}
function cerrarForm() { editando = null; $("pform").hidden = true; }
async function guardarPintura() {
  const nombre = $("fN").value.trim(), rawR = $("fR").value.trim(), ral = rawR ? normRAL(rawR) : "", codigo = $("fC").value.trim(), fq = numES($("fQ").value), fu = $("fU").value;
  if (!nombre) return alert("Escribe el nombre o color de la pintura, por ejemplo: Blanco mate interior.");
  if (rawR && !ral) return alert("El RAL son 4 cifras, por ejemplo 7016.");
  if (!ral && !codigo) return alert("Pon el RAL o el código de la pintura, o los dos.");
  if (!(fq > 0 && fq <= 100000)) return alert("Pon el tamaño del envase: por ejemplo 15 y L, o 750 y ml.");
  const min = parseStock($("fMin").value), stk = parseStock($("fStk").value);
  if (min === null) return alert("Pon el stock mínimo: un número de 0 a 9999. Cuando queden esas unidades o menos, saltará el aviso.");
  if (stk === null) return alert("Pon cuántas unidades hay ahora (puede ser 0).");
  const o = { min, stock: stk, nombre: nombre.slice(0, 60), fq, fu, ral: ral || null, codigo: codigo.slice(0, 30) || null, marca: $("fM").value.trim().slice(0, 40) || null,
    tipo: $("fT").value || null, acabado: $("fA").value || null, ubic: $("fX").value.trim().slice(0, 60) || null };
  const k = clavePintura(o), dup = Object.entries(pin).find(([i, x]) => i !== editando && !x.baja && clavePintura(x) === k);
  if (dup) return alert(`Esa pintura ya está dada de alta con el mismo envase (${fmtEnvase(dup[1].fq, dup[1].fu)}). No se crea otra.`);
  if (!editando || pin[editando]?.stock !== stk) o.stk = { por: me, t: A.ts() };
  try { editando ? await A.upd("pinturas/" + editando, o) : await A.push("pinturas", { ...o, autor: me }); cerrarForm(); }
  catch (e) { alert("No se pudo guardar: " + e.message); }
}
$("pbq").oninput = pintarPin; $("pnew").onclick = () => abrirForm(null); $("fK").onclick = cerrarForm; $("fS").onclick = guardarPintura;
$("pbajas").onclick = () => { verBajas = !verBajas; pintarPin(); };
$("fT").replaceChildren(h("option", { value: "" }, "Tipo (opcional)"), ...PTIPOS.map(x => h("option", { value: x }, x)));
$("fA").replaceChildren(h("option", { value: "" }, "Acabado (opcional)"), ...PACAB.map(x => h("option", { value: x }, x)));
$("fU").replaceChildren(...UNIDADES.map(x => h("option", { value: x }, x)));
pintarPin();

// ---------- Artículos: grupos (Camas, Sofás, Sillas de ruedas, Consumibles…)
function gNom(k) { return gruposArt(gex).find(g => g.k === k)?.n || k; }
function pintarGrupos() {
  if (!gruposArt(gex).some(g => g.k === grupo)) grupo = "pinturas";
  $("agr").replaceChildren(...gruposArt(gex).map(g => h("button", { class: g.k === grupo ? "on" : "", onclick: () => { grupo = g.k; cerrarFormG(); pintarPin(); } }, g.n)),
    ...(admin() ? [h("button", { onclick: nuevoGrupo }, "➕ Grupo")] : []));
  $("vPinturas").hidden = grupo !== "pinturas"; $("vGen").hidden = grupo === "pinturas";
}
function nuevoGrupo() {
  if (!admin()) return;
  const n = (prompt("Nombre del nuevo grupo de artículos (ej.: Colchones):", "") || "").trim().slice(0, 30); if (!n) return;
  const k = slugGrupo(n);
  if (!k) return alert("El nombre necesita letras o números.");
  if (gruposArt(gex).some(g => g.k === k || slugGrupo(g.n) === k)) return alert("Ya existe un grupo con ese nombre.");
  Promise.resolve(A.set("config/oficios/grupos/" + k, n)).then(() => { grupo = k; pintarPin(); }).catch(sinPermiso);
}
function pintarGen() {
  const gn = gNom(grupo);
  $("gnota").textContent = "Grupo «" + gn + "». Si pides un artículo que ya está pedido y pendiente de llegar, la app te avisa.";
  $("gnew").textContent = "➕ Nuevo artículo en " + gn; $("gtodos").textContent = "Todos los artículos de " + gn;
  const ab = Object.entries(pc).filter(([, o]) => o.estado === "pedido" && o.grupo === grupo).sort((a, b) => b[1].t - a[1].t);
  $("gpend").replaceChildren(...(ab.length ? ab.map(([k, o]) => h("div", { class: "card" },
    h("b", {}, o.cant + " × " + o.desc), h("br"), h("small", {}, "Pedido por " + nom(o.autor) + " · " + tiempo(o.t)),
    h("div", { class: "acc" }, h("button", { onclick: () => llegada("cat", k, o) }, "✔ Ha llegado")))) : [h("p", { class: "vacio" }, "Nada pendiente de llegar.")]));
  const lista = buscarArt(cat, grupo, $("gbq").value, bajasG);
  $("gblist").replaceChildren(...(lista.length ? lista.slice(0, 80).map(([id, a]) => {
    const ab2 = pedidosAbiertosArt(pc, id), acc = h("div", { class: "acc" });
    if (!a.baja) {
      acc.append(h("button", { class: "on", onclick: () => pedirArt(id, a) }, "🛒 Pedir"), h("button", { onclick: () => abrirFormG(id) }, "✏️ Editar"));
      if (a.autor === me || admin()) acc.append(h("button", { class: "f", onclick: () => confirm("¿Dar de baja este artículo? Se oculta de la lista y el administrador puede recuperarlo.") && A.upd("catalogo/" + id, { baja: { por: me, t: A.ts() } }) }, "Dar de baja"));
    } else if (admin()) acc.append(h("button", { onclick: () => A.upd("catalogo/" + id, { baja: null }) }, "↩ Recuperar"));
    return h("div", { class: "card" + (a.baja ? " oc" : "") + (!a.baja && stockBajo(a) ? " bajo" : "") },
      h("div", { class: "cab" }, h("b", {}, a.nombre), a.num ? h("span", { class: "env" }, "nº " + a.num) : ""),
      h("small", {}, [a.marca, a.ubic ? "📍 " + a.ubic : ""].filter(Boolean).join(" · ") + (a.baja ? " · DE BAJA" : "")),
      ...bloqueStock("cat", id, a),
      ab2.length ? h("p", { class: "yaped" }, `🕒 Ya pedido por ${nom(ab2[0][1].autor)} el ${tiempo(ab2[0][1].t)} (${ab2[0][1].cant} ud.)${ab2.length > 1 ? " y " + (ab2.length - 1) + " pedido(s) más" : ""}. Pendiente de llegar.` ) : "", acc);
  }) : [h("p", { class: "vacio" }, Object.values(cat).some(a => a.grupo === grupo) ? "Ningún artículo coincide." : "Todavía no hay artículos en este grupo. Da de alta el primero.")]));
  $("gbajas").hidden = !admin(); $("gbajas").textContent = bajasG ? "Ocultar los de baja" : "Ver también los de baja";
}
function pedirArt(id, a) {
  const ab = pedidosAbiertosArt(pc, id);
  if (ab.length && !confirm(`⚠️ Ya está pedido por ${nom(ab[0][1].autor)} el ${tiempo(ab[0][1].t)} (${ab[0][1].cant} ud.) y está pendiente de llegar.\n\n¿Pedirlo otra vez de todos modos?`)) return;
  const r = prompt(`Pedir:\n${descArt(a)}${stockBajo(a) ? "\n" + avisoStock(a) : ""}\n\n¿Cuántas unidades?`, String(stockBajo(a) ? sugerido(a) : 1));
  if (r === null) return;
  const cant = parseInt(r, 10);
  if (!(cant >= 1 && cant <= 99)) return alert("Pon un número de unidades entre 1 y 99.");
  Promise.resolve(A.push("pedidosCatalogo", { art: id, grupo: a.grupo, desc: descArt(a).slice(0, 250), cant, autor: me, estado: "pedido" }))
    .then(() => enviarWA(msgArt(a, gNom(a.grupo), cant, nom(me), Date.now(), stockBajo(a) ? avisoStock(a) : ""))).catch(e => alert("No se pudo guardar el pedido: " + e.message));
}
function abrirFormG(id) {
  edG = id || null; const a = id ? cat[id] : {};
  $("gN").value = a.nombre || ""; $("gC").value = a.num || ""; $("gM").value = a.marca || ""; $("gX").value = a.ubic || ""; $("gMin").value = a.min != null ? a.min : ""; $("gStk").value = a.stock != null ? a.stock : "";
  $("gtit").textContent = id ? "Editar artículo" : "Nuevo artículo en " + gNom(grupo); $("gform").hidden = false; $("gform").scrollIntoView({ block: "start" }); $("gN").focus();
}
function cerrarFormG() { edG = null; $("gform").hidden = true; }
async function guardarArt() {
  const nombre = $("gN").value.trim(), num = $("gC").value.trim().replace(/\s+/g, "");
  if (!nombre) return alert("Escribe el nombre o modelo del artículo.");
  if (num && !numOK(num)) return alert("El número de artículo del almacén tiene 6 u 8 cifras.");
  const min = parseStock($("gMin").value), stk = parseStock($("gStk").value);
  if (min === null) return alert("Pon el stock mínimo: un número de 0 a 9999. Cuando queden esas unidades o menos, saltará el aviso.");
  if (stk === null) return alert("Pon cuántas unidades hay ahora (puede ser 0).");
  const o = { min, stock: stk, grupo: edG ? cat[edG].grupo : grupo, nombre: nombre.slice(0, 60), num: num || null, marca: $("gM").value.trim().slice(0, 40) || null, ubic: $("gX").value.trim().slice(0, 60) || null };
  const k = claveArt(o), dup = Object.entries(cat).find(([i, x]) => i !== edG && !x.baja && claveArt(x) === k);
  if (dup) return alert("Ese artículo ya está dado de alta en este grupo. No se crea otro.");
  if (!edG || cat[edG]?.stock !== stk) o.stk = { por: me, t: A.ts() };
  try { edG ? await A.upd("catalogo/" + edG, o) : await A.push("catalogo", { ...o, autor: me }); cerrarFormG(); }
  catch (e) { alert("No se pudo guardar: " + e.message); }
}
$("gbq").oninput = pintarPin; $("gnew").onclick = () => abrirFormG(null); $("gK").onclick = cerrarFormG; $("gS").onclick = guardarArt;
$("gbajas").onclick = () => { bajasG = !bajasG; pintarPin(); };
pintarPin();

// ---------- Stock mínimo y alertas
function rutaDe(tipo) { return tipo === "pin" ? "pinturas/" : "catalogo/"; }
function abiertosDe(x) { return x.tipo === "pin" ? pedidosAbiertos(pp, x.id) : pedidosAbiertosArt(pc, x.id); }
function pedirDe(x) { x.tipo === "pin" ? pedirPintura(x.id, x.a) : pedirArt(x.id, x.a); }
function pintarAlerta() {
  const b = bajosMinimo(pin, cat), sin = b.filter(x => !abiertosDe(x).length);
  $("tPin").textContent = "Artículos" + (sin.length ? " ⚠️" + sin.length : "");
  $("alerta").hidden = !b.length;
  $("alerta").replaceChildren(...(b.length ? [h("b", {}, `⚠️ Stock bajo (${b.length})`), ...b.slice(0, 15).map(x => {
    const ab = abiertosDe(x), nombre = x.tipo === "pin" ? x.a.nombre + " · " + fmtEnvase(x.a.fq, x.a.fu) : gNom(x.a.grupo) + ": " + x.a.nombre;
    return h("div", { class: "lin2" }, h("span", {}, `${nombre} · quedan ${x.a.stock} (mín. ${x.a.min})`),
      ab.length ? h("small", {}, "🕒 ya pedido") : h("button", { class: "on", onclick: () => pedirDe(x) }, "🛒 Pedir"));
  })] : []));
}
function bloqueStock(tipo, id, a) {
  if (a.baja) return [];
  const fija = () => { const r = prompt(`${a.nombre}\n\n¿Cuántas unidades quedan ahora?`, Number.isInteger(a.stock) ? String(a.stock) : ""); if (r === null) return; const n = parseStock(r); if (n === null) return alert("Pon un número entero de 0 a 9999."); ponerStock(tipo, id, n); };
  if (!Number.isInteger(a.stock)) return [h("div", { class: "stk" }, h("button", { class: "q", onclick: fija }, "📦 Indicar cuántos quedan" + (Number.isInteger(a.min) ? " (mín. " + a.min + ")" : "")))];
  return [h("div", { class: "stk" }, h("button", { onclick: () => ponerStock(tipo, id, a.stock - 1) }, "−1"),
    h("button", { class: "q", onclick: fija }, "Quedan: " + a.stock + (Number.isInteger(a.min) ? " · mín. " + a.min : " · sin mínimo")),
    h("button", { onclick: () => ponerStock(tipo, id, a.stock + 1) }, "+1")),
  ...(stockBajo(a) ? [h("p", { class: "yaped bajotxt" }, avisoStock(a) + ". Pulsa «🛒 Pedir» para avisar al encargado.")] : [])];
}
async function ponerStock(tipo, id, n) {
  const a = (tipo === "pin" ? pin : cat)[id]; if (!a) return;
  n = Math.max(0, Math.min(9999, n)); if (n === a.stock) return;
  const antes = stockBajo(a), x = { tipo, id, a: { ...a, stock: n } };
  try { await A.upd(rutaDe(tipo) + id, { stock: n, stk: { por: me, t: A.ts() } }); } catch (e) { return alert("No se pudo guardar: " + e.message); }
  if (stockBajo(x.a) && !antes && !abiertosDe(x).length && confirm(`⚠️ ${a.nombre}: quedan ${n} y el mínimo es ${a.min}.\n\n¿Pedir ahora al encargado?`)) pedirDe(x);
}
function llegada(tipo, k, o) {
  const id = tipo === "pin" ? o.pintura : o.art, a = (tipo === "pin" ? pin : cat)[id], ped = (tipo === "pin" ? "pedidosPintura/" : "pedidosCatalogo/") + k;
  let suma = 0;
  if (a && Number.isInteger(a.stock)) {
    const r = prompt(`Ha llegado: ${o.desc}\n\n¿Cuántas unidades han llegado? Se suman al stock (ahora hay ${a.stock}).`, String(o.cant)); if (r === null) return;
    const n = parseStock(r); if (n === null) return alert("Pon un número entero de 0 a 9999."); suma = n;
  }
  Promise.all([A.upd(ped, { estado: "recibido", rec: { por: me, t: A.ts() } }), ...(suma ? [A.upd(rutaDe(tipo) + id, { stock: Math.min(9999, a.stock + suma), stk: { por: me, t: A.ts() } })] : [])])
    .catch(e => alert("No se pudo guardar: " + e.message));
}
pintarPin();
