// Página Cursos: una etiqueta por curso con sus respuestas (las edita solo el administrador).
// Usa la misma base de datos y el mismo acceso que Turnos: si el móvil ya entró en Turnos con el código del equipo, entra directo.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getDatabase, ref, set, push, update, onValue, get } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { firebaseConfig } from "./firebase-config.js?v=16";
import { limpiarWhatsApp } from "./texto.js?v=16";

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const $ = id => document.getElementById(id);
// Crea elementos con textContent/append: el texto nunca se interpreta como HTML
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") e.className = v; else if (k.startsWith("on")) e[k] = v; else e.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c != null) e.append(c);
  return e;
}

const me = localStorage.getItem("turnos_me"); // la misma persona que entró en Turnos
let ops = {}, cursos = {};
const abiertos = new Set(); // cursos desplegados (se conservan al llegar datos nuevos)

let modalProtegido = false;
const cerrar = () => { $("modal").hidden = true; modalProtegido = false; };
$("modal").onclick = e => { if (e.target === $("modal") && !modalProtegido) cerrar(); };
$("cursoBuscar").oninput = () => renderCursos();

function renderCursos() {
  const admin = !!ops[me]?.admin, cont = $("listaCursos"); cont.innerHTML = "";
  const q = $("cursoBuscar").value.trim().toLowerCase();
  if (admin) cont.append(h("button", { class: "btn-sync", style: "margin-bottom:14px", onclick: () => editarCurso(null) }, "➕ Añadir curso"));
  const lista = Object.entries(cursos)
    .map(([id, c]) => [id, { nombre: c.nombre ?? "(sin nombre)", texto: c.texto ?? "" }])
    .filter(([, c]) => !q || c.nombre.toLowerCase().includes(q) || c.texto.toLowerCase().includes(q))
    .sort((a, b) => a[1].nombre.localeCompare(b[1].nombre, "es"));
  if (!lista.length) {
    cont.append(h("div", { class: "vacio" }, q ? "Ningún curso coincide con la búsqueda." : "Todavía no hay cursos." + (admin ? " Pulsa «Añadir curso» para crear el primero." : "")));
    return;
  }
  lista.forEach(([id, c]) => {
    const abierto = q ? true : abiertos.has(id); // al buscar, se despliegan los que coinciden
    cont.append(h("div", { class: "curso" },
      h("div", { class: "curso-cab" },
        h("button", { class: "curso-tit", "aria-expanded": String(abierto), onclick: () => { abiertos.has(id) ? abiertos.delete(id) : abiertos.add(id); renderCursos(); } },
          `${abierto ? "▾" : "▸"} ${c.nombre}`),
        admin ? h("div", { class: "acc" },
          h("button", { class: "sec", "aria-label": "Editar curso", onclick: () => editarCurso(id) }, "✏️"),
          h("button", { class: "bad", "aria-label": "Eliminar curso", onclick: () => borrarCurso(id) }, "✕")) : null),
      abierto ? h("div", { class: "curso-txt" }, c.texto || "(Todavía sin respuestas)") : null));
  });
}

function editarCurso(id) { // id === null: curso nuevo
  const c = id === null ? { nombre: "", texto: "" } : cursos[id];
  const body = $("modalBody"); body.innerHTML = "";
  const nombre = h("input", { value: c.nombre ?? "", maxlength: "80", placeholder: "Nombre del curso" });
  const texto = h("textarea", { class: "area-curso", placeholder: "Pega aquí las respuestas copiadas de WhatsApp" });
  texto.value = c.texto ?? "";
  const contador = h("small", { style: "color:#888;display:block;margin:-8px 0 10px" });
  const actualizar = () => { contador.textContent = `${texto.value.length} de 30000 caracteres`; };
  texto.oninput = actualizar; actualizar();
  modalProtegido = true; // no se cierra al tocar fuera, para no perder lo pegado
  body.append(h("h3", {}, id === null ? "Añadir curso" : "Editar curso"),
    h("label", {}, "Nombre del curso"), nombre,
    h("label", {}, "Respuestas"), texto, contador,
    h("div", { class: "row" }, h("button", { class: "sec", onclick: () => { texto.value = limpiarWhatsApp(texto.value); actualizar(); } }, "🧹 Quitar fechas y nombres de WhatsApp")),
    h("div", { class: "row" },
      h("button", { class: "ok", onclick: async () => {
        if (!nombre.value.trim()) return alert("Pon el nombre del curso.");
        if (texto.value.length > 30000) return alert("El texto es demasiado largo (máximo 30000 caracteres). Divídelo en dos cursos.");
        const datos = { nombre: nombre.value.trim(), texto: texto.value.trim() };
        if (id === null) await push(ref(db, "cursos"), { ...datos, t: Date.now() });
        else await update(ref(db, "cursos/" + id), datos);
        cerrar();
      } }, "Guardar"),
      h("button", { class: "sec", onclick: () => { if (texto.value === (c.texto ?? "") && nombre.value === (c.nombre ?? "") || confirm("¿Cerrar sin guardar los cambios?")) cerrar(); } }, "Cancelar")));
  $("modal").hidden = false;
}

async function borrarCurso(id) {
  if (!confirm(`¿Eliminar el curso «${cursos[id]?.nombre ?? ""}» y todas sus respuestas?`)) return;
  abiertos.delete(id);
  await set(ref(db, "cursos/" + id), null);
}

const errLectura = ruta => e => window.mostrarError?.(`No se pueden leer los datos (${ruta}): ${e.message}. Revisa que las reglas de Firebase estén publicadas.`);

function iniciar() {
  $("aviso").hidden = true; $("contenido").hidden = false;
  onValue(ref(db, "operarios"), s => { ops = s.val() || {}; renderCursos(); }, errLectura("operarios"));
  onValue(ref(db, "cursos"), s => { cursos = s.val() || {}; renderCursos(); }, errLectura("cursos"));
}

signInAnonymously(getAuth(app)).then(async cred => {
  const snap = await get(ref(db, "miembros/" + cred.user.uid));
  if (snap.exists()) iniciar();
  else $("aviso").replaceChildren("Para ver los cursos, primero entra en ", h("a", { href: "turnos.html", style: "color:var(--color-m)" }, "Turnos"), " y escribe el código del equipo. Solo hace falta una vez.");
}).catch(e => {
  const m = "No se pudo conectar con Firebase: " + e.message;
  $("aviso").textContent = m; window.mostrarError?.(m);
});
