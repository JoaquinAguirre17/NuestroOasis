import { useEffect, useState } from 'react'
import { useCarrito } from '../../contexto/CarritoContext.jsx'
import './Productos.css'

// Usa una URL configurable y conserva una dirección local por defecto para desarrollo.
const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:3000')
  .replace(/\/+$/, '')
const API_PRODUCTOS_URL = `${API_BASE_URL}/api/productos`

const iconosCategoria = {
  'frutas-verduras': '🥬',
  pollo: '🍗',
  medallones: '🍔',
  especialidades: '🥐',
  otros: '🧺',
}

const formatoPrecio = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 2,
})

function Productos({ categoria: categoriaFiltro }) {
  const { agregarProducto, items } = useCarrito()
  const [productos, setProductos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [intento, setIntento] = useState(0)

  // Consulta el catálogo al montar el componente y cancela la petición si se desmonta.
  useEffect(() => {
    const controller = new AbortController()

    async function cargarProductos() {
      setCargando(true)
      setError('')

      try {
        const respuesta = await fetch(API_PRODUCTOS_URL, {
          signal: controller.signal,
        })

        if (!respuesta.ok) {
          throw new Error(`El servidor respondió con el estado ${respuesta.status}`)
        }

        const datos = await respuesta.json()

        if (!Array.isArray(datos.productos)) {
          throw new Error('La respuesta del servidor no contiene una lista de productos')
        }

        setProductos(datos.productos)
      } catch (errorCarga) {
        if (errorCarga.name === 'AbortError') return

        console.error('No se pudo cargar el catálogo:', errorCarga)
        setError('No pudimos cargar los productos. Revisá que el backend esté iniciado e intentá nuevamente.')
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false)
        }
      }
    }

    cargarProductos()
    return () => controller.abort()
  }, [intento])

  if (cargando) {
    return (
      <div className="productos__estado" role="status">
        <span className="productos__spinner" aria-hidden="true" />
        <p>Cargando productos...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="productos__estado productos__estado--error" role="alert">
        <p>{error}</p>
        <button
          className="productos__retry"
          onClick={() => setIntento((actual) => actual + 1)}
          type="button"
        >
          Volver a intentar
        </button>
      </div>
    )
  }

  if (productos.length === 0) {
    return (
      <div className="productos__estado">
        <span className="productos__empty-icon" aria-hidden="true">🧺</span>
        <p>Todavía no hay productos disponibles.</p>
      </div>
    )
  }

  const productosFiltrados = categoriaFiltro
    ? productos.filter((producto) => producto.categoria === categoriaFiltro)
    : productos

  if (productosFiltrados.length === 0) {
    return (
      <div className="productos__estado">
        <span className="productos__empty-icon" aria-hidden="true">🧺</span>
        <p>No hay productos disponibles en esta categoría.</p>
      </div>
    )
  }

  // Presenta cada producto en una card con precio, categoría y disponibilidad.
  return (
    <div className="productos__grid">
      {productosFiltrados.map((producto) => {
        const stockDisponible = producto.stock?.valor > 0
        const unidad = producto.stock?.unidad === 'kg' ? 'kg' : 'unidad'
        const categoria = producto.categoria?.replace(/-/g, ' ')
        const imagen = producto.imagenes?.[0]
        const itemEnCarrito = items.find((item) => item.productoId === producto._id)
        const cantidadEnCarrito = itemEnCarrito?.cantidad || 0
        const alcanzoLimite = cantidadEnCarrito >= producto.stock?.valor

        return (
          <article className="productos__card" key={producto._id}>
            <div className="productos__media">
              {imagen ? (
                <img
                  alt={producto.nombre}
                  className="productos__image"
                  loading="lazy"
                  src={imagen}
                />
              ) : (
                <span className="productos__placeholder" aria-hidden="true">
                  {iconosCategoria[producto.categoria] || '🧺'}
                </span>
              )}
              {producto.destacado && (
                <span className="productos__badge">De la casa</span>
              )}
            </div>

            <div className="productos__details">
              <span className="productos__category">{categoria}</span>
              <h3 className="productos__name">{producto.nombre}</h3>
              {producto.descripcion && (
                <p className="productos__description">{producto.descripcion}</p>
              )}
              <div className="productos__footer">
                <span className="productos__price">
                  {formatoPrecio.format(producto.precio)}
                  <small> / {unidad}</small>
                </span>
                <span
                  className={`productos__availability${stockDisponible ? '' : ' productos__availability--empty'}`}
                >
                  {stockDisponible ? 'Disponible' : 'Agotado'}
                </span>
              </div>
              <div className="productos__actions">
                <button
                  className="productos__add"
                  type="button"
                  disabled={!stockDisponible || alcanzoLimite}
                  onClick={() => agregarProducto(producto)}
                >
                  {!stockDisponible
                    ? 'Sin stock'
                    : alcanzoLimite
                      ? 'Cantidad máxima'
                      : 'Agregar al pedido'}
                </button>
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}

export default Productos