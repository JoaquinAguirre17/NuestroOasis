const express = require('express')
const {
  crearPedido,
  obtenerPedidos,
  actualizarEstadoPedido,
  crearVentaPos,
} = require('../Controladores/PedidoControlador')

const router = express.Router()

router.get('/', obtenerPedidos)
router.post('/pos', crearVentaPos)
router.post('/', crearPedido)
router.patch('/:id/estado', actualizarEstadoPedido)

module.exports = router
