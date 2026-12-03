import { useEffect, useState } from 'react'
import { io } from 'socket.io-client'
import { API_BASE_URL, API_PEDIDOS_URL } from '../../../servicios/api.js'
import './GestionPedidos.css'

const formatoPrecio = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 2,
})

const estados = [
  { valor: 'pendiente', etiqueta: 'Pendiente' },
  { valor: 'preparando', etiqueta: 'Preparando' },
  { valor: 'listo', etiqueta: 'Listo' },
  { valor: 'entregado', etiqueta: 'Entregado' },
  { valor: 'cancelado', etiqueta: 'Cancelado' },
]

function GestionPedidos() {
  const [pedidos, setPedidos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [recargar, setRecargar] = useState(0)
  const [notificacion, setNotificacion] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function cargarPedidos() {
      setCargando(true)
      setError('')

      try {
        const respuesta = await fetch(API_PEDIDOS_URL, { signal: controller.signal })
        const datos = await respuesta.json()

        if (!respuesta.ok) {
          throw new Error(datos.mensaje || 'No se pudieron cargar los pedidos.')
        }

        setPedidos(datos.pedidos)
      } catch (errorCarga) {
        if (errorCarga.name !== 'AbortError') {
          setError(errorCarga.message)
        }
      } finally {
        if (!controller.signal.aborted) setCargando(false)
      }
    }

    cargarPedidos()
    return () => controller.abort()
  }, [recargar])

  useEffect(() => {
    const socket = io(API_BASE_URL)

    socket.on('pedido:nuevo', (pedido) => {
      setPedidos((actuales) => [
        pedido,
        ...actuales.filter((actual) => actual._id !== pedido._id),
      ])
      setNotificacion(`Nuevo pedido de ${pedido.cliente.nombre}`)
    })

    socket.on('pedido:actualizado', (pedido) => {
      setPedidos((actuales) => {
        if (pedido.estado === 'cancelado') {
          return actuales.filter((actual) => actual._id !== pedido._id)
        }
        return actuales.map((actual) => actual._id === pedido._id ? pedido : actual)
      })
    })

    return () => socket.disconnect()
  }, [])

  useEffect(() => {
    if (!notificacion) return
    const timeout = window.setTimeout(() => setNotificacion(''), 5000)
    return () => window.clearTimeout(timeout)
  }, [notificacion])

  async function cambiarEstado(pedidoId, estado) {
    try {
      const respuesta = await fetch(`${API_PEDIDOS_URL}/${pedidoId}/estado`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado }),
      })
      const datos = await respuesta.json()

      if (!respuesta.ok) throw new Error(datos.mensaje || 'No se pudo actualizar el pedido.')

      setPedidos((actuales) =>
        estado === 'cancelado'
          ? actuales.filter((pedido) => pedido._id !== pedidoId)
          : actuales.map((pedido) => pedido._id === pedidoId ? datos.pedido : pedido)
      )
    } catch (errorCambio) {
      setError(errorCambio.message)
    }
  }

  const pendientes = pedidos.filter((pedido) => pedido.estado === 'pendiente').length
  const preparando = pedidos.filter((pedido) => pedido.estado === 'preparando').length
  const activos = pedidos.filter((pedido) => ['pendiente', 'preparando', 'listo'].includes(pedido.estado)).length

  return (
    <main>
      {notificacion && (
        <div className="pedidos-notification" role="status">
          <span aria-hidden="true">🔔</span>
          {notificacion}
        </div>
      )}

      <div className="admin-page-heading">
        <div>
          <h2>Gestión de pedidos</h2>
          <p>Seguimiento de pedidos recibidos y actualización de su estado.</p>
        </div>
        <button
          className="admin-button admin-button--secondary"
          type="button"
          onClick={() => setRecargar((actual) => actual + 1)}
        >
          Actualizar
        </button>
      </div>

      <div className="pedidos-stats">
        <article>
          <span>Activos</span>
          <strong>{activos}</strong>
        </article>
        <article>
          <span>Pendientes</span>
          <strong>{pendientes}</strong>
        </article>
        <article>
          <span>Preparando</span>
          <strong>{preparando}</strong>
        </article>
      </div>

      {error && <p className="admin-notice">{error}</p>}

      {cargando ? (
        <div className="pedidos-state">Cargando pedidos...</div>
      ) : pedidos.length === 0 ? (
        <div className="pedidos-state">
          <span aria-hidden="true">📦</span>
          <strong>Todavía no hay pedidos</strong>
          <p>Los nuevos pedidos aparecerán aquí automáticamente.</p>
        </div>
      ) : (
        <section className="pedidos-list">
          {pedidos.map((pedido) => (
            <article className="pedido-card" key={pedido._id}>
              <header className="pedido-card__header">
                <div>
                  <span>Pedido #{pedido._id.slice(-6).toUpperCase()}</span>
                  <h3>{pedido.cliente.nombre}</h3>
                  <p>{pedido.cliente.telefono}</p>
                </div>
                <div className="pedido-card__actions">
                  <strong>{formatoPrecio.format(pedido.total)}</strong>
                  <select
                    value={pedido.estado}
                    onChange={(evento) => cambiarEstado(pedido._id, evento.target.value)}
                    aria-label={`Estado del pedido de ${pedido.cliente.nombre}`}
                  >
                    {estados.map((estado) => (
                      <option value={estado.valor} key={estado.valor}>
                        {estado.etiqueta}
                      </option>
                    ))}
                  </select>
                </div>
              </header>

              <div className="pedido-card__items">
                {pedido.items.map((item, indice) => (
                  <div key={`${item.producto || item.nombre}-${indice}`}>
                    <span>{item.nombre}</span>
                    <strong>{item.cantidad} {item.unidad}</strong>
                    <span>{formatoPrecio.format(item.precio * item.cantidad)}</span>
                  </div>
                ))}
              </div>

              {pedido.cliente.notas && (
                <p className="pedido-card__notes">
                  <strong>Notas:</strong> {pedido.cliente.notas}
                </p>
              )}

              <time dateTime={pedido.createdAt}>
                {new Date(pedido.createdAt).toLocaleString('es-AR')}
              </time>
            </article>
          ))}
        </section>
      )}
    </main>
  )
}

export default GestionPedidos
