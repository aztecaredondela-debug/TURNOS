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
- `index.html`: pantalla de inicio con las tarjetas (Técnica, Turnos, Cursos, Dónde está, Electromecánica y Oficios varios) y el bloque de avisos del BOE. Es la página que se abre al entrar.
- `oficios.html` + `oficios.js` + `oficios-util.js`: Oficios varios. Comunicaciones (relevos e incidencias), Pedidos al almacén y **Artículos** (antes «Pinturas»), con subgrupos: Pinturas (catálogo con RAL, código y envase), Camas, Sofás, Sillas de ruedas, Consumibles y los que añada el administrador con «➕ Grupo». Cada uno tiene control de lo ya pedido. Pruebas: `node tests/guia.js`, `node tests/oficios-pinturas.mjs` y `node tests/oficios-articulos.mjs`.
- `turnos.html` + `app.js`: la app de turnos de siempre (antes era `index.html`). Los datos de Firebase y del móvil no cambian.
- `cursos.html` + `cursos.js`: pestaña Cursos, ahora en página propia (mismos datos `cursos/` de Firebase, mismo acceso con el código del equipo).
- `donde.html`, `donde.js` y `donde-util.js`: página **📍 Dónde está** (cuadros, válvulas y llaves por tipo de suministro: electricidad, fontanería, gas, gases medicinales y los que añada el equipo). Solo para miembros: los datos van en Firebase (`puntos`, `fotos` y `config/donde/tipos`); cada punto puede llevar hasta 3 fotos, reducidas en el móvil a unos 100 KB y guardadas también en el propio móvil para verlas sin cobertura, no en estos archivos.
- `combustible.html`: página de Combustible, retirada del inicio (el Ministerio dejó de dar datos). Se conserva por si vuelve.
- `tecnica.html`: Guía Técnica (calculadoras, normativa y esquemas). Funciona sin cuenta y sin conexión a Firebase. Pruebas: `node tests/guia.js`.
- `ciclo.js`: ciclo de 70 días y cálculo del turno (sin dependencias).
- `combustible.js` y `combustible-logica.js`: página **⛽ Combustible** (mapa, precios y lista de Pontevedra).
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
- **Stock mínimo** (en `pinturas/{id}` y en `catalogo/{id}`): `min` (stock mínimo, obligatorio al dar de alta o editar), `stock` (cuántas unidades quedan ahora) y `stk` (por, t: quién lo actualizó y cuándo). El operario pulsa −1 / +1 o «Quedan: N» cada vez que coge material. Cuando `stock <= min` la tarjeta se marca en rojo, aparece en el recuadro «⚠️ Stock bajo» de arriba (con el nº en la pestaña Artículos) y salta un aviso para pedirlo al encargado por WhatsApp (cantidad sugerida: hasta el doble del mínimo). Si ya hay un pedido pendiente, se muestra «ya pedido» en vez de avisar otra vez. Al pulsar «✔ Ha llegado» se suman las unidades al stock. Pruebas: `node tests/oficios-stock.mjs`.
- `catalogo/{id}`: artículos de los grupos que no son pintura (Camas, Sofás, Sillas de ruedas, Consumibles…). grupo (clave: `camas`, `sofas`, `sillas`, `consumibles` o la de un grupo creado), nombre, num (nº de almacén de 6 u 8 cifras, opcional), marca, ubic, autor, t. `baja` (por, t) lo oculta sin borrarlo.
- `pedidosCatalogo/{id}`: art (id), grupo, desc, cant, autor, t, estado (`pedido` o `recibido`), rec (por, t). Igual que `pedidosPintura`: mientras esté en `pedido`, el resto ve «ya pedido».
- `config/oficios/grupos/{clave}`: nombre de los grupos de artículos creados por el administrador (los 5 de serie están en `GRUPOS_ART` de `oficios-util.js`).
- `config/oficios/tel`: teléfono del encargado.
- `admins/{uid}`: `true`. Se crea a mano en la consola de Firebase. Solo estos dispositivos pueden guardar el nº del encargado y crear grupos de artículos. Si el administrador intenta hacerlo sin tenerlo, la app le muestra el nodo exacto que debe crear. El uid es por navegador/dispositivo: si borra los datos del navegador o entra desde otro aparato, hay que dar de alta el nuevo.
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
