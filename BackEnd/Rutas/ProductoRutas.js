const express = require('express')
const {
  obtenerProductos,
  crearProducto,
  editarProducto,
  eliminarProducto,
} = require('../Controladores/Controladores')

// Agrupa las rutas HTTP relacionadas con el recurso producto.
const router = express.Router()

// GET /api/productos devuelve los productos activos para el catálogo.
router.get('/', obtenerProductos)

// POST /api/productos crea un producto nuevo.
router.post('/', crearProducto)

// PATCH /api/productos/:id actualiza parcialmente un producto existente.
router.patch('/:id', editarProducto)

// DELETE /api/productos/:id elimina un producto existente.
router.delete('/:id', eliminarProducto)

module.exports = router
