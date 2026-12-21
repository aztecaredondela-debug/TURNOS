// Lógica pura de «Dónde está» (sin pantalla ni Firebase), para poder probarla.
export const sinTildes = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export const TIPOS_BASE = [
  { id: "electricidad", nombre: "Electricidad", icono: "⚡" },
  { id: "fontaneria", nombre: "Fontanería", icono: "🚰" },
  { id: "gas", nombre: "Gas", icono: "🔥" },
  { id: "gasesmed", nombre: "Gases medicinales", icono: "🫁" },
];
export const LIM = { zona: 60, titulo: 60, donde: 200, corta: 120, nota: 200, ref: 30 };

export const slugTipo = n => sinTildes(n).replace(/[^a-z0-9]/g, "").slice(0, 20);
// Tipos base + los que haya añadido el equipo (guardados como { slug: "Nombre" }).
export const tiposTodos = extra => [
  ...TIPOS_BASE,
  ...Object.entries(extra || {})
    .filter(([id, n]) => id && typeof n === "string" && n && !TIPOS_BASE.some(b => b.id === id))
    .sort((a, b) => sinTildes(a[1]).localeCompare(sinTildes(b[1])))
    .map(([id, nombre]) => ({ id, nombre, icono: "📍" })),
];
export const nombreTipo = (tipos, id) => tipos.find(t => t.id === id)?.nombre || id;

// Recorta y deja vacíos como null (en Firebase, null borra el campo).
export const limpiar = o => {
  const r = { tipo: String(o.tipo || "").trim() };
  for (const k of Object.keys(LIM)) r[k] = String(o[k] ?? "").trim().slice(0, LIM[k]) || null;
  return r;
};
export const errorPunto = o => {
  if (!o.tipo) return "Elige el tipo de suministro.";
  if (!o.titulo || o.titulo.length < 3) return "Pon un nombre al punto (por ejemplo: «Válvula general de agua»).";
  if (!o.donde || o.donde.length < 3) return "Explica dónde está, para que otro compañero lo encuentre.";
  return "";
};

export const buscarPuntos = (pts, { q = "", tipo = "todo", verBajas = false } = {}) => {
  const ws = sinTildes(q).trim().split(/\s+/).filter(Boolean);
  return Object.entries(pts || {})
    .filter(([, p]) => p && (verBajas || !p.baja) && (tipo === "todo" || p.tipo === tipo))
    .filter(([, p]) => { const txt = sinTildes([p.titulo, p.zona, p.donde, p.corta, p.nota, p.ref].filter(Boolean).join(" ")); return ws.every(w => txt.includes(w)); })
    .sort((a, b) => (a[1].zona ? sinTildes(a[1].zona) : "\uffff").localeCompare(b[1].zona ? sinTildes(b[1].zona) : "\uffff") || sinTildes(a[1].titulo).localeCompare(sinTildes(b[1].titulo)));
};
export const contarPorTipo = (pts, verBajas = false) => {
  const c = {};
  for (const p of Object.values(pts || {})) if (p && (verBajas || !p.baja)) c[p.tipo] = (c[p.tipo] || 0) + 1;
  return c;
};

export const haceTiempo = (t, ahora = Date.now()) => {
  const m = Math.max(0, Math.floor((ahora - t) / 6e4)), pl = (n, s, p) => `hace ${n} ${n === 1 ? s : p}`;
  if (m < 1) return "hace un momento";
  if (m < 60) return `hace ${m} min`;
  const hh = Math.floor(m / 60); if (hh < 24) return pl(hh, "hora", "horas");
  const d = Math.floor(hh / 24); if (d < 30) return pl(d, "día", "días");
  const me = Math.floor(d / 30); if (me < 12) return pl(me, "mes", "meses");
  return "hace más de un año";
};
// ok: comprobado hace menos de un año · viejo: hace más · nunca: sin comprobar.
export const estadoComprobado = (p, ahora = Date.now()) => {
  if (!p.okT) return { nivel: "nunca", texto: "Sin comprobar" };
  const viejo = ahora - p.okT > 365 * 864e5;
  return { nivel: viejo ? "viejo" : "ok", texto: (viejo ? "⚠️ Comprobado " : "✅ Comprobado ") + haceTiempo(p.okT, ahora) };
};

export const msgPunto = (p, tipoNombre) => [
  `📍 ${p.titulo} (${tipoNombre})`,
  p.zona && `Zona: ${p.zona}`,
  `Dónde: ${p.donde}`,
  p.corta && `Corta o alimenta: ${p.corta}`,
  p.nota && `Ojo: ${p.nota}`,
  p.ref && `Ref. Mansis: ${p.ref}`,
  "Información del equipo: confirma en el sitio antes de actuar.",
].filter(Boolean).join("\n");
export const waGenerico = s => "https://wa.me/?text=" + encodeURIComponent(s);
