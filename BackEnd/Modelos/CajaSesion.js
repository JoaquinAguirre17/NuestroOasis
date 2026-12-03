const mongoose = require('mongoose')

const movimientoCajaSchema = new mongoose.Schema(
  {
    tipo: {
      type: String,
      enum: ['efectivo-inicial', 'ingreso', 'gasto', 'retiro'],
      required: true,
    },
    concepto: { type: String, required: true, trim: true, maxlength: 200 },
    monto: { type: Number, required: true, min: 0 },
  },
  { timestamps: true },
)

const cajaSesionSchema = new mongoose.Schema(
  {
    cajero: { type: String, trim: true, maxlength: 100, default: 'Administrador' },
    efectivoInicial: { type: Number, required: true, min: 0 },
    estado: { type: String, enum: ['abierta', 'cerrada'], default: 'abierta' },
    apertura: { type: Date, default: Date.now },
    cierre: { type: Date },
    efectivoContado: { type: Number, min: 0 },
    diferencia: { type: Number, default: 0 },
    observaciones: { type: String, trim: true, maxlength: 500, default: '' },
    movimientos: { type: [movimientoCajaSchema], default: [] },
    totalesCierre: {
      ventas: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
      efectivoEsperado: { type: Number, default: 0 },
      efectivoSistema: { type: Number, default: 0 },
      tarjeta: { type: Number, default: 0 },
      transferencia: { type: Number, default: 0 },
      mercadoPago: { type: Number, default: 0 },
      ingresos: { type: Number, default: 0 },
      gastos: { type: Number, default: 0 },
      retiros: { type: Number, default: 0 },
    },
  },
  { timestamps: true },
)

const CajaSesion =
  mongoose.models.CajaSesion ||
  mongoose.model('CajaSesion', cajaSesionSchema, 'CajaSesiones')

module.exports = CajaSesion
