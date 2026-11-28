# TP 11 - Reemplazo completo de reservas desde la web

## 1. Origen

Copie el TP 10 terminado y lo renombre a `tp-11-salas-web-completa-mongodb`. No copie `.git`, `node_modules` ni mi `.env`. Cambie el nombre en `package.json` y `package-lock.json` y la base en `.env.example` (ahora `reservas_salas_u11`). La API y los listados del TP 10 siguen como estaban.

Lo nuevo: se puede editar una reserva completa desde un formulario web. Usa `servicio.reemplazar`, el mismo que usa `PUT /api/reservas/:id`, asi que web y API guardan igual.

## 2. Instalacion

Versiones: Node.js `v24.14.0` (`node -v`), npm `11.9.0` (`npm -v`), Express 4, Mongoose 9, Atlas Free M0 (confirmado, clúster en la nube con base `reservas_salas_u11`).

1. `npm ci`
2. `copy .env.example .env` (Windows) o `cp .env.example .env`
3. Poner mi URI de Atlas en `.env`, con la base `reservas_salas_u11` y la coleccion `reservas`. El `.env` no se entrega.
4. `npm run check`
5. `node --env-file=.env scripts/comprobar-conexion.js`
6. `node --env-file=.env src/index.js`

Variables de `.env.example`: `PORT`, `NODE_ENV` y `MONGODB_URI` (con marcadores, sin datos reales). El DNS autorizado sigue en `src/config/base-datos.js`.

## 3. Rutas

| Ruta | Que hace |
| --- | --- |
| `GET /reservas/:id/editar` | Formulario con los siete campos precargados |
| `POST /reservas/:id/editar` | Guarda el reemplazo completo |
| `PUT /api/reservas/:id` | Mismo reemplazo desde la API (JSON) |

Los campos editables son `estudiante`, `email`, `sala`, `fecha`, `turno`, `personas` y `estado`. El ID sale de la ruta, no del cuerpo. En el listado y en el detalle agregue un boton para llegar a la edicion.

Respuestas de la edicion web:

| Caso | Resultado |
| --- | --- |
| Abrir edicion de una reserva existente | 200, formulario precargado |
| ID mal formado | 400, vista de error |
| ID valido que no existe | 404, vista "no encontrado" |
| Guardar bien | 303 a `/reservas/:id` |
| Entrada invalida | 400, vista de edicion con el mensaje y lo que se envio |
| Error de Mongoose al guardar | 400, vista de edicion con los mismos datos |
| Error inesperado | 500, mensaje generico, sin datos internos |
| Cancelar | link a `/reservas/:id`, no envia nada |

**Destino del 303:** elegi el detalle de la reserva (`/reservas/:id`) porque el proyecto ya tiene esa vista y se ve enseguida el resultado. Uso `res.redirect(303, ...)`.

## 4. Como esta hecho

- `src/controladores/reservas.js`: `mostrarFormularioEditar` busca la reserva con `obtenerPorId` y precarga los valores; `guardarEdicion` valida y llama a `servicioReservas.reemplazar`. No se llama a la API por HTTP ni se tocan operaciones de MongoDB en el controlador.
- `src/rutas/reservas.js`: las dos rutas nuevas.
- `views/reservas/editar.ejs`: el formulario (siete campos, `estado` como select).
- `src/middleware/errores.js`: antes de mostrar la vista de error comun, si hay datos de edicion en `res.locals.edicion` y el error es 400, vuelve a mostrar la edicion con esos datos.
- `src/middleware/reservas.js`: `valoresParaFormulario` ahora tambien incluye `estado`.

En `guardarEdicion` primero se guarda el contexto de edicion en `res.locals` y despues se llama al servicio, por eso si Mongoose rechaza el guardado el manejador general puede volver a la edicion con lo que escribio el usuario.

Las vistas de error (`error.ejs` y `no-encontrado.ejs`) reciben el titulo y el mensaje desde el codigo, asi que no dicen siempre "404".

## 5. Reglas de validacion

- `estudiante`, `email`, `sala`, `fecha`, `turno`: texto obligatorio (se recorta con trim).
- `email`: tiene que tener `@` (lo controla el esquema).
- `sala`: Sala Norte, Sala Sur o Sala Multimedia.
- `turno`: Mañana, Tarde o Noche (con la letra del enunciado).
- `personas`: llega como texto; se rechaza si esta vacio o no es numerico, y despues se convierte con `Number` y se controla que sea finito, entero y de 1 a 6.
- `estado`: pendiente o confirmada.
- Se rechazan campos extra, `id`, `_id` y operadores como `$set`. Si falta cualquiera de los siete campos tambien es 400: no se completa con lo que habia antes.

Para esto reuse `extraerReemplazo`, la misma funcion que valida el `PUT`, asi las dos formas de editar usan las mismas reglas.

## 6. Datos de prueba

Si la base esta vacia, cargar desde el formulario de alta (sin duplicar si ya existen):

| Estudiante | Email | Sala | Fecha | Turno | Personas |
| --- | --- | --- | --- | --- | --- |
| anna | anna@yahoo.com | Sala Norte | 2026-11-28 | Tarde | 4 |
| bruno | brunito@yahoo.com | Sala Multimedia | 2026-11-28 | Mañana | 3 |

IDs guardados:
- anna: `6b0a8f251da14eae9a932b8b`
- bruno: `6b0a8fc01da14eae9a932b8c`
## 7. Pruebas

Dentro de `postman/` hay una coleccion **TP 11 - Edicion de reservas** (sin credenciales). Tiene las variables `base_url` y `id`; hay que poner el ID real en `id`. Para ver el 303 hay que desactivar *Automatically follow redirects* en Settings y despues abrir el `Location`.

Guardar desde la web y verificar por API:
1. Abrir `/reservas/ID/editar`, cambiar personas a 4 y estado a confirmada, guardar.
2. `GET /api/reservas/ID`: mismo id, personas 4 y estado confirmada.

Guardar desde la API y verificar en la web:
1. `PUT /api/reservas/ID` con los siete campos (personas 3, estado pendiente): 200 y mismo id.
2. Abrir de nuevo la edicion web: los siete campos coinciden con el PUT.
3. Repetir el PUT sin `estado`: 400 y el documento queda igual (GET).

Formulario invalido: `POST /reservas/ID/editar` (x-www-form-urlencoded, siete filas) con `personas=0` y un estudiante reconocible: 400, vista de edicion con los valores conservados. El GET de la API sigue con el ultimo reemplazo valido. Corregir personas y reenviar: 303.

Cancelar: cambiar campos en pantalla y apretar Cancelar; el GET de la API no cambia.

| Caso | Esperado | Observado |
| --- | --- | --- |
| Abrir edicion | siete campos precargados | 200 OK; formulario renderizado con los 7 campos actuales de la reserva precargados. |
| Guardar desde web | 303, mismo ID, datos nuevos por API | 303 See Other hacia `/reservas/:id`; `GET /api/reservas/:id` devuelve el mismo ID con `personas: 4` y `estado: "confirmada"`. |
| Cancelar | documento intacto | Vuelve a `/reservas/:id` sin enviar POST; los datos en MongoDB permanecen sin cambios. |
| Formulario invalido | 400 HTML y valores conservados | 400 Bad Request renderizando `editar.ejs` con el mensaje de error y los textos ingresados conservados; al corregir y reenviar devuelve 303. |
| PUT completo | 200 JSON, mismo ID, precarga web actualizada | 200 OK con el mismo ID; al recargar `/reservas/:id/editar` los 7 campos coinciden con el PUT. |
| PUT incompleto | 400 sin cambios | 400 Bad Request al omitir `estado`; `GET /api/reservas/:id` confirma que el documento quedo intacto. |
| ID invalido / ID valido ausente | 400 / 404 HTML | ID mal formado responde 400 HTML (`error.ejs`); ID valido ausente responde 404 HTML (`no-encontrado.ejs`). |
| Reiniciar | reemplazo valido persiste | Tras detener con `Ctrl+C` y volver a iniciar el servidor, `GET /api/reservas/:id` devuelve el reemplazo guardado sin duplicados. |
| Funcionalidades previas | alta y lectura funcionan | `/`, `/reservas`, `/reservas/nueva`, `/estado` y `GET /api/reservas` funcionan sin regresiones. |

Para probar el ID ausente use `000000000000000000000000`, sin borrar reservas. Capturas de navegador y de Postman: `postman/TP11 - Edicion de reservas.postman_collection.json` (coleccion exportada con los casos de prueba) y capturas de verificacion web/Postman sin credenciales.

Persistencia: guarde un reemplazo valido, cerre con Ctrl+C, volvi a iniciar con la misma base y consulte el mismo ID: confirmado, el documento conserva los valores editados en `reservas_salas_u11`.

`npm run check`: ejecutado sin errores ni advertencias (`prettier --check` y `eslint` en verde).

## 8. Alcance

No se hace PATCH ni DELETE desde la web (quedan para la unidad 12), ni filtros, orden o paginas en el HTML. No hay secretos en el proyecto: `.env` y `node_modules` estan en `.gitignore`.