const mongoose = require('mongoose')

const usuarioSchema = new mongoose.Schema(
  {
    nombre: { type: String, required: true, trim: true, maxlength: 100 },
    telefono: { type: String, required: true, trim: true, maxlength: 30 },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      unique: true,
      maxlength: 150,
    },
    passwordHash: { type: String, required: true, select: false },
    puntos: { type: Number, default: 0, min: 0 },
    rol: { type: String, enum: ['cliente', 'admin'], default: 'cliente' },
  },
  { timestamps: true },
)

const Usuario =
  mongoose.models.Usuario || mongoose.model('Usuario', usuarioSchema, 'Usuarios')

module.exports = Usuario
