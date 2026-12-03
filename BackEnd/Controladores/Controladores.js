const mongoose = require('mongoose')
const { Producto } = require('../Modelos/Producto')

// Campos que la API permite recibir; se excluyen identificadores y fechas internas.
const CAMPOS_EDITABLES = [
  'nombre',
  'descripcion',
  'categoria',
  'codigo',
  'precio',
  'stock',
  'imagenes',
  'activo',
  'destacado',
]

// Valida que el body sea un objeto y que solo contenga campos del modelo.
function obtenerCamposProducto(body, res) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    res.status(400).json({ mensaje: 'El cuerpo de la solicitud debe ser un objeto.' })
    return null
  }

  const campos = Object.keys(body)
  const camposNoPermitidos = campos.filter((campo) => !CAMPOS_EDITABLES.includes(campo))

  if (camposNoPermitidos.length > 0) {
    res.status(400).json({
      mensaje: 'La solicitud contiene campos que no se pueden modificar.',
      campos: camposNoPermitidos,
    })
    return null
  }

  if (campos.length === 0) {
    res.status(400).json({ mensaje: 'Debes enviar los datos del producto.' })
    return null
  }

  return body
}

// Traduce errores de Mongoose a respuestas HTTP comprensibles.
function responderError(res, error) {
  if (error.name === 'ValidationError') {
    return res.status(400).json({
      mensaje: 'Los datos del producto no son válidos.',
      errores: Object.values(error.errors).map(({ path, message }) => ({
        campo: path,
        mensaje: message,
      })),
    })
  }

  if (error.name === 'CastError') {
    return res.status(400).json({ mensaje: 'Uno de los datos enviados tiene un formato inválido.' })
  }

  if (error.code === 11000) {
    return res.status(409).json({ mensaje: 'Ya existe un producto con ese código.' })
  }

  console.error('Error al procesar el producto:', error)
  return res.status(500).json({ mensaje: 'Ocurrió un error interno al procesar el producto.' })
}

// Devuelve los productos activos ordenados por nombre para el catálogo público.
async function obtenerProductos(req, res) {
  try {
    const filtro =
      req.query.incluirInactivos === 'true' ? {} : { activo: true }
    const productos = await Producto.find(filtro).sort({ nombre: 1 })
    return res.status(200).json({ productos })
  } catch (error) {
    return responderError(res, error)
  }
}

// Crea un producto; Mongoose aplica aquí los valores por defecto y valida el stock.
async function crearProducto(req, res) {
  const datos = obtenerCamposProducto(req.body, res)
  if (!datos) return

  try {
    const producto = await Producto.create(datos)
    return res.status(201).json({
      mensaje: 'Producto creado correctamente.',
      producto,
    })
  } catch (error) {
    return responderError(res, error)
  }
}

// Actualiza solo los campos enviados y guarda el documento para ejecutar sus validaciones.
async function editarProducto(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ mensaje: 'El identificador del producto no es válido.' })
  }

  const datos = obtenerCamposProducto(req.body, res)
  if (!datos) return

  try {
    const producto = await Producto.findById(req.params.id)

    if (!producto) {
      return res.status(404).json({ mensaje: 'No se encontró el producto.' })
    }

    producto.set(datos)
    await producto.save()

    return res.status(200).json({
      mensaje: 'Producto actualizado correctamente.',
      producto,
    })
  } catch (error) {
    return responderError(res, error)
  }
}

// Elimina el producto indicado por el ID recibido en la ruta.
async function eliminarProducto(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ mensaje: 'El identificador del producto no es válido.' })
  }

  try {
    const producto = await Producto.findByIdAndDelete(req.params.id)

    if (!producto) {
      return res.status(404).json({ mensaje: 'No se encontró el producto.' })
    }

    return res.status(200).json({
      mensaje: 'Producto eliminado correctamente.',
      producto,
    })
  } catch (error) {
    return responderError(res, error)
  }
}

module.exports = {
  obtenerProductos,
  crearProducto,
  editarProducto,
  eliminarProducto,
}