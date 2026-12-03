
// Carga las variables privadas desde .env antes de iniciar la aplicación.
require('dotenv').config()

const express = require('express')
const cors = require('cors')
const { conectarBaseDeDatos } = require('./Configuracion/Database')
const productoRutas = require('./Rutas/ProductoRutas')
const pedidoRutas = require('./Rutas/PedidoRutas')
const authRutas = require('./Rutas/AuthRutas')
const cajaRutas = require('./Rutas/CajaRutas')
const http = require('http')
const { Server } = require('socket.io')

const app = express()
const puerto = process.env.PORT || 3000

// Origen principal del frontend.
const origenFrontend =
  process.env.FRONTEND_URL || 'http://localhost:5173'

// Orígenes locales permitidos para Vite.
const origenesPermitidos = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
]

const servidorHttp = http.createServer(app)
const io = new Server(servidorHttp, {
  cors: {
    origin: [origenFrontend, ...origenesPermitidos],
    methods: ['GET', 'POST', 'PATCH'],
    credentials: true,
  },
})

app.set('io', io)

// Configuración CORS.
app.use(
  cors({
    origin: (origin, callback) => {
      // Permite peticiones sin origen (Postman, herramientas, etc.).
      if (!origin) {
        return callback(null, true)
      }

      // Comprueba los orígenes configurados.
      const permitido =
        origin === origenFrontend ||
        origenesPermitidos.includes(origin)

      if (permitido) {
        return callback(null, true)
      }

      console.log('Origen bloqueado por CORS:', origin)

      return callback(new Error('Origen no permitido por CORS'))
    },

    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],

    allowedHeaders: ['Content-Type', 'Authorization'],

    credentials: true,
  })
)

// Permite recibir JSON.
app.use(express.json({ limit: '1mb' }))

// Rutas de productos.
app.use('/api/productos', productoRutas)
app.use('/api/pedidos', pedidoRutas)
app.use('/api/auth', authRutas)
app.use('/api/caja', cajaRutas)

// Ruta para endpoints inexistentes.
app.use((req, res) => {
  res.status(404).json({
    mensaje: 'La ruta solicitada no existe.',
  })
})

// Iniciar servidor.
async function iniciarServidor() {
  try {
    await conectarBaseDeDatos()

    servidorHttp.listen(puerto, '127.0.0.1', () => {
      console.log(`API lista en http://127.0.0.1:${puerto}`)
      console.log(`Frontend autorizado: ${origenFrontend}`)
      console.log('Puertos locales Vite: 5173 y 5174')
    })

  } catch (error) {
    console.error('No se pudo iniciar el backend:', error.message)
    process.exitCode = 1
  }
}

iniciarServidor()
