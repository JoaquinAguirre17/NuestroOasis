const express = require('express')
const {
  obtenerCajaActiva,
  abrirCaja,
  cerrarCaja,
  agregarMovimiento,
  obtenerSesiones,
  obtenerResumen,
} = require('../Controladores/CajaControlador')

const router = express.Router()

router.get('/activa', obtenerCajaActiva)
router.get('/sesiones', obtenerSesiones)
router.get('/resumen', obtenerResumen)
router.post('/abrir', abrirCaja)
router.post('/:id/movimiento', agregarMovimiento)
router.post('/:id/cerrar', cerrarCaja)

module.exports = router
