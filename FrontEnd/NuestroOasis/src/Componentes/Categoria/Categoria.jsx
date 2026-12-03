import { Link, Navigate, useParams } from 'react-router-dom'
import Productos from '../Productos/Productos.jsx'
import './Categoria.css'

const categorias = {
  'frutas-verduras': {
    titulo: 'Frutas y verduras',
    subtitulo: 'Frescura para todos los días',
    icono: '🥬',
  },
  pollo: {
    titulo: 'Pollo',
    subtitulo: 'Pata muslo, pechuga y más',
    icono: '🍗',
  },
  medallones: {
    titulo: 'Medallones',
    subtitulo: 'Una opción rica y práctica',
    icono: '🍔',
  },
  especialidades: {
    titulo: 'Especialidades',
    subtitulo: 'Sabores propios de la casa',
    icono: '🥐',
  },
  otros: {
    titulo: 'Otros',
    subtitulo: 'Más opciones para tu pedido',
    icono: '🧺',
  },
}

function Categoria() {
  const { categoria } = useParams()
  const datos = categorias[categoria]

  if (!datos) return <Navigate replace to="/" />

  return (
    <main className="categoria-page">
      <section className="categoria-page__heading">
        <div>
          <p className="categoria-page__eyebrow">Nuestro Oasis</p>
          <h1><span aria-hidden="true">{datos.icono}</span> {datos.titulo}</h1>
          <p>{datos.subtitulo}</p>
        </div>
        <Link to="/">← Volver al inicio</Link>
      </section>

      <section className="categoria-page__catalogo" aria-labelledby="categoria-title">
        <h2 id="categoria-title">Productos disponibles</h2>
        <Productos categoria={categoria} />
      </section>
    </main>
  )
}

export default Categoria
