const mongoose = require('mongoose')

const CATEGORIAS_PRODUCTO = [
  'frutas-verduras',
  'pollo',
  'medallones',
  'especialidades',
  'otros',
]

const stockSchema = new mongoose.Schema(
  {
    tipo: {
      type: String,
      enum: ['cantidad', 'peso'],
      required: [true, 'El tipo de stock es obligatorio'],
    },
    valor: {
      type: Number,
      required: [true, 'El valor del stock es obligatorio'],
      min: [0, 'El stock no puede ser negativo'],
      validate: {
        validator: Number.isFinite,
        message: 'El stock debe ser un número válido',
      },
    },
    unidad: {
      type: String,
      enum: ['unidad', 'kg'],
      required: [true, 'La unidad del stock es obligatoria'],
    },
  },
  { _id: false },
)

const productoSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: [true, 'El nombre del producto es obligatorio'],
      trim: true,
      maxlength: [120, 'El nombre no puede superar los 120 caracteres'],
    },
    descripcion: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'La descripción no puede superar los 1000 caracteres'],
    },
    categoria: {
      type: String,
      required: [true, 'La categoría del producto es obligatoria'],
      enum: {
        values: CATEGORIAS_PRODUCTO,
        message: 'La categoría seleccionada no es válida',
      },
    },
    codigo: {
      type: String,
      trim: true,
      uppercase: true,
      unique: true,
      sparse: true,
    },
    precio: {
      type: Number,
      required: [true, 'El precio del producto es obligatorio'],
      min: [0, 'El precio no puede ser negativo'],
      validate: {
        validator: Number.isFinite,
        message: 'El precio debe ser un número válido',
      },
    },
    stock: {
      type: stockSchema,
      required: [true, 'La información de stock es obligatoria'],
    },
    imagenes: {
      type: [
        {
          type: String,
          trim: true,
        },
      ],
      default: [],
    },
    activo: {
      type: Boolean,
      default: true,
    },
    destacado: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
)

// El formulario de administración debe mantener coherentes el tipo, la unidad y el valor.
productoSchema.pre('validate', function () {
  if (!this.stock) return

  if (this.stock.tipo === 'cantidad') {
    if (this.stock.unidad !== 'unidad') {
      this.invalidate('stock.unidad', 'El stock por cantidad se registra en unidades')
    }

    if (!Number.isInteger(this.stock.valor)) {
      this.invalidate('stock.valor', 'El stock por cantidad debe ser un número entero')
    }
  }

  if (this.stock.tipo === 'peso' && this.stock.unidad !== 'kg') {
    this.invalidate('stock.unidad', 'El stock por peso se registra en kilogramos')
  }
})

productoSchema.virtual('disponible').get(function () {
  return this.activo && this.stock && this.stock.valor > 0
})

const Producto =
  mongoose.models.Producto || mongoose.model('Producto', productoSchema, 'Products')

module.exports = {
  Producto,
  CATEGORIAS_PRODUCTO,
}
