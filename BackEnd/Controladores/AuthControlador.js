const bcrypt = require('bcryptjs')
const Usuario = require('../Modelos/Usuario')
const MovimientoPuntos = require('../Modelos/MovimientoPuntos')
const { crearToken } = require('../Middlewares/Auth')

function formatoUsuario(usuario) {
  return {
    _id: usuario._id,
    nombre: usuario.nombre,
    telefono: usuario.telefono,
    email: usuario.email,
    puntos: usuario.puntos,
    rol: usuario.rol,
  }
}

async function registrar(req, res) {
  try {
    const { nombre, telefono, email, password } = req.body

    if (!nombre?.trim() || !telefono?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ mensaje: 'Completá todos los datos obligatorios.' })
    }

    if (password.length < 8) {
      return res.status(400).json({ mensaje: 'La contraseña debe tener al menos 8 caracteres.' })
    }

    const emailNormalizado = email.trim().toLowerCase()
    const usuarioExistente = await Usuario.findOne({ email: emailNormalizado })

    if (usuarioExistente) {
      return res.status(409).json({ mensaje: 'Ya existe una cuenta con ese email.' })
    }

    const passwordHash = await bcrypt.hash(password, 12)
    const usuario = await Usuario.create({
      nombre: nombre.trim(),
      telefono: telefono.trim(),
      email: emailNormalizado,
      passwordHash,
    })

    return res.status(201).json({
      mensaje: 'Cuenta creada correctamente.',
      token: crearToken(usuario),
      usuario: formatoUsuario(usuario),
    })
  } catch (error) {
    console.error('Error al registrar el usuario:', error)
    return res.status(500).json({ mensaje: 'No se pudo crear la cuenta.' })
  }
}

async function iniciarSesion(req, res) {
  try {
    const { email, password } = req.body

    if (!email?.trim() || !password) {
      return res.status(400).json({ mensaje: 'Ingresá tu email y contraseña.' })
    }

    const usuario = await Usuario.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash')

    if (!usuario || !(await bcrypt.compare(password, usuario.passwordHash))) {
      return res.status(401).json({ mensaje: 'Email o contraseña incorrectos.' })
    }

    return res.status(200).json({
      mensaje: 'Sesión iniciada.',
      token: crearToken(usuario),
      usuario: formatoUsuario(usuario),
    })
  } catch (error) {
    console.error('Error al iniciar sesión:', error)
    return res.status(500).json({ mensaje: 'No se pudo iniciar sesión.' })
  }
}

async function obtenerPerfil(req, res) {
  const movimientos = await MovimientoPuntos.find({ usuario: req.usuario._id })
    .sort({ createdAt: -1 })
    .limit(30)

  return res.status(200).json({
    usuario: formatoUsuario(req.usuario),
    movimientos,
  })
}

async function listarUsuarios(req, res) {
  const usuarios = await Usuario.find().sort({ createdAt: -1 })
  return res.status(200).json({ usuarios: usuarios.map(formatoUsuario) })
}

async function ajustarPuntos(req, res) {
  const { puntos, descripcion } = req.body

  if (!Number.isInteger(puntos) || puntos === 0) {
    return res.status(400).json({ mensaje: 'Ingresá una cantidad entera de puntos distinta de cero.' })
  }

  if (!descripcion?.trim()) {
    return res.status(400).json({ mensaje: 'Ingresá una descripción para el ajuste.' })
  }

  const usuario = await Usuario.findById(req.params.id)
  if (!usuario) return res.status(404).json({ mensaje: 'No se encontró el cliente.' })

  if (usuario.puntos + puntos < 0) {
    return res.status(409).json({ mensaje: 'El ajuste no puede dejar al cliente con puntos negativos.' })
  }

  usuario.puntos += puntos
  await usuario.save()
  await MovimientoPuntos.create({
    usuario: usuario._id,
    tipo: 'ajuste',
    puntos,
    descripcion: descripcion.trim(),
  })

  return res.status(200).json({ usuario: formatoUsuario(usuario) })
}

module.exports = {
  registrar,
  iniciarSesion,
  obtenerPerfil,
  listarUsuarios,
  ajustarPuntos,
}
