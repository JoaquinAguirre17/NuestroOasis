const mongoose = require('mongoose')
const CajaSesion = require('../Modelos/CajaSesion')
const Pedido = require('../Modelos/Pedido')

function redondear(numero) {
  return Math.round((Number(numero) + Number.EPSILON) * 100) / 100
}

async function calcularTotalesSesion(sesionId) {
  const ventas = await Pedido.find({
    cajaSesion: sesionId,
    origen: 'pos',
    estado: { $ne: 'cancelado' },
  })

  const totales = {
    ventas: ventas.length,
    total: 0,
    efectivoSistema: 0,
    tarjeta: 0,
    transferencia: 0,
    mercadoPago: 0,
  }

  for (const venta of ventas) {
    totales.total += venta.total || 0
    for (const pago of venta.pagos || []) {
      if (pago.metodo === 'efectivo') totales.efectivoSistema += pago.monto
      if (pago.metodo === 'tarjeta') totales.tarjeta += pago.monto
      if (pago.metodo === 'transferencia') totales.transferencia += pago.monto
      if (pago.metodo === 'mercado-pago') totales.mercadoPago += pago.monto
    }
  }

  const sesion = await CajaSesion.findById(sesionId)
  const movimientos = sesion?.movimientos || []
  const ingresos = movimientos
    .filter((movimiento) => movimiento.tipo === 'ingreso')
    .reduce((suma, movimiento) => suma + movimiento.monto, 0)
  const gastos = movimientos
    .filter((movimiento) => movimiento.tipo === 'gasto')
    .reduce((suma, movimiento) => suma + movimiento.monto, 0)
  const retiros = movimientos
    .filter((movimiento) => movimiento.tipo === 'retiro')
    .reduce((suma, movimiento) => suma + movimiento.monto, 0)

  return {
    ...totales,
    total: redondear(totales.total),
    efectivoSistema: redondear(totales.efectivoSistema),
    tarjeta: redondear(totales.tarjeta),
    transferencia: redondear(totales.transferencia),
    mercadoPago: redondear(totales.mercadoPago),
    efectivoInicial: redondear(sesion?.efectivoInicial || 0),
    ingresos: redondear(ingresos),
    gastos: redondear(gastos),
    retiros: redondear(retiros),
    efectivoEsperado: redondear(
      (sesion?.efectivoInicial || 0) +
      totales.efectivoSistema +
      ingresos -
      gastos -
      retiros,
    ),
  }
}

async function obtenerCajaActiva(req, res) {
  try {
    const sesion = await CajaSesion.findOne({ estado: 'abierta' }).sort({ apertura: -1 })
    if (!sesion) return res.status(200).json({ sesion: null, totales: null })

    const totales = await calcularTotalesSesion(sesion._id)
    return res.status(200).json({ sesion, totales })
  } catch (error) {
    console.error('No se pudo consultar la caja activa:', error)
    return res.status(500).json({ mensaje: 'No se pudo consultar el estado de caja.' })
  }
}

async function abrirCaja(req, res) {
  try {
    const existente = await CajaSesion.findOne({ estado: 'abierta' })
    if (existente) {
      return res.status(409).json({
        mensaje: 'Ya hay una caja abierta.',
        sesion: existente,
      })
    }

    const efectivoInicial = Number(req.body.efectivoInicial || 0)
    if (!Number.isFinite(efectivoInicial) || efectivoInicial < 0) {
      return res.status(400).json({ mensaje: 'El efectivo inicial no es válido.' })
    }

    const sesion = await CajaSesion.create({
      cajero: req.body.cajero?.trim() || 'Administrador',
      efectivoInicial,
      estado: 'abierta',
      apertura: new Date(),
    })

    return res.status(201).json({
      mensaje: 'Caja abierta correctamente.',
      sesion,
      totales: await calcularTotalesSesion(sesion._id),
    })
  } catch (error) {
    console.error('No se pudo abrir la caja:', error)
    return res.status(500).json({ mensaje: 'No se pudo abrir la caja.' })
  }
}

async function agregarMovimiento(req, res) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ mensaje: 'El identificador de caja no es válido.' })
    }

    const tiposValidos = ['ingreso', 'gasto', 'retiro']
    if (!tiposValidos.includes(req.body.tipo)) {
      return res.status(400).json({ mensaje: 'El tipo de movimiento no es válido.' })
    }

    const monto = Number(req.body.monto)
    if (!Number.isFinite(monto) || monto <= 0) {
      return res.status(400).json({ mensaje: 'El monto del movimiento no es válido.' })
    }
    if (!req.body.concepto?.trim()) {
      return res.status(400).json({ mensaje: 'El concepto es obligatorio.' })
    }

    const sesion = await CajaSesion.findOne({
      _id: req.params.id,
      estado: 'abierta',
    })
    if (!sesion) {
      return res.status(404).json({ mensaje: 'No se encontró una caja abierta.' })
    }

    sesion.movimientos.push({
      tipo: req.body.tipo,
      concepto: req.body.concepto.trim(),
      monto,
    })
    await sesion.save()

    return res.status(200).json({
      mensaje: 'Movimiento registrado.',
      sesion,
      totales: await calcularTotalesSesion(sesion._id),
    })
  } catch (error) {
    console.error('No se pudo registrar el movimiento:', error)
    return res.status(500).json({ mensaje: 'No se pudo registrar el movimiento.' })
  }
}

async function cerrarCaja(req, res) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ mensaje: 'El identificador de caja no es válido.' })
    }

    const sesion = await CajaSesion.findOne({
      _id: req.params.id,
      estado: 'abierta',
    })
    if (!sesion) {
      return res.status(404).json({ mensaje: 'No se encontró una caja abierta.' })
    }

    const efectivoContado = Number(req.body.efectivoContado)
    if (!Number.isFinite(efectivoContado) || efectivoContado < 0) {
      return res.status(400).json({ mensaje: 'El efectivo contado no es válido.' })
    }

    const totales = await calcularTotalesSesion(sesion._id)
    const diferencia = redondear(efectivoContado - totales.efectivoEsperado)

    sesion.estado = 'cerrada'
    sesion.cierre = new Date()
    sesion.efectivoContado = efectivoContado
    sesion.diferencia = diferencia
    sesion.observaciones = req.body.observaciones?.trim() || ''
    sesion.totalesCierre = totales
    await sesion.save()

    return res.status(200).json({
      mensaje: 'Caja cerrada correctamente.',
      sesion,
      totales,
      diferencia,
    })
  } catch (error) {
    console.error('No se pudo cerrar la caja:', error)
    return res.status(500).json({ mensaje: 'No se pudo cerrar la caja.' })
  }
}

async function obtenerSesiones(req, res) {
  try {
    const sesiones = await CajaSesion.find({ estado: 'cerrada' })
      .sort({ cierre: -1 })
      .limit(30)
    return res.status(200).json({ sesiones })
  } catch (error) {
    console.error('No se pudo cargar el historial de caja:', error)
    return res.status(500).json({ mensaje: 'No se pudo cargar el historial de caja.' })
  }
}

async function obtenerResumen(req, res) {
  try {
    const desde = req.query.desde ? new Date(`${req.query.desde}T00:00:00`) : null
    const hasta = req.query.hasta ? new Date(`${req.query.hasta}T23:59:59.999`) : null
    const filtroVentas = {
      origen: 'pos',
      estado: { $ne: 'cancelado' },
    }
    if (desde && hasta) {
      filtroVentas.createdAt = { $gte: desde, $lte: hasta }
    } else if (desde) {
      filtroVentas.createdAt = { $gte: desde }
    } else if (hasta) {
      filtroVentas.createdAt = { $lte: hasta }
    }

    const ventas = await Pedido.find(filtroVentas).sort({ createdAt: -1 })
    const resumen = {
      ventas: ventas.length,
      total: 0,
      efectivo: 0,
      tarjeta: 0,
      transferencia: 0,
      mercadoPago: 0,
      productos: {},
    }

    for (const venta of ventas) {
      resumen.total += venta.total || 0
      for (const pago of venta.pagos || []) {
        if (pago.metodo === 'efectivo') resumen.efectivo += pago.monto
        if (pago.metodo === 'tarjeta') resumen.tarjeta += pago.monto
        if (pago.metodo === 'transferencia') resumen.transferencia += pago.monto
        if (pago.metodo === 'mercado-pago') resumen.mercadoPago += pago.monto
      }
      for (const item of venta.items || []) {
        if (!resumen.productos[item.nombre]) {
          resumen.productos[item.nombre] = {
            nombre: item.nombre,
            cantidad: 0,
            unidades: item.unidad,
            total: 0,
          }
        }
        resumen.productos[item.nombre].cantidad += item.cantidad
        resumen.productos[item.nombre].total += item.precio * item.cantidad
      }
    }

    resumen.total = redondear(resumen.total)
    resumen.efectivo = redondear(resumen.efectivo)
    resumen.tarjeta = redondear(resumen.tarjeta)
    resumen.transferencia = redondear(resumen.transferencia)
    resumen.mercadoPago = redondear(resumen.mercadoPago)
    resumen.productos = Object.values(resumen.productos)
      .sort((a, b) => b.total - a.total)

    return res.status(200).json({ resumen, ventas })
  } catch (error) {
    console.error('No se pudo generar el resumen:', error)
    return res.status(500).json({ mensaje: 'No se pudo generar el resumen de ventas.' })
  }
}

module.exports = {
  obtenerCajaActiva,
  abrirCaja,
  cerrarCaja,
  agregarMovimiento,
  obtenerSesiones,
  obtenerResumen,
}
