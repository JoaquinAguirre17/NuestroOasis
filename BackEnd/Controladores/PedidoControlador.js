const mongoose = require('mongoose')
const Pedido = require('../Modelos/Pedido')
const { Producto } = require('../Modelos/Producto')
const Usuario = require('../Modelos/Usuario')
const MovimientoPuntos = require('../Modelos/MovimientoPuntos')
const CajaSesion = require('../Modelos/CajaSesion')

function responderError(res, error) {
  if (error.name === 'ValidationError') {
    return res.status(400).json({
      mensaje: 'Los datos del pedido no son válidos.',
      errores: Object.values(error.errors).map(({ path, message }) => ({
        campo: path,
        mensaje: message,
      })),
    })
  }

  console.error('Error al procesar el pedido:', error)
  return res.status(500).json({ mensaje: 'Ocurrió un error interno al procesar el pedido.' })
}

async function crearPedido(req, res) {
  try {
    const { cliente, items, puntosCanje } = req.body

    if (!(req.headers.authorization || '').startsWith('Bearer ')) {
      return res.status(401).json({
        mensaje: 'Iniciá sesión para confirmar el pedido.',
      })
    }

    if (!cliente?.nombre?.trim() || !cliente?.telefono?.trim()) {
      return res.status(400).json({ mensaje: 'El nombre y el teléfono son obligatorios.' })
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ mensaje: 'El pedido debe contener productos.' })
    }

    const ids = items.map((item) => item.productoId)
    if (ids.some((id) => !mongoose.Types.ObjectId.isValid(id))) {
      return res.status(400).json({ mensaje: 'Hay un producto con un identificador inválido.' })
    }

    const productos = await Producto.find({
      _id: { $in: ids },
      activo: true,
    })
    const productosPorId = new Map(productos.map((producto) => [String(producto._id), producto]))

    let total = 0
    const itemsValidados = []
    const cantidadesPorProducto = new Map()

    for (const item of items) {
      const cantidad = Number(item.cantidad)
      const productoId = String(item.productoId)
      cantidadesPorProducto.set(
        productoId,
        (cantidadesPorProducto.get(productoId) || 0) + cantidad,
      )
    }

    for (const item of items) {
      const producto = productosPorId.get(String(item.productoId))
      if (!producto) {
        return res.status(400).json({
          mensaje: 'Uno de los productos ya no está disponible.',
        })
      }

      const cantidad = Number(item.cantidad)
      if (!Number.isFinite(cantidad) || cantidad <= 0) {
        return res.status(400).json({ mensaje: 'La cantidad de un producto no es válida.' })
      }

      const cantidadTotal = cantidadesPorProducto.get(String(item.productoId))
      if (cantidadTotal > producto.stock.valor) {
        return res.status(409).json({
          mensaje: `La cantidad total solicitada supera el stock disponible de ${producto.nombre}.`,
        })
      }

      if (producto.stock.unidad === 'unidad' && !Number.isInteger(cantidad)) {
        return res.status(400).json({
          mensaje: `${producto.nombre} se vende por unidad completa.`,
        })
      }

      if (cantidad > producto.stock.valor) {
        return res.status(409).json({
          mensaje: `No hay suficiente stock de ${producto.nombre}.`,
        })
      }

      itemsValidados.push({
        producto: producto._id,
        nombre: producto.nombre,
        precio: producto.precio,
        cantidad,
        unidad: producto.stock.unidad,
      })
      total += producto.precio * cantidad
    }

    const canjeSolicitado = Number(puntosCanje || 0)
    let descuento = 0
    let usuarioPedido = null

    const authorization = req.headers.authorization || ''
    if (authorization.startsWith('Bearer ')) {
      const jwt = require('jsonwebtoken')
      try {
        const payload = jwt.verify(
          authorization.slice(7),
          process.env.JWT_SECRET || 'nuestro-oasis-desarrollo-cambiar-en-produccion',
        )
        usuarioPedido = await Usuario.findById(payload.sub)
      } catch {
        return res.status(401).json({ mensaje: 'La sesión no es válida o venció.' })
      }
    }

    if (!usuarioPedido) {
      return res.status(401).json({ mensaje: 'Iniciá sesión para confirmar el pedido.' })
    }

    if (Number.isFinite(canjeSolicitado) && canjeSolicitado > 0) {
      if (!usuarioPedido) {
        return res.status(401).json({ mensaje: 'Iniciá sesión para canjear puntos.' })
      }
      if (canjeSolicitado % 100 !== 0) {
        return res.status(400).json({ mensaje: 'Los canjes deben ser de 100 puntos.' })
      }
      if (canjeSolicitado > usuarioPedido.puntos) {
        return res.status(409).json({ mensaje: 'No tenés suficientes puntos.' })
      }
      descuento = (canjeSolicitado / 100) * 100
      if (descuento > total) descuento = total
    }

    const pedido = await Pedido.create({
      cliente: {
        nombre: cliente.nombre.trim(),
        telefono: cliente.telefono.trim(),
        notas: cliente.notas?.trim() || '',
      },
      items: itemsValidados,
      subtotal: total,
      descuento,
      total: Math.max(0, total - descuento),
      usuario: usuarioPedido?._id,
      puntosGanados: usuarioPedido ? Math.floor(total / 1000) * 10 : 0,
      puntosCanjeados: canjeSolicitado,
    })

    if (usuarioPedido) {
      usuarioPedido.puntos -= canjeSolicitado
      const puntosGanados = Math.floor(total / 1000) * 10
      usuarioPedido.puntos += puntosGanados
      await usuarioPedido.save()

      const movimientos = []
      if (canjeSolicitado > 0) {
        movimientos.push({
          usuario: usuarioPedido._id,
          pedido: pedido._id,
          tipo: 'canje',
          puntos: -canjeSolicitado,
          descripcion: `Canje de $${descuento} en el pedido.`,
        })
      }
      if (puntosGanados > 0) {
        movimientos.push({
          usuario: usuarioPedido._id,
          pedido: pedido._id,
          tipo: 'compra',
          puntos: puntosGanados,
          descripcion: `Puntos por compra de ${total.toLocaleString('es-AR')} pesos.`,
        })
      }
      if (movimientos.length) await MovimientoPuntos.insertMany(movimientos)
    }

    await Promise.all(
      itemsValidados.map((item) =>
        Producto.updateOne(
          { _id: item.producto },
          { $inc: { 'stock.valor': -item.cantidad } },
        )
      )
    )

    const pedidoCompleto = await Pedido.findById(pedido._id)

    req.app.get('io').emit('pedido:nuevo', pedidoCompleto)

    return res.status(201).json({
      mensaje: 'Pedido enviado correctamente.',
      pedido: pedidoCompleto,
    })
  } catch (error) {
    return responderError(res, error)
  }
}

async function obtenerPedidos(req, res) {
  try {
    const filtro = req.query.incluirCancelados === 'true' ? {} : { estado: { $ne: 'cancelado' } }
    const pedidos = await Pedido.find(filtro).sort({ createdAt: -1 })
    return res.status(200).json({ pedidos })
  } catch (error) {
    return responderError(res, error)
  }
}

async function actualizarEstadoPedido(req, res) {
  const estadosValidos = ['pendiente', 'preparando', 'listo', 'entregado', 'cancelado']

  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ mensaje: 'El identificador del pedido no es válido.' })
  }

  if (!estadosValidos.includes(req.body.estado)) {
    return res.status(400).json({ mensaje: 'El estado del pedido no es válido.' })
  }

  try {
    const pedidoAnterior = await Pedido.findById(req.params.id)
    if (!pedidoAnterior) {
      return res.status(404).json({ mensaje: 'No se encontró el pedido.' })
    }

    const pedido = await Pedido.findByIdAndUpdate(
      req.params.id,
      { estado: req.body.estado },
      { new: true, runValidators: true },
    )

    if (
      req.body.estado === 'cancelado' &&
      pedidoAnterior.estado !== 'cancelado' &&
      !pedidoAnterior.puntosRevertidos
    ) {
      await Promise.all(
        pedidoAnterior.items.map((item) =>
          Producto.updateOne(
            { _id: item.producto },
            { $inc: { 'stock.valor': item.cantidad } },
          )
        )
      )

      if (pedidoAnterior.usuario) {
        const usuario = await Usuario.findById(pedidoAnterior.usuario)
        if (usuario) {
          usuario.puntos = Math.max(
            0,
            usuario.puntos - pedidoAnterior.puntosGanados + pedidoAnterior.puntosCanjeados,
          )
          await usuario.save()

          const movimientos = []
          if (pedidoAnterior.puntosGanados > 0) {
            movimientos.push({
              usuario: usuario._id,
              pedido: pedidoAnterior._id,
              tipo: 'ajuste',
              puntos: -pedidoAnterior.puntosGanados,
              descripcion: `Puntos retirados por cancelación del pedido.`,
            })
          }
          if (pedidoAnterior.puntosCanjeados > 0) {
            movimientos.push({
              usuario: usuario._id,
              pedido: pedidoAnterior._id,
              tipo: 'ajuste',
              puntos: pedidoAnterior.puntosCanjeados,
              descripcion: `Puntos devueltos por cancelación del pedido.`,
            })
          }
          if (movimientos.length) await MovimientoPuntos.insertMany(movimientos)
        }
      }

      pedido.puntosRevertidos = true
      await pedido.save()
    }

    req.app.get('io').emit('pedido:actualizado', pedido)
    return res.status(200).json({ pedido })
  } catch (error) {
    return responderError(res, error)
  }
}

async function crearVentaPos(req, res) {
  try {
    const { cliente, items, pagos } = req.body

    const cajaActiva = await CajaSesion.findOne({ estado: 'abierta' }).sort({ apertura: -1 })
    if (!cajaActiva) {
      return res.status(409).json({
        mensaje: 'Tenés que abrir una caja antes de registrar ventas.',
      })
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ mensaje: 'La venta debe contener productos.' })
    }

    if (!Array.isArray(pagos) || pagos.length === 0) {
      return res.status(400).json({ mensaje: 'Indicá al menos un medio de pago.' })
    }

    const metodosValidos = ['efectivo', 'tarjeta', 'transferencia', 'mercado-pago']
    if (pagos.some((pago) => !metodosValidos.includes(pago.metodo))) {
      return res.status(400).json({ mensaje: 'Hay un medio de pago no válido.' })
    }

    const ids = items.map((item) => item.productoId)
    if (ids.some((id) => !mongoose.Types.ObjectId.isValid(id))) {
      return res.status(400).json({ mensaje: 'Hay un producto con un identificador inválido.' })
    }

    const productos = await Producto.find({
      _id: { $in: ids },
      activo: true,
    })
    const productosPorId = new Map(productos.map((producto) => [String(producto._id), producto]))
    const cantidadesPorProducto = new Map()
    const itemsValidados = []
    let total = 0

    for (const item of items) {
      const cantidad = Number(item.cantidad)
      const productoId = String(item.productoId)
      cantidadesPorProducto.set(
        productoId,
        (cantidadesPorProducto.get(productoId) || 0) + cantidad,
      )
    }

    for (const item of items) {
      const cantidad = Number(item.cantidad)
      const productoId = String(item.productoId)
      const producto = productosPorId.get(productoId)

      if (!producto) {
        return res.status(400).json({ mensaje: 'Uno de los productos ya no está disponible.' })
      }
      if (!Number.isFinite(cantidad) || cantidad <= 0) {
        return res.status(400).json({ mensaje: 'La cantidad de un producto no es válida.' })
      }
      if (cantidadesPorProducto.get(productoId) > producto.stock.valor) {
        return res.status(409).json({
          mensaje: `La cantidad solicitada supera el stock disponible de ${producto.nombre}.`,
        })
      }
      if (producto.stock.unidad === 'unidad' && !Number.isInteger(cantidad)) {
        return res.status(400).json({
          mensaje: `${producto.nombre} se vende por unidad completa.`,
        })
      }

      itemsValidados.push({
        producto: producto._id,
        nombre: producto.nombre,
        precio: producto.precio,
        cantidad,
        unidad: producto.stock.unidad,
      })
      total += producto.precio * cantidad
    }

    const pagosValidados = pagos.map((pago) => ({
      metodo: pago.metodo,
      monto: Number(pago.monto),
    }))

    if (pagosValidados.some((pago) => !Number.isFinite(pago.monto) || pago.monto <= 0)) {
      return res.status(400).json({ mensaje: 'Los importes de pago no son válidos.' })
    }

    const importePagado = pagosValidados.reduce((suma, pago) => suma + pago.monto, 0)
    if (Math.abs(importePagado - total) > 0.01) {
      return res.status(400).json({
        mensaje: 'La suma de los medios de pago debe coincidir con el total.',
      })
    }

    const pedido = await Pedido.create({
      origen: 'pos',
      cajaSesion: cajaActiva._id,
      pagos: pagosValidados,
      cliente: {
        nombre: cliente?.nombre?.trim() || 'Consumidor final',
        telefono: cliente?.telefono?.trim() || '-',
        notas: cliente?.notas?.trim() || 'Venta realizada en caja local.',
      },
      items: itemsValidados,
      subtotal: total,
      descuento: 0,
      total,
      estado: 'entregado',
    })

    await Promise.all(
      itemsValidados.map((item) =>
        Producto.updateOne(
          { _id: item.producto },
          { $inc: { 'stock.valor': -item.cantidad } },
        )
      )
    )

    const pedidoCompleto = await Pedido.findById(pedido._id)
    req.app.get('io').emit('pedido:nuevo', pedidoCompleto)

    return res.status(201).json({
      mensaje: 'Venta registrada correctamente.',
      pedido: pedidoCompleto,
    })
  } catch (error) {
    return responderError(res, error)
  }
}

module.exports = {
  crearPedido,
  obtenerPedidos,
  actualizarEstadoPedido,
  crearVentaPos,
}
