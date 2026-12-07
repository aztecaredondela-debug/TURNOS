// Prueba de humo de Oficios varios > Pinturas: ejecuta oficios.js en modo demostración con un DOM falso.
// Uso: node tests/oficios-pinturas.mjs
const els = {};
const mk = id => ({ id, value: "", hidden: false, textContent: "", children: [], className: "", dataset: {}, style: {},
  classList: { toggle() {}, add() {}, remove() {} }, attrs: {},
  replaceChildren(...k) { this.children = k.flat(); }, append(...k) { this.children.push(...k); },
  setAttribute(k, v) { this.attrs[k] = v; }, scrollIntoView() {}, focus() {}, addEventListener() {} });
globalThis.document = { getElementById: id => els[id] ??= mk(id), createElement: t => mk(t), querySelectorAll: () => [] };
const opened = [], alerts = []; let confirmRes = false, promptRes = "1";
globalThis.window = { __DEMO: true, open: u => opened.push(u) };

globalThis.alert = m => alerts.push(m); globalThis.confirm = () => confirmRes; globalThis.prompt = () => promptRes;
let fallos = 0; const t = (n, c) => { if (!c) { fallos++; console.log("FALLO", n); } };
await import(new URL("../oficios.js", import.meta.url).href);
const texto = e => typeof e === "string" ? e : (e?.children || []).map(texto).join(" ");
const $ = id => els[id] ?? (els[id] = mk(id));
t("lista inicial: 2 pinturas demo (15 L y 750 ml)", $("pblist").children.length === 2);
t("pendientes de llegar: 1", $("ppend").children.length === 1);
// alta nueva
$("fMin").value = "2"; $("fStk").value = "6"; Object.assign($("fN"), { value: "Gris oscuro" }); $("fR").value = "ral 7016"; $("fQ").value = "5"; $("fU").value = "L";
await $("fS").onclick();
t("alta: ahora 3 pinturas", $("pblist").children.length === 3);
// duplicado (misma pintura y mismo envase, escrito como 5000 ml)
$("fN").value = "gris oscuro"; $("fR").value = "7016"; $("fQ").value = "5000"; $("fU").value = "ml";
await $("fS").onclick();
t("duplicado detectado aunque cambie la unidad", alerts.some(a => a.includes("ya está dada de alta")) && $("pblist").children.length === 3);
// mismo color con otro envase sí se permite
$("fQ").value = "750"; await $("fS").onclick();
t("otro envase del mismo color: se permite", $("pblist").children.length === 4);
// validaciones
alerts.length = 0; $("fN").value = "Rojo"; $("fR").value = "12"; $("fQ").value = "1"; await $("fS").onclick();
t("RAL mal escrito se rechaza", alerts.some(a => a.includes("4 cifras")));
alerts.length = 0; $("fR").value = ""; $("fC").value = ""; await $("fS").onclick();
t("sin RAL ni código se rechaza", alerts.some(a => a.includes("RAL o el código")));
alerts.length = 0; $("fC").value = "X1"; $("fQ").value = ""; await $("fS").onclick();
t("sin envase se rechaza", alerts.some(a => a.includes("tamaño del envase")));
// buscar
$("pbq").value = "15 l"; $("pbq").oninput();
t("búsqueda por envase", $("pblist").children.length >= 1);
$("pbq").value = "9010"; $("pbq").oninput();
t("búsqueda por RAL: 2 blancas", $("pblist").children.length === 2);
// pedir: ya hay un pedido abierto de la de 15 L
const card15 = $("pblist").children.find(c => texto(c).includes("15 L"));
const botones = card => card.children[card.children.length - 1].children;
promptRes = "2"; confirmRes = false;
const antes = opened.length;
botones(card15)[0].onclick();
await new Promise(r => setTimeout(r, 20));
t("ya pedida: si no confirma, no se pide otra vez", opened.length === antes && $("ppend").children.length === 1);
confirmRes = true; botones(card15)[0].onclick();
await new Promise(r => setTimeout(r, 20));
t("confirmado: se registra y se abre WhatsApp con el envase", opened.length === antes + 1 && decodeURIComponent(opened.at(-1)).includes("ENVASE 15 L") && decodeURIComponent(opened.at(-1)).includes("2 ×"));
t("pendientes de llegar: ahora 2", $("ppend").children.length === 2);
// marcar como llegado
$("ppend").children[0].children.at(-1).children[0].onclick();
await new Promise(r => setTimeout(r, 20));
t("llegada: baja de pendientes", $("ppend").children.length === 1);
// 750 ml no estaba pedida: no avisa, pide directo
confirmRes = false; promptRes = "3";
const card750 = $("pblist").children.find(c => texto(c).includes("750 ml"));
const n0 = opened.length; botones(card750)[0].onclick(); await new Promise(r => setTimeout(r, 20));
t("la de 750 ml sin pedido previa se pide sin aviso", opened.length === n0 + 1 && decodeURIComponent(opened.at(-1)).includes("ENVASE 750 ml"));
// cantidad inválida
promptRes = "0"; confirmRes = true; alerts.length = 0; botones(card750)[0].onclick();
t("cantidad 0 rechazada", alerts.some(a => a.includes("entre 1 y 99")));
console.log(fallos ? "FALLOS: " + fallos : "prueba de humo correcta");
process.exit(fallos ? 1 : 0);
