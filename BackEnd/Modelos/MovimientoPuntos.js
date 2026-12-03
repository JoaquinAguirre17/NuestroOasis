const mongoose = require('mongoose')

const movimientoPuntosSchema = new mongoose.Schema(
  {
    usuario: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Usuario',
      required: true,
    },
    pedido: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pedido',
    },
    tipo: {
      type: String,
      enum: ['compra', 'canje', 'ajuste'],
      required: true,
    },
    puntos: { type: Number, required: true },
    descripcion: { type: String, trim: true, maxlength: 500, required: true },
  },
  { timestamps: true },
)

const MovimientoPuntos =
  mongoose.models.MovimientoPuntos ||
  mongoose.model('MovimientoPuntos', movimientoPuntosSchema, 'MovimientosPuntos')

module.exports = MovimientoPuntos
