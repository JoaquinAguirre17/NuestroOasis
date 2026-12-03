const mongoose = require('mongoose')

const itemPedidoSchema = new mongoose.Schema(
  {
    cajaSesion: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CajaSesion',
    },
    producto: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Producto',
      required: true,
    },
    nombre: { type: String, required: true, trim: true },
    precio: { type: Number, required: true, min: 0 },
    cantidad: { type: Number, required: true, min: 0 },
    unidad: { type: String, enum: ['unidad', 'kg'], required: true },
  },
  { _id: false },
)

const pedidoSchema = new mongoose.Schema(
  {
    origen: {
      type: String,
      enum: ['tienda', 'pos'],
      default: 'tienda',
    },
    pagos: {
      type: [
        {
          metodo: {
            type: String,
            enum: ['efectivo', 'tarjeta', 'transferencia', 'mercado-pago'],
            required: true,
          },
          monto: { type: Number, required: true, min: 0 },
        },
      ],
      default: [],
    },
    cliente: {
      nombre: { type: String, required: true, trim: true, maxlength: 100 },
      telefono: { type: String, required: true, trim: true, maxlength: 30 },
      notas: { type: String, trim: true, maxlength: 500, default: '' },
    },
    items: {
      type: [itemPedidoSchema],
      validate: [
        (items) => items.length > 0,
        'El pedido debe contener al menos un producto',
      ],
    },
    total: { type: Number, required: true, min: 0 },
    subtotal: { type: Number, required: true, min: 0 },
    descuento: { type: Number, default: 0, min: 0 },
    usuario: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario' },
    puntosGanados: { type: Number, default: 0, min: 0 },
    puntosCanjeados: { type: Number, default: 0, min: 0 },
    puntosRevertidos: { type: Boolean, default: false },
    estado: {
      type: String,
      enum: ['pendiente', 'preparando', 'listo', 'entregado', 'cancelado'],
      default: 'pendiente',
    },
  },
  { timestamps: true },
)

const Pedido =
  mongoose.models.Pedido || mongoose.model('Pedido', pedidoSchema, 'Pedidos')

module.exports = Pedido
