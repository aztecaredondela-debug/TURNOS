# Mantenimiento Povisa

Calendario de turnos para el equipo: cada persona ve su calendario, quién trabaja cada día, deja notas y pide o acepta cambios de turno en tiempo real.

Web estática (GitHub Pages) + Firebase Realtime Database.

## Puesta en marcha
1. Crea un proyecto en Firebase y una **Realtime Database**.
2. En **Authentication > Sign-in method** activa **Anónimo**.
3. Copia el contenido de `database.rules.json` en **Realtime Database > Reglas** y publícalo.
4. Registra una app web y pega su configuración en `firebase-config.js`.
5. Sube el repositorio y activa **Settings > Pages** (rama `main`, carpeta raíz).
6. En Authentication > Settings > Dominios autorizados, añade `TU_USUARIO.github.io`.

## Estructura
- `index.html`: pantalla de inicio con las tarjetas (Técnica, Turnos, Cursos, Combustible, Electromecánica y Oficios varios) y el bloque de avisos del BOE. Es la página que se abre al entrar.
- `oficios.html` + `oficios.js` + `oficios-util.js`: Oficios varios. Comunicaciones (relevos e incidencias), Pedidos al almacén y **Pinturas** (catálogo con RAL, código y envase, y control de lo ya pedido). Pruebas: `node tests/guia.js` y `node tests/oficios-pinturas.mjs`.
- `turnos.html` + `app.js`: la app de turnos de siempre (antes era `index.html`). Los datos de Firebase y del móvil no cambian.
- `cursos.html` + `cursos.js`: pestaña Cursos, ahora en página propia (mismos datos `cursos/` de Firebase, mismo acceso con el código del equipo).
- `combustible.html`: Combustible en página propia, abierta a todos (no usa Firebase).
- `tecnica.html`: Guía Técnica (calculadoras, normativa y esquemas). Funciona sin cuenta y sin conexión a Firebase. Pruebas: `node tests/guia.js`.
- `ciclo.js`: ciclo de 70 días y cálculo del turno (sin dependencias).
- `combustible.js` y `combustible-logica.js`: página **⛽ Combustible** (mapa, precios y lista de Pontevedra).
- `.github/workflows/combustible.yml`: programa de GitHub que cada 3 horas descarga los precios del Ministerio y los guarda en `data/combustible-36.json`.
- `texto.js`: limpia el texto copiado desde WhatsApp (quita fecha, hora y nombre).
- `festivos.js`: festivos de 2026 con los que arranca la app. A partir de ahí se gestionan desde la pestaña **Festivos** (solo administrador).
- `app.js`: interfaz y Firebase.
- `database.rules.json`: reglas de seguridad.
- `manifest.json`, `icon-*.png`, `apple-touch-icon.png`: nombre e icono al añadir la web a la pantalla de inicio.

## Modelo de datos
- `operarios/{id}`: nombre, grupo (`electromecanicos`, `electromedicina`, `oficios`; sin grupo = electromecánicos), tipo (turno; sin tipo = rotativo), ref (fecha), idx (posición en su ciclo), pinHash. Grupos y turnos se definen en `GRUPOS` y `TIPOS_TURNO` de `ciclo.js`. Los cambios de turno solo son posibles dentro del mismo grupo.
- `notas/{fecha}/{id}`: texto
- `cambios/{fecha}/{id}`: turno resultante tras un cambio (`LC` = libre por cambio)
- `ausencias/{fecha}/{id}`: código del tipo de ausencia (`V` vacaciones, `B` baja, `LD` libre disposición, `FA` familiar, `MA` maternidad/paternidad, `OT` otros). Los tipos se definen en `TIPOS_AUS` de `ciclo.js`
- `pinturas/{id}`: catálogo de pinturas de Oficios varios. nombre, ral (`RAL 0000`), codigo, marca, tipo, acabado, ubic, **fq y fu** (tamaño y unidad del envase: `L`, `ml`, `kg` o `g`; cada envase es una pintura distinta), autor, t. `baja` (por, t) la oculta sin borrarla. Obligatorio nombre, envase y RAL o código.
- `pedidosPintura/{id}`: pintura (id), desc (texto con el envase), cant, autor, t, estado (`pedido` o `recibido`), rec (por, t). Mientras esté en `pedido`, el resto ve «ya pedida» en esa pintura. Las reglas no dejan borrar ni cambiar lo ya pedido.
- `festivos/{fecha}`: texto del festivo (`F`, `F(SAB)`...)
- `cursos/{id}`: nombre, texto (las respuestas), t. Los edita el administrador; los ven todos.
- `chat/{id}`: autor, texto, t (hora en milisegundos)
- `solicitudes/{id}`: fecha, solicitante, estado, ofertas
- `operarios/{id}/admin`: `true` solo se puede poner a mano desde la consola de Firebase; da acceso a la pestaña Equipo

## Si algo falla
Abajo de la pantalla aparece un aviso rojo con el motivo. Casi siempre es una de estas:
- Reglas sin publicar en Firebase (Realtime Database > Reglas).
- Acceso Anónimo sin activar (Authentication > Método de acceso).
- Navegador con versión antigua: recarga con Ctrl+F5 y comprueba que abajo pone la última "Versión".

## Código de equipo (acceso)
Nadie puede leer ni escribir datos si no ha introducido el código del equipo, que se guarda en la base de datos en el nodo `codigo` (se crea a mano desde la consola de Firebase y no está en el repositorio).
- Cada móvil lo escribe una sola vez.
- Si alguien deja el equipo: en la consola, borra el nodo `miembros` y cambia el valor de `codigo`. Todos tendrán que escribir el código nuevo.
- Usa un código largo (12 caracteres o más) con letras y números; no solo cifras.

## Privacidad de las ausencias
Cada persona ve el motivo y el contador de días solo de sus propias ausencias; los demás ven únicamente «ausente». Es una restricción de la pantalla, no de la base de datos: alguien con conocimientos técnicos que leyera los datos en bruto podría ver los motivos.

## Limitación conocida
El PIN evita entrar por error con el nombre de otro compañero, pero no es seguridad real: el hash es legible por quien tenga acceso a la base de datos. Si necesitáis protección fuerte, hay que pasar a correo/contraseña con Firebase Auth.
