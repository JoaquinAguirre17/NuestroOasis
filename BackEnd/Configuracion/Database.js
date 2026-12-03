const mongoose = require('mongoose')

async function conectarBaseDeDatos() {
  const uri = process.env.MONGO_URI

  if (!uri) {
    throw new Error('Falta MONGO_URI. Configúrala en el archivo BackEnd/.env.')
  }

  await mongoose.connect(uri)
}

module.exports = { conectarBaseDeDatos }
