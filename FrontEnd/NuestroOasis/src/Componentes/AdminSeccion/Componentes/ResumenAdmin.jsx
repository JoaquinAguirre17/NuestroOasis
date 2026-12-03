import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { API_PEDIDOS_URL, API_PRODUCTOS_URL } from '../../../servicios/api.js'
import './AdminResumen.css'

function ResumenAdmin() {
  const [resumen, setResumen] = useState(null)
  const [resumenPedidos, setResumenPedidos] = useState(null)
  const [error, setError] = useState('')

  // Obtiene el inventario real para no mostrar cifras de ejemplo en el panel.
  useEffect(() => {
    const controller = new AbortController()

    async function cargarResumen() {
      try {
        const respuesta = await fetch(`${API_PRODUCTOS_URL}?incluirInactivos=true`, {
          signal: controller.signal,
        })
        if (!respuesta.ok) throw new Error(`El servidor respondió ${respuesta.status}`)

        const datos = await respuesta.json()
        if (!Array.isArray(datos.productos)) {
          throw new Error('La respuesta no contiene una lista de productos')
        }

        const productos = datos.productos
        setResumen({
          total: productos.length,
          activos: productos.filter((producto) => producto.activo).length,
          sinStock: productos.filter((producto) => producto.stock?.valor <= 0).length,
        })
      } catch (errorCarga) {
        if (errorCarga.name === 'AbortError') return
        console.error('No se pudo cargar el resumen de productos:', errorCarga)
        setError('No se pudo cargar el resumen del inventario. Verificá que el backend esté iniciado.')
      }
    }

    cargarResumen()
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    async function cargarResumenPedidos() {
      try {
        const respuesta = await fetch(`${API_PEDIDOS_URL}?incluirCancelados=true`, {
          signal: controller.signal,
        })
        if (!respuesta.ok) throw new Error(`El servidor respondió ${respuesta.status}`)

        const datos = await respuesta.json()
        if (!Array.isArray(datos.pedidos)) {
          throw new Error('La respuesta no contiene una lista de pedidos')
        }

        const entregados = datos.pedidos.filter((pedido) => pedido.estado === 'entregado')
        setResumenPedidos({
          total: datos.pedidos.length,
          activos: datos.pedidos.filter((pedido) => pedido.estado !== 'cancelado').length,
          entregados: entregados.length,
          cancelados: datos.pedidos.filter((pedido) => pedido.estado === 'cancelado').length,
          ventas: entregados.reduce((total, pedido) => total + pedido.total, 0),
        })
      } catch (errorCarga) {
        if (errorCarga.name !== 'AbortError') {
          setError('No se pudo cargar el resumen de pedidos.')
        }
      }
    }

    cargarResumenPedidos()
    return () => controller.abort()
  }, [])

  return (
    <section>
      <div className="admin-page-heading">
        <div>
          <h2>Resumen del negocio</h2>
          <p>Un vistazo a la gestión de Nuestro Oasis.</p>
        </div>
        <Link className="admin-button admin-button--primary" to="/admin/productos">
          Gestionar productos
        </Link>
      </div>

      {error && <p className="admin-notice" role="alert">{error}</p>}

      <h3 className="admin-section-label">Inventario</h3>
      <div className="admin-stats">
        <article className="admin-stat">
          <span className="admin-stat__icon">🧺</span>
          <div>
            <p>Productos cargados</p>
            <strong>{resumen ? resumen.total : '—'}</strong>
          </div>
        </article>
        <article className="admin-stat">
          <span className="admin-stat__icon admin-stat__icon--green">✓</span>
          <div>
            <p>Publicados</p>
            <strong>{resumen ? resumen.activos : '—'}</strong>
          </div>
        </article>
        <article className="admin-stat">
          <span className="admin-stat__icon admin-stat__icon--orange">!</span>
          <div>
            <p>Sin stock</p>
            <strong>{resumen ? resumen.sinStock : '—'}</strong>
          </div>
        </article>
      </div>

      <h3 className="admin-section-label admin-section-label--spaced">Módulos</h3>
      <div className="admin-module-grid">
        <Link className="admin-module-card" to="/admin/pedidos">
          <span aria-hidden="true">📦</span>
          <div>
            <strong>Pedidos</strong>
            <p>Gestiona pedidos activos y actualiza su estado de preparación.</p>
          </div>
          <span className="admin-module-card__arrow" aria-hidden="true">→</span>
        </Link>
        <Link className="admin-module-card" to="/admin/ventas">
          <span aria-hidden="true">📈</span>
          <div>
            <strong>Ventas</strong>
            <p>Los informes se habilitarán al registrar ventas en el backend.</p>
          </div>
          <span className="admin-module-card__arrow" aria-hidden="true">→</span>
        </Link>
      </div>

      <h3 className="admin-section-label admin-section-label--spaced">Resumen de pedidos</h3>
      <div className="admin-stats">
        <article className="admin-stat">
          <span className="admin-stat__icon">📦</span>
          <div>
            <p>Pedidos registrados</p>
            <strong>{resumenPedidos ? resumenPedidos.total : '—'}</strong>
          </div>
        </article>
        <article className="admin-stat">
          <span className="admin-stat__icon admin-stat__icon--green">✓</span>
          <div>
            <p>Pedidos entregados</p>
            <strong>{resumenPedidos ? resumenPedidos.entregados : '—'}</strong>
          </div>
        </article>
        <article className="admin-stat">
          <span className="admin-stat__icon admin-stat__icon--orange">×</span>
          <div>
            <p>Pedidos cancelados</p>
            <strong>{resumenPedidos ? resumenPedidos.cancelados : '—'}</strong>
          </div>
        </article>
      </div>

      <div className="admin-order-total">
        <span>Ventas completadas</span>
        <strong>
          {resumenPedidos
            ? new Intl.NumberFormat('es-AR', {
                style: 'currency',
                currency: 'ARS',
                maximumFractionDigits: 2,
              }).format(resumenPedidos.ventas)
            : '—'}
        </strong>
      </div>
    </section>
  )
}

export default ResumenAdmin
