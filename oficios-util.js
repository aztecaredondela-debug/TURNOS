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
export const msgPintura = (p, cant, quien, t) => `Pedido de pintura\n${cant} × ${descPintura(p)}\nPide: ${quien}, ${tiempo(t)}`;
export const buscarPintura = (pin, q, verBajas = false) => {
  const ws = sinTildes(String(q).trim()).split(/\s+/).filter(Boolean);
  return Object.entries(pin).filter(([, p]) => (verBajas || !p.baja) &&
    ws.every(w => sinTildes([p.nombre, p.ral, p.codigo, p.marca, p.tipo, p.acabado, p.ubic, fmtEnvase(p.fq, p.fu)].filter(Boolean).join(" ")).includes(w)))
    .sort((a, b) => sinTildes(a[1].nombre).localeCompare(sinTildes(b[1].nombre), "es") || baseEnvase(a[1].fq, a[1].fu) - baseEnvase(b[1].fq, b[1].fu));
};
export const pedidosAbiertos = (pp, id) => Object.entries(pp).filter(([, o]) => o.pintura === id && o.estado === "pedido").sort((a, b) => b[1].t - a[1].t);
