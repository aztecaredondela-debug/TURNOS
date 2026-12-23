// Lógica pura de «Dónde está» (sin pantalla ni Firebase), para poder probarla.
export const sinTildes = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export const TIPOS_BASE = [
  { id: "electricidad", nombre: "Electricidad" },
  { id: "fontaneria", nombre: "Fontanería" },
  { id: "gas", nombre: "Gas" },
  { id: "gasesmed", nombre: "Gases medicinales" },
];
export const esBase = id => TIPOS_BASE.some(b => b.id === id);
// Plantas del hospital, de abajo arriba. La zona de cada punto se elige entre estas (más «Exterior»).
export const PLANTAS = ["S-2", "S-1", "P-0", "P1", "P2", "P3", "P4", "P5", "P6", "P7", "P8", "P9"];
export const ZONAS_FORM = [...PLANTAS, "Exterior"];
const clave = z => sinTildes(z).replace(/\s/g, "");
// Orden de una zona: las plantas conocidas en su orden, luego textos antiguos, y al final «sin zona».
export const rangoZona = z => { if (!z) return 1000; const i = ZONAS_FORM.findIndex(p => clave(p) === clave(z)); return i >= 0 ? i : 100; };
const cmpZona = (a, b) => rangoZona(a) - rangoZona(b) || sinTildes(a || "").localeCompare(sinTildes(b || ""));
// Botones de planta del formulario; si el punto tiene una zona antigua (texto libre) se conserva como opción.
export const opcionesZona = actual => actual && !ZONAS_FORM.some(z => clave(z) === clave(actual)) ? [...ZONAS_FORM, actual] : ZONAS_FORM;
export const MAX_FOTOS = 3, MAX_B64 = 180000; // por punto; y tamaño máximo de cada foto (texto base64)
export const LIM = { zona: 60, titulo: 60, donde: 200, corta: 120, nota: 200, ref: 30 };

// Iconos dibujados (no emojis): se ven igual en cualquier móvil u ordenador.
export const ICONOS = {
  electricidad: "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path fill=\"currentColor\" d=\"M13.6 1.8 4.6 13.4h6L9.2 22.2l10.2-12.6h-6.3z\"/></svg>",
  fontaneria: "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path fill=\"currentColor\" d=\"M12 2C9.2 6 5.6 9.6 5.6 14a6.4 6.4 0 0 0 12.8 0C18.4 9.6 14.8 6 12 2z\"/></svg>",
  gas: "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path fill=\"currentColor\" d=\"M12.4 1.8c.5 3.2-1.4 4.8-3.1 6.9C7.6 10.8 6.2 12.6 6.2 15.2a5.9 5.9 0 0 0 11.8 0c0-2.200-1-3.700-2.100-5-.2 1.400-.9 2.300-1.900 2.700.6-3.700-.2-7.700-1.600-11.100z\"/></svg>",
  gasesmed: "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"9.8\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.4\"/><text x=\"6.6\" y=\"15.6\" font-family=\"Arial,Helvetica,sans-serif\" font-weight=\"800\" font-size=\"9.5\" fill=\"currentColor\">O<tspan font-size=\"6\" dy=\"1.8\">2</tspan></text></svg>",
  extra: "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path fill=\"currentColor\" d=\"M12 2a7 7 0 0 0-7 7c0 5.200 7 13 7 13s7-7.800 7-13a7 7 0 0 0-7-7zm0 9.500A2.500 2.500 0 1 1 12 6.500a2.500 2.500 0 0 1 0 5z\"/></svg>"
};
export const iconoDe = id => ICONOS[id] || ICONOS.extra;

// Nombres típicos para no tener que escribir: un toque y se rellena.
export const SUGERENCIAS = {
  electricidad: ["Cuadro general", "Cuadro de planta", "Cuadro de zona", "Interruptor general", "Grupo electrógeno", "SAI"],
  fontaneria: ["Llave general", "Llave de planta", "Llave de zona", "Llave de baño", "Sala de bombas"],
  gas: ["Llave general de gas", "Llave de cocina", "Llave de calderas", "Llave de zona", "Contador de gas"],
  gasesmed: ["Válvula de zona de oxígeno", "Válvula de zona de vacío", "Válvula de zona de aire", "Central de gases", "Alarma de zona"],
};
export const sugerencias = id => SUGERENCIAS[id] || ["Llave general", "Válvula de corte", "Cuadro de control"];

export const slugTipo = n => sinTildes(n).replace(/[^a-z0-9]/g, "").slice(0, 20);
// Tipos base + los que haya añadido el equipo (guardados como { slug: "Nombre" }).
export const tiposTodos = extra => [
  ...TIPOS_BASE,
  ...Object.entries(extra || {})
    .filter(([id, n]) => id && typeof n === "string" && n && !esBase(id))
    .sort((a, b) => sinTildes(a[1]).localeCompare(sinTildes(b[1])))
    .map(([id, nombre]) => ({ id, nombre })),
];
export const nombreTipo = (tipos, id) => tipos.find(t => t.id === id)?.nombre || id;

// Recorta y deja vacíos como null (en Firebase, null borra el campo).
export const limpiar = o => {
  const r = { tipo: String(o.tipo || "").trim() };
  for (const k of Object.keys(LIM)) r[k] = String(o[k] ?? "").trim().slice(0, LIM[k]) || null;
  return r;
};
export const errorPunto = o => {
  if (!o.tipo) return "Elige de qué suministro es.";
  if (!o.titulo || o.titulo.length < 3) return "Pon un nombre al punto (por ejemplo: «Llave general»).";
  if (!o.zona) return "Elige la planta (o «Exterior»).";
  if (!o.donde || o.donde.length < 3) return "Explica dónde está, para que otro compañero lo encuentre.";
  return "";
};

// «planta 3», «planta3», «sótano -1», «sotano 1»… se tratan como una sola palabra para poder encontrarlas escribas como escribas.
const unir = t => sinTildes(t).replace(/planta\s*(\d)/g, "planta$1").replace(/sotano\s*-?\s*(\d)/g, "sotano$1");
// La planta «en palabras»: P3 → «planta 3»; S-1 → «sótano 1». Así «planta 3» encuentra los puntos de P3.
const plantaEnPalabras = z => { const c = clave(z); let m; return (m = /^p(\d)$/.exec(c)) ? `planta${m[1]}` : (m = /^s-(\d)$/.exec(c)) ? `sotano${m[1]}` : c === "p-0" ? "planta0" : ""; };
// Palabras que no ayudan a buscar («llave DE corte», «zona SIN luz»).
const RELLENO = new Set(["de", "del", "la", "el", "los", "las", "y", "en", "para", "a", "un", "una", "sin", "con", "al", "que"]);
// Palabras que significan lo mismo para el equipo: buscar una encuentra las demás.
export const GRUPOS = [
  ["llave", "valvula", "paso", "corte"],
  ["cuadro", "armario", "cgbt", "electrico"],
  ["electricidad", "luz", "corriente", "tension", "apagon"],
  ["fontaneria", "agua", "fuga", "tuberia", "inundacion"],
  ["oxigeno", "o2", "vacio", "aire", "protoxido", "medicinal", "medicinales"],
];
const sinonimos = w => GRUPOS.find(g => g.includes(w)) || [w];
export const palabrasBusqueda = q => unir(q).trim().split(/\s+/).filter(w => w && !RELLENO.has(w));
const tipoDe = (p, tipos) => (tipos ? tipos.find(t => t.id === p.tipo) : TIPOS_BASE.find(t => t.id === p.tipo))?.nombre || "";
const indexar = (p, tipos) => { const txt = unir([p.titulo, p.zona, plantaEnPalabras(p.zona), p.donde, p.corta, p.nota, p.ref, tipoDe(p, tipos)].filter(Boolean).join(" ")); return { txt, toks: txt.split(/[^a-z0-9-]+/).filter(Boolean) }; };
// Una palabra coincide aunque esté en plural o singular («quirófanos» encuentra «quirófano»).
const coincide = (txt, w) => txt.includes(w) || (w.length > 3 && ((w.endsWith("es") && txt.includes(w.slice(0, -2))) || (w.endsWith("s") && txt.includes(w.slice(0, -1)))));
// Distancia de edición con tope: cuántas letras hay que cambiar para pasar de a a b.
export const distancia = (a, b, max) => {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]; let min = i;
    for (let j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); min = Math.min(min, cur[j]); }
    if (min > max) return max + 1; prev = cur;
  }
  return prev[b.length];
};
// Palabras largas: se perdonan erratas («quirofno» encuentra «quirófano»). Las palabras clave del equipo
// (llave, cuadro, corte…) se buscan exactas, para no confundir «corte» con «norte».
const tolerancia = w => /\d/.test(w) ? 0 : w.length >= 9 ? 2 : w.length >= 6 ? 1 : 0; // con números (planta3, sotano1) nunca: «planta1» no es una errata de «planta3»
const casaPalabra = (ix, w) => sinonimos(w).some(x => coincide(ix.txt, x)) || (!GRUPOS.some(g => g.includes(w)) && tolerancia(w) > 0 && ix.toks.some(t => distancia(t, w, tolerancia(w)) <= tolerancia(w)));

export const buscarPuntos = (pts, { q = "", tipo = "todo", zona = "", verBajas = false, tipos = null } = {}) => {
  const ws = palabrasBusqueda(q), z = sinTildes(zona).trim();
  return Object.entries(pts || {})
    .filter(([, p]) => p && (verBajas || !p.baja) && (tipo === "todo" || p.tipo === tipo) && (!z || sinTildes(p.zona).trim() === z))
    .filter(([, p]) => { if (!ws.length) return true; const ix = indexar(p, tipos); return ws.every(w => casaPalabra(ix, w)); })
    .sort((a, b) => cmpZona(a[1].zona, b[1].zona) || sinTildes(a[1].titulo).localeCompare(sinTildes(b[1].titulo)));
};
// Agrupa resultados ya ordenados por zona: [{ zona, items: [[id, p], ...] }]
export const agruparPorZona = res => {
  const g = [];
  for (const it of res) { const z = it[1].zona || ""; if (!g.length || g[g.length - 1].zona !== z) g.push({ zona: z, items: [] }); g[g.length - 1].items.push(it); }
  return g;
};
// Zonas distintas que existen (de un tipo, o de todos si tipo es null), ordenadas.
export const zonasDe = (pts, tipo = null, verBajas = false) => {
  const m = new Map();
  for (const p of Object.values(pts || {})) if (p && p.zona && (verBajas || !p.baja) && (!tipo || p.tipo === tipo) && !m.has(sinTildes(p.zona).trim())) m.set(sinTildes(p.zona).trim(), p.zona.trim());
  return [...m.values()].sort(cmpZona);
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
  return { nivel: viejo ? "viejo" : "ok", texto: (viejo ? "⚠ Comprobado " : "✓ Comprobado ") + haceTiempo(p.okT, ahora) };
};
export const fechaCorta = (t, d = new Date(t)) => `${d.getDate()}/${d.getMonth() + 1} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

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
