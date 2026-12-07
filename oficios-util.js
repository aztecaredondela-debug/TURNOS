// Funciones puras de Oficios varios (se prueban con node tests/guia.js)
export const URG = { b: "Baja", m: "Media", a: "Alta" };
export const telWA = t => { const d = String(t || "").replace(/\D/g, ""); return /^[67]\d{8}$/.test(d) ? "34" + d : /^\d{11,15}$/.test(d) ? d : ""; };
export const waURL = (t, s) => { const n = telWA(t); return n ? `https://wa.me/${n}?text=${encodeURIComponent(s)}` : ""; };
export const tiempo = t => { const d = new Date(t), p = n => String(n).padStart(2, "0"); return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`; };
export const msgInc = (i, quien) => `Incidencia (${URG[i.urg]}) - ${i.ubic}\n${i.texto}\nEnviado por ${quien}, ${tiempo(i.t)}`;
export const msgRelevo = (r, quien) => `Relevo - ${r.ubic}\n${r.texto}\nEnviado por ${quien}, ${tiempo(r.t)}`;
export const CATS = ["Camas", "Sillones", "Sillas", "Tornillería", "Ruedas", "Varios"];
export const numOK = n => /^(\d{6}|\d{8})$/.test(String(n));
export const sinTildes = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const buscar = (art, q, max = 20) => { q = sinTildes(String(q).trim()); if (!q) return []; const ws = q.split(/\s+/);
  return Object.entries(art).filter(([n, a]) => /^\d+$/.test(q) ? n.includes(q) : ws.every(w => sinTildes(a.desc + " " + a.cat).includes(w))).slice(0, max); };
export const msgPedido = (l, zona, quien, t) => `Pedido almacén - ${zona}\n` + l.map(x => `${x.n} · ${x.d} · ${x.q} uds`).join("\n") + `\nPide: ${quien}, ${tiempo(t)}`;

// ---------- Pinturas
// El envase forma parte de la identidad de la pintura: 15 L y 750 ml son artículos distintos.
const UNI = { L: 1000, ml: 1, kg: 1000, g: 1 }, UBASE = { L: "ml", ml: "ml", kg: "g", g: "g" };
export const UNIDADES = ["L", "ml", "kg", "g"];
export const normRAL = s => { const m = String(s || "").toUpperCase().replace(/\s+/g, "").match(/^(?:RAL)?(\d{4})$/); return m ? "RAL " + m[1] : ""; };
export const numES = v => { const n = parseFloat(String(v).trim().replace(",", ".")); return isFinite(n) ? n : NaN; };
export const fmtEnvase = (q, u) => String(q).replace(".", ",") + " " + u;
const baseEnvase = (q, u) => Math.round(q * UNI[u]);
export const claveEnvase = (q, u) => UBASE[u] + ":" + baseEnvase(q, u);
export const clavePintura = p => [sinTildes(p.nombre || ""), p.ral || "", sinTildes(p.codigo || ""), sinTildes(p.marca || ""), sinTildes(p.acabado || ""), claveEnvase(p.fq, p.fu)].join("|");
export const descPintura = p => [p.nombre, p.ral, p.codigo && "cód. " + p.codigo, p.marca, p.acabado].filter(Boolean).join(" · ") + " · ENVASE " + fmtEnvase(p.fq, p.fu);
export const msgPintura = (p, cant, quien, t, extra) => `Pedido de pintura\n${cant} × ${descPintura(p)}\nPide: ${quien}, ${tiempo(t)}` + (extra ? "\n" + extra : "");
export const buscarPintura = (pin, q, verBajas = false) => {
  const ws = sinTildes(String(q).trim()).split(/\s+/).filter(Boolean);
  return Object.entries(pin).filter(([, p]) => (verBajas || !p.baja) &&
    ws.every(w => sinTildes([p.nombre, p.ral, p.codigo, p.marca, p.tipo, p.acabado, p.ubic, fmtEnvase(p.fq, p.fu)].filter(Boolean).join(" ")).includes(w)))
    .sort((a, b) => sinTildes(a[1].nombre).localeCompare(sinTildes(b[1].nombre), "es") || baseEnvase(a[1].fq, a[1].fu) - baseEnvase(b[1].fq, b[1].fu));
};
export const pedidosAbiertos = (pp, id) => Object.entries(pp).filter(([, o]) => o.pintura === id && o.estado === "pedido").sort((a, b) => b[1].t - a[1].t);

// ---------- Artículos por grupos (Pinturas, Camas, Sofás…)
// Pinturas conserva su propio catálogo (pinturas/). El resto de grupos comparten catalogo/{id} con el campo grupo.
export const GRUPOS_ART = [["pinturas", "Pinturas"], ["camas", "Camas"], ["sofas", "Sofás"], ["sillas", "Sillas de ruedas"], ["consumibles", "Consumibles"]];
export const slugGrupo = n => sinTildes(n).replace(/[^a-z0-9]/g, "").slice(0, 20);
export const gruposArt = extra => {
  const base = GRUPOS_ART.map(([k, n]) => ({ k, n })), ks = new Set(base.map(g => g.k));
  const ex = Object.entries(extra || {}).filter(([k, n]) => !ks.has(k) && typeof n === "string" && n).map(([k, n]) => ({ k, n }))
    .sort((a, b) => sinTildes(a.n).localeCompare(sinTildes(b.n), "es"));
  return [...base, ...ex];
};
export const claveArt = a => [a.grupo || "", sinTildes(a.nombre || ""), a.num || "", sinTildes(a.marca || "")].join("|");
export const descArt = a => [a.nombre, a.num && "nº " + a.num, a.marca].filter(Boolean).join(" · ");
export const msgArt = (a, grupo, cant, quien, t, extra) => `Pedido de ${grupo}\n${cant} × ${descArt(a)}\nPide: ${quien}, ${tiempo(t)}` + (extra ? "\n" + extra : "");
export const buscarArt = (cat, grupo, q, verBajas = false) => {
  const ws = sinTildes(String(q).trim()).split(/\s+/).filter(Boolean);
  return Object.entries(cat).filter(([, a]) => a.grupo === grupo && (verBajas || !a.baja) &&
    ws.every(w => sinTildes([a.nombre, a.num, a.marca, a.ubic].filter(Boolean).join(" ")).includes(w)))
    .sort((a, b) => sinTildes(a[1].nombre).localeCompare(sinTildes(b[1].nombre), "es"));
};
export const pedidosAbiertosArt = (pc, id) => Object.entries(pc).filter(([, o]) => o.art === id && o.estado === "pedido").sort((a, b) => b[1].t - a[1].t);

// ---------- Stock mínimo: el operario apunta cuántos quedan; al llegar al mínimo salta el aviso
export const parseStock = v => { const s = String(v).trim(); return /^\d{1,4}$/.test(s) ? parseInt(s, 10) : null; };
export const stockBajo = a => Number.isInteger(a.stock) && Number.isInteger(a.min) && a.stock <= a.min;
export const sugerido = a => Math.max(a.min * 2 - a.stock, 1); // unidades para volver a tener el doble del mínimo
export const avisoStock = a => `⚠️ Stock bajo: quedan ${a.stock} (mínimo ${a.min})`;
export const bajosMinimo = (pin, cat) => [...Object.entries(pin).map(([id, a]) => ({ tipo: "pin", id, a })), ...Object.entries(cat).map(([id, a]) => ({ tipo: "cat", id, a }))]
  .filter(x => !x.a.baja && stockBajo(x.a)).sort((p, q) => (p.a.stock - p.a.min) - (q.a.stock - q.a.min));
