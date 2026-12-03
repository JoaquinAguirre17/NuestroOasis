import { useEffect, useState } from 'react'
import { API_PEDIDOS_URL } from '../../servicios/api.js'
import { useCarrito } from '../../contexto/CarritoContext.jsx'
import { useAuth } from '../../contexto/AuthContext.jsx'
import AuthModal from '../Auth/AuthModal.jsx'
import './Carrito.css'

const formatoPrecio = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 2,
})

function CarritoDrawer() {
  const {
    items,
    total,
    carritoAbierto,
    setCarritoAbierto,
    establecerCantidad,
    eliminarProducto,
    vaciarCarrito,
  } = useCarrito()
  const [cliente, setCliente] = useState({ nombre: '', telefono: '', notas: '' })
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const [confirmado, setConfirmado] = useState(null)
  const [puntosCanje, setPuntosCanje] = useState(0)
  const [authAbierto, setAuthAbierto] = useState(false)
  const { sesion, usuario } = useAuth()

  useEffect(() => {
    if (usuario) {
      setCliente((actual) => ({
        ...actual,
        nombre: usuario.nombre || actual.nombre,
        telefono: usuario.telefono || actual.telefono,
      }))
    }
  }, [usuario])

  function actualizarCliente(evento) {
    const { name, value } = evento.target
    setCliente((actual) => ({ ...actual, [name]: value }))
  }

  async function enviarPedido(evento) {
    evento.preventDefault()
    setError('')

    if (items.length === 0) {
      setError('El carrito está vacío.')
      return
    }

    setEnviando(true)
    try {
      const respuesta = await fetch(API_PEDIDOS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(sesion?.token ? { Authorization: `Bearer ${sesion.token}` } : {}),
        },
        body: JSON.stringify({ cliente, items, puntosCanje }),
      })
      const datos = await respuesta.json()

      if (!respuesta.ok) {
        throw new Error(datos.mensaje || 'No se pudo enviar el pedido.')
      }

      setConfirmado(datos.pedido)
      setPuntosCanje(0)
      vaciarCarrito()
      setCliente({ nombre: '', telefono: '', notas: '' })
    } catch (errorEnvio) {
      setError(errorEnvio.message)
    } finally {
      setEnviando(false)
    }
  }

  function cerrar() {
    setCarritoAbierto(false)
    if (confirmado) setConfirmado(null)
  }

  if (!carritoAbierto) return null

  return (
    <>
    <AuthModal abierto={authAbierto} cerrar={() => setAuthAbierto(false)} />
    <div className="carrito" role="dialog" aria-modal="true" aria-label="Carrito de pedidos">
      <button className="carrito__backdrop" type="button" onClick={cerrar} aria-label="Cerrar carrito" />
      <aside className="carrito__panel">
        <header className="carrito__header">
          <div>
            <p>Tu pedido</p>
            <h2>Mi carrito</h2>
          </div>
          <button type="button" onClick={cerrar} aria-label="Cerrar">×</button>
        </header>

        {confirmado ? (
          <div className="carrito__success">
            <span aria-hidden="true">✓</span>
            <h3>¡Pedido enviado!</h3>
            <p>Lo recibimos correctamente. Ya fue enviado al panel de administración.</p>
            <button type="button" onClick={cerrar}>Seguir comprando</button>
          </div>
        ) : (
          <>
            <div className="carrito__items">
              {items.length === 0 ? (
                <div className="carrito__empty">
                  <span aria-hidden="true">🧺</span>
                  <p>Tu carrito está vacío.</p>
                </div>
              ) : items.map((item) => (
                <article className="carrito__item" key={item.productoId}>
                  <div className="carrito__item-image">
                    {item.imagen
                      ? <img src={item.imagen} alt="" />
                      : <span aria-hidden="true">🧺</span>}
                  </div>
                  <div className="carrito__item-info">
                    <strong>{item.nombre}</strong>
                    <small>{formatoPrecio.format(item.precio)} / {item.unidad}</small>
                    <div className="carrito__quantity">
                      <button
                        type="button"
                        aria-label={`Reducir cantidad de ${item.nombre}`}
                        onClick={() => establecerCantidad(
                          item.productoId,
                          item.unidad === 'kg'
                            ? Math.round((item.cantidad - 0.5) * 100) / 100
                            : item.cantidad - 1,
                        )}
                      >
                        −
                      </button>
                      <span>{item.cantidad} {item.unidad}</span>
                      <button
                        type="button"
                        aria-label={`Aumentar cantidad de ${item.nombre}`}
                        disabled={
                          item.unidad === 'unidad'
                            ? item.cantidad >= Number(item.stockDisponible || 0)
                            : item.cantidad >= Number(item.stockDisponible || 0)
                        }
                        onClick={() => establecerCantidad(
                          item.productoId,
                          item.unidad === 'kg'
                            ? Math.round((item.cantidad + 0.5) * 100) / 100
                            : item.cantidad + 1,
                        )}
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <button
                    className="carrito__remove"
                    type="button"
                    aria-label={`Eliminar ${item.nombre}`}
                    onClick={() => eliminarProducto(item.productoId)}
                  >
                    ×
                  </button>
                </article>
              ))}
            </div>

            {items.length > 0 && (
              <form className="carrito__checkout" onSubmit={enviarPedido}>
                <div className="carrito__total">
                  <span>Total</span>
                  <strong>{formatoPrecio.format(total)}</strong>
                </div>
                {usuario ? (
                  <div className="carrito__points">
                    <div>
                      <strong>{usuario.puntos} puntos disponibles</strong>
                      <small>100 puntos = $100 de descuento</small>
                    </div>
                    <label>
                      Canjear
                      <select
                        value={puntosCanje}
                        onChange={(evento) => setPuntosCanje(Number(evento.target.value))}
                      >
                        <option value={0}>No canjear</option>
                        {Array.from(
                          { length: Math.floor(usuario.puntos / 100) },
                          (_, indice) => (indice + 1) * 100,
                        )
                          .filter((puntos) => puntos <= total)
                          .map((puntos) => (
                            <option value={puntos} key={puntos}>
                              {puntos} puntos (-${puntos})
                            </option>
                          ))}
                      </select>
                    </label>
                  </div>
                ) : (
                  <button
                    className="carrito__login"
                    type="button"
                    onClick={() => setAuthAbierto(true)}
                  >
                    Iniciar sesión para ganar puntos
                  </button>
                )}
                <label>
                  Nombre
                  <input name="nombre" value={cliente.nombre} onChange={actualizarCliente} required maxLength={100} />
                </label>
                <label>
                  Teléfono
                  <input name="telefono" value={cliente.telefono} onChange={actualizarCliente} required maxLength={30} />
                </label>
                <label>
                  Notas
                  <textarea name="notas" value={cliente.notas} onChange={actualizarCliente} maxLength={500} />
                </label>
                {error && <p className="carrito__error" role="alert">{error}</p>}
                <button className="carrito__submit" type="submit" disabled={enviando}>
                  {enviando ? 'Enviando...' : 'Confirmar pedido'}
                </button>
              </form>
            )}
          </>
        )}
      </aside>
    </div>
    </>
  )
}

export default CarritoDrawer
