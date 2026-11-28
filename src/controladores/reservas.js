const {
  salasPermitidas,
  turnosPermitidos,
  estadosPermitidos,
  extraerDatosReserva,
  extraerReemplazo,
  valoresParaFormulario,
} = require("../middleware/reservas");
const { ErrorEntrada } = require("../errores");

function crearControladorReservas(servicioReservas) {
  function mostrarFormulario(res, estado, error, valores) {
    res.status(estado).render("reservas/nueva", {
      titulo: "Nueva Reserva de Sala",
      error,
      valores,
      salasPermitidas,
      turnosPermitidos,
    });
  }

  function mostrarEdicion(res, estado, error, id, valores) {
    res.status(estado).render("reservas/editar", {
      titulo: "Editar Reserva de Sala",
      error,
      id,
      valores,
      salasPermitidas,
      turnosPermitidos,
      estadosPermitidos,
    });
  }

  function reservaNoEncontrada(res) {
    res.status(404).render("no-encontrado", {
      titulo: "Reserva no encontrada",
      mensaje: "No existe una reserva con ese ID.",
    });
  }

  function exigirIdValido(id) {
    if (!servicioReservas.esIdValido(id)) {
      throw new ErrorEntrada("El id no tiene un formato valido.");
    }
  }

  return {
    mostrarInicio(req, res) {
      res.render("inicio", { titulo: "Inicio" });
    },

    async mostrarEstado(req, res) {
      res.json({
        servicio: "activo",
        reservas: await servicioReservas.contar(),
        solicitudId: res.locals.solicitudId,
      });
    },

    async listarReservas(req, res) {
      res.render("reservas/lista", {
        titulo: "Listado de Reservas",
        reservas: await servicioReservas.obtenerTodas(),
      });
    },

    mostrarFormularioNueva(req, res) {
      mostrarFormulario(res, 200, null, {});
    },

    async mostrarDetalle(req, res) {
      const id = req.params.id;
      const reserva = servicioReservas.esIdValido(id)
        ? await servicioReservas.obtenerPorId(id)
        : null;

      if (!reserva) {
        return reservaNoEncontrada(res);
      }

      res.render("reservas/detalle", {
        titulo: "Detalle de Reserva",
        reserva,
      });
    },

    async crearReserva(req, res) {
      const valores = valoresParaFormulario(req.body);
      const resultado = extraerDatosReserva(req.body);

      if (resultado.error) {
        return mostrarFormulario(res, 400, resultado.error, valores);
      }

      try {
        await servicioReservas.crear(resultado.datos);
      } catch (error) {
        if (error.name === "ValidationError") {
          const mensajes = Object.values(error.errors).map((e) => e.message);
          return mostrarFormulario(res, 400, mensajes.join(". "), valores);
        }
        throw error;
      }

      res.redirect("/reservas");
    },

    async mostrarFormularioEditar(req, res) {
      const id = req.params.id;
      exigirIdValido(id);

      const reserva = await servicioReservas.obtenerPorId(id);
      if (!reserva) {
        return reservaNoEncontrada(res);
      }

      mostrarEdicion(res, 200, null, id, valoresParaFormulario(reserva));
    },

    async guardarEdicion(req, res) {
      const id = req.params.id;
      exigirIdValido(id);

      const valores = valoresParaFormulario(req.body);
      res.locals.edicion = { id, valores };

      const resultado = extraerReemplazo(req.body);
      if (resultado.error) {
        return mostrarEdicion(res, 400, resultado.error, id, valores);
      }

      const reserva = await servicioReservas.reemplazar(id, resultado.datos);
      if (!reserva) {
        return reservaNoEncontrada(res);
      }

      res.redirect(303, `/reservas/${id}`);
    },
  };
}

module.exports = {
  crearControladorReservas,
};
