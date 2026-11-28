const express = require("express");
const { prepararAreaReservas } = require("../middleware/reservas");
const { atrapar } = require("../middleware/async");

function crearRouterReservas(controlador) {
  const router = express.Router();

  router.use(prepararAreaReservas);

  router.get("/", atrapar(controlador.listarReservas));
  router.get("/nueva", controlador.mostrarFormularioNueva);
  router.get("/:id", atrapar(controlador.mostrarDetalle));
  router.get("/:id/editar", atrapar(controlador.mostrarFormularioEditar));
  router.post("/:id/editar", atrapar(controlador.guardarEdicion));
  router.post("/", atrapar(controlador.crearReserva));

  return router;
}

module.exports = {
  crearRouterReservas,
};
