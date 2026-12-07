// Prueba de humo del stock mínimo: ejecuta oficios.js en modo demostración con un DOM falso.
// Uso: node tests/oficios-stock.mjs
const els = {};
const mk = id => ({ id, value: "", hidden: false, textContent: "", children: [], className: "", dataset: {}, style: {},
  classList: { toggle() {}, add() {}, remove() {} }, attrs: {},
  replaceChildren(...k) { this.children = k.flat(); }, append(...k) { this.children.push(...k); },
  setAttribute(k, v) { this.attrs[k] = v; }, scrollIntoView() {}, focus() {}, addEventListener() {} });
globalThis.document = { getElementById: id => els[id] ??= mk(id), createElement: t => mk(t), querySelectorAll: () => [] };
const opened = [], alerts = []; let confirmRes = false, promptRes = "1", confirms = 0;
globalThis.window = { __DEMO: true, open: u => opened.push(decodeURIComponent(u)) };
globalThis.alert = m => alerts.push(m); globalThis.confirm = () => { confirms++; return confirmRes; }; globalThis.prompt = () => promptRes;
let fallos = 0; const t = (n, c) => { if (!c) { fallos++; console.log("FALLO", n); } };
const esp = () => new Promise(r => setTimeout(r, 20));
const u = await import(new URL("../oficios-util.js", import.meta.url).href);
await import(new URL("../oficios.js", import.meta.url).href);
const $ = id => els[id] ?? (els[id] = mk(id));
const texto = e => typeof e === "string" ? e : (e?.children || []).map(texto).join(" ") + " " + (e?.textContent || "");
const stk = card => card.children.find(c => c.className === "stk").children;
const botones = card => card.children[card.children.length - 1].children;
const cartaDe = (lista, txt) => lista.children.find(c => texto(c).includes(txt));

// ---- util
t("parseStock: solo enteros 0–9999", u.parseStock("0") === 0 && u.parseStock(" 12 ") === 12 && u.parseStock("") === null && u.parseStock("-1") === null && u.parseStock("2,5") === null && u.parseStock("12345") === null);
t("stockBajo: al llegar al mínimo o por debajo", u.stockBajo({ stock: 3, min: 3 }) && u.stockBajo({ stock: 0, min: 2 }) && !u.stockBajo({ stock: 4, min: 3 }) && !u.stockBajo({ min: 3 }) && !u.stockBajo({ stock: 1 }));
t("sugerido: hasta el doble del mínimo, mínimo 1", u.sugerido({ stock: 2, min: 3 }) === 4 && u.sugerido({ stock: 0, min: 0 }) === 1);
t("el mensaje al encargado lleva el aviso", /Stock bajo: quedan 2 \(mínimo 3\)/.test(u.msgArt({ nombre: "X" }, "Camas", 1, "Ana", 0, u.avisoStock({ stock: 2, min: 3 }))) && !/Stock/.test(u.msgArt({ nombre: "X" }, "Camas", 1, "Ana", 0)));

// ---- alerta de arranque (demo: pintura 15 L con 2 y mínimo 3)
t("alerta visible con stock bajo", $("alerta").hidden === false && texto($("alerta")).includes("Stock bajo"));
t("la pestaña avisa", /⚠️/.test($("tPin").textContent) || texto($("alerta")).includes("ya pedido"));
t("la tarjeta de pintura muestra «Quedan»", texto(cartaDe($("pblist"), "15 L")).includes("Quedan: 2 · mín. 3"));

// ---- crear un artículo: mínimo y stock obligatorios
$("agr").children[1].onclick();
$("gnew").onclick(); $("gN").value = "Colchón"; $("gMin").value = ""; $("gStk").value = "3"; await $("gS").onclick();
t("sin mínimo se rechaza", alerts.some(a => a.includes("stock mínimo")));
alerts.length = 0; $("gMin").value = "2"; $("gStk").value = ""; await $("gS").onclick();
t("sin stock actual se rechaza", alerts.some(a => a.includes("cuántas unidades hay ahora")));
alerts.length = 0; $("gStk").value = "x"; await $("gS").onclick();
t("stock no numérico se rechaza", alerts.length === 1);
$("gStk").value = "3"; await $("gS").onclick(); await esp();
let col = cartaDe($("gblist"), "Colchón");
t("artículo creado con su stock", col && texto(col).includes("Quedan: 3 · mín. 2"));

// ---- operario coge uno: 3 → 2 (llega al mínimo) y salta la aviso
confirmRes = false; confirms = 0;
stk(col)[0].onclick(); await esp();
col = cartaDe($("gblist"), "Colchón");
t("−1 baja el stock a 2 y pregunta si pedir", texto(col).includes("Quedan: 2") && confirms === 1);
t("tarjeta marcada como stock bajo", /bajo/.test(col.className) && texto(col).includes("Stock bajo: quedan 2"));
t("aparece en la alerta general", texto($("alerta")).includes("Colchón") && $("alerta").hidden === false);
t("no se envió nada al decir que no", opened.length === 0);

// ---- subir de 1 a 2 no vuelve a preguntar si ya estaba bajo; bajar a 1 tampoco (ya estaba bajo)
confirms = 0; stk(col)[0].onclick(); await esp();
t("ya estaba bajo: no vuelve a preguntar", confirms === 0);
stk(cartaDe($("gblist"), "Colchón"))[2].onclick(); await esp(); stk(cartaDe($("gblist"), "Colchón"))[2].onclick(); await esp();
col = cartaDe($("gblist"), "Colchón");
t("+1 dos veces: 3, sale de la alerta", texto(col).includes("Quedan: 3") && !texto($("alerta")).includes("Colchón"));

// ---- baja otra vez y esta vez sí se pide al encargado
confirmRes = true; promptRes = "4";
stk(col)[0].onclick(); await esp();
t("pide al encargado con el aviso de stock", opened.length === 1 && opened[0].includes("4 × Colchón") && opened[0].includes("Stock bajo: quedan 2 (mínimo 2)"));
col = cartaDe($("gblist"), "Colchón");
t("queda como ya pedido", texto(col).includes("Ya pedido"));
t("la alerta lo marca como ya pedido", texto($("alerta")).includes("ya pedido"));

// ---- fijar cantidad exacta
promptRes = "7"; stk(col)[1].onclick(); await esp();
t("fijar «quedan 7»", texto(cartaDe($("gblist"), "Colchón")).includes("Quedan: 7"));
alerts.length = 0; promptRes = "abc"; stk(cartaDe($("gblist"), "Colchón"))[1].onclick();
t("cantidad inválida rechazada", alerts.some(a => a.includes("número entero")));
promptRes = "0"; stk(cartaDe($("gblist"), "Colchón"))[0].onclick(); // no debe bajar de 0 ni romper
// ---- llegada: suma al stock
promptRes = "5"; confirmRes = false;
const antes = texto(cartaDe($("gblist"), "Colchón")).match(/Quedan: (\d+)/)[1] | 0;
$("gpend").children[0].children.at(-1).children[0].onclick(); await esp();
t("«Ha llegado» suma las unidades al stock", texto(cartaDe($("gblist"), "Colchón")).includes("Quedan: " + (antes + 5)) && texto($("gpend")).includes("Nada pendiente"));

// ---- pinturas: mismo comportamiento
$("agr").children[0].onclick();
const p15 = cartaDe($("pblist"), "15 L");
t("pinturas: −1 con 2 y mínimo 3 no vuelve a preguntar (ya estaba bajo)", (confirms = 0, stk(p15)[0].onclick(), await esp(), confirms === 0));
t("pinturas: el aviso sigue visible", texto(cartaDe($("pblist"), "15 L")).includes("Quedan: 1"));
$("pnew").onclick(); $("fN").value = "Verde"; $("fR").value = "6005"; $("fQ").value = "5"; $("fU").value = "L"; $("fMin").value = ""; $("fStk").value = "4";
alerts.length = 0; await $("fS").onclick();
t("pintura sin mínimo se rechaza", alerts.some(a => a.includes("stock mínimo")));
$("fMin").value = "2"; await $("fS").onclick(); await esp();
t("pintura creada con stock", texto(cartaDe($("pblist"), "Verde")).includes("Quedan: 4 · mín. 2"));

console.log(fallos ? "FALLOS: " + fallos : "prueba de stock correcta");
process.exit(fallos ? 1 : 0);
