const express = require('express')
const {
  registrar,
  iniciarSesion,
  obtenerPerfil,
  listarUsuarios,
  ajustarPuntos,
} = require('../Controladores/AuthControlador')
const { autenticar, requiereAdmin } = require('../Middlewares/Auth')

const router = express.Router()

router.post('/registro', registrar)
router.post('/login', iniciarSesion)
router.get('/perfil', autenticar, obtenerPerfil)
router.get('/usuarios', autenticar, requiereAdmin, listarUsuarios)
router.patch('/usuarios/:id/puntos', autenticar, requiereAdmin, ajustarPuntos)

module.exports = router
