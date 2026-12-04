const jwt = require('jsonwebtoken')
const Usuario = require('../Modelos/Usuario')

function obtenerJwtSecret() {
  return process.env.JWT_SECRET || 'nuestro-oasis-desarrollo-cambiar-en-produccion'
}

async function autenticar(req, res, next) {
  try {
    const authorization = req.headers.authorization || ''
    const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : ''

    if (!token) {
      return res.status(401).json({ mensaje: 'Debes iniciar sesión.' })
    }

    const payload = jwt.verify(token, obtenerJwtSecret())
    const usuario = await Usuario.findById(payload.sub)

    if (!usuario) {
      return res.status(401).json({ mensaje: 'La sesión ya no es válida.' })
    }

    if ((payload.sessionVersion || 0) !== usuario.sessionVersion) {
      return res.status(401).json({ mensaje: 'La sesión ya no es válida.' })
    }

    req.usuario = usuario
    return next()
  } catch (error) {
    return res.status(401).json({ mensaje: 'La sesión no es válida o venció.' })
  }
}

function requiereAdmin(req, res, next) {
  if (req.usuario?.rol !== 'admin') {
    return res.status(403).json({ mensaje: 'No tenés permisos de administración.' })
  }
  return next()
}

function crearToken(usuario) {
  return jwt.sign(
    { rol: usuario.rol, sessionVersion: usuario.sessionVersion || 0 },
    obtenerJwtSecret(),
    { subject: String(usuario._id), expiresIn: '7d' },
  )
}

module.exports = { autenticar, requiereAdmin, crearToken }
