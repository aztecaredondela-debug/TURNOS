// Prueba de humo de Oficios varios > Artículos (grupos): ejecuta oficios.js en modo demostración con un DOM falso.
// Uso: node tests/oficios-articulos.mjs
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
const esp = () => new Promise(r => setTimeout(r, 20));
const { gruposArt, slugGrupo } = await import(new URL("../oficios-util.js", import.meta.url).href);
await import(new URL("../oficios.js", import.meta.url).href);
const $ = id => els[id] ?? (els[id] = mk(id));
const texto = e => typeof e === "string" ? e : (e?.children || []).map(texto).join(" ");
const botones = card => card.children[card.children.length - 1].children;

t("grupos base: 5", gruposArt({}).length === 5 && gruposArt({}).map(g => g.n).join() === "Pinturas,Camas,Sofás,Sillas de ruedas,Consumibles");
t("slug sin tildes ni espacios, máx. 20", slugGrupo("Sillas de ruedas ñ") === "sillasderuedasn" && slugGrupo("Colchones Antiescaras Grandes").length === 20);
t("pestaña de grupos: 5 + botón Grupo (admin)", $("agr").children.length === 6);
t("empieza en Pinturas", $("vPinturas").hidden === false && $("vGen").hidden === true && $("pblist").children.length === 2);
// ir a Camas
$("agr").children[1].onclick(); 
t("Camas: se ve el grupo genérico y 1 artículo demo", $("vGen").hidden === false && $("vPinturas").hidden === true && $("gblist").children.length === 1);
t("Camas no mezcla consumibles", !texto($("gblist")).includes("Guantes"));
// alta
$("gMin").value = "1"; $("gStk").value = "3"; $("gN").value = "Colchón antiescaras"; $("gC").value = "12345"; await $("gS").onclick();
t("número de almacén inválido se rechaza", alerts.some(a => a.includes("6 u 8 cifras")) && $("gblist").children.length === 1);
$("gC").value = "654321"; await $("gS").onclick(); await esp();
t("alta: ahora 2 en Camas", $("gblist").children.length === 2);
$("gN").value = "colchón antiescaras"; await $("gS").onclick();
t("duplicado detectado", alerts.some(a => a.includes("ya está dado de alta")) && $("gblist").children.length === 2);
alerts.length = 0; $("gN").value = ""; await $("gS").onclick();
t("sin nombre se rechaza", alerts.some(a => a.includes("nombre o modelo")));
// buscar
$("gbq").value = "654321"; $("gbq").oninput();
t("búsqueda por número", $("gblist").children.length === 1);
$("gbq").value = ""; $("gbq").oninput();
// pedir
const cama = $("gblist").children.find(c => texto(c).includes("Cama eléctrica"));
promptRes = "2"; botones(cama)[0].onclick(); await esp();
t("pedir: se registra y se abre WhatsApp", opened.length === 1 && decodeURIComponent(opened[0]).includes("Pedido de Camas") && decodeURIComponent(opened[0]).includes("2 ×"));
t("pendiente de llegar: 1", $("gpend").children.length === 1 && texto($("gpend")).includes("2 × Cama eléctrica"));
const cama2 = $("gblist").children.find(c => texto(c).includes("Cama eléctrica"));
t("la tarjeta avisa de que ya está pedida", texto(cama2).includes("Ya pedido"));
confirmRes = false; botones(cama2)[0].onclick(); await esp();
t("ya pedida: sin confirmar no se pide otra vez", opened.length === 1);
promptRes = "0"; confirmRes = true; alerts.length = 0; botones(cama2)[0].onclick();
t("cantidad 0 rechazada", alerts.some(a => a.includes("entre 1 y 99")));
$("gpend").children[0].children.at(-1).children[0].onclick(); await esp();
t("llegada: baja de pendientes", texto($("gpend")).includes("Nada pendiente"));
// otros grupos no se ven afectados
$("agr").children[4].onclick();
t("Consumibles: solo sus artículos", $("gblist").children.length === 1 && texto($("gblist")).includes("Guantes") && texto($("gpend")).includes("Nada pendiente"));
// grupo nuevo (admin)
promptRes = "Colchones"; $("agr").children[5].onclick(); await esp();
t("grupo nuevo creado y seleccionado", gruposArt({ colchones: "Colchones" }).length === 6 && $("agr").children.length === 7 && $("vGen").hidden === false);
$("agr").children[5].onclick(); await esp();
t("grupo nuevo vacío", texto($("gblist")).includes("Todavía no hay artículos"));
promptRes = "colchónes"; alerts.length = 0; $("agr").children[6].onclick();
promptRes = "Colchones"; $("agr").children[6].onclick();
t("grupo repetido se rechaza", alerts.some(a => a.includes("Ya existe")));
// volver a pinturas
$("agr").children[0].onclick();
t("volver a Pinturas funciona igual", $("vPinturas").hidden === false && $("pblist").children.length === 2);
console.log(fallos ? "FALLOS: " + fallos : "prueba de artículos correcta");
process.exit(fallos ? 1 : 0);
