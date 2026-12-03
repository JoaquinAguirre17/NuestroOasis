import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { API_AUTH_URL } from '../../servicios/api.js'
import { useAuth } from '../../contexto/AuthContext.jsx'
import './MiCuenta.css'

function MiCuenta() {
  const { sesion, usuario } = useAuth()
  const [perfil, setPerfil] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!sesion?.token) return

    const controller = new AbortController()
    fetch(`${API_AUTH_URL}/perfil`, {
      headers: { Authorization: `Bearer ${sesion.token}` },
      signal: controller.signal,
    })
      .then(async (respuesta) => {
        const datos = await respuesta.json()
        if (!respuesta.ok) throw new Error(datos.mensaje)
        setPerfil(datos)
      })
      .catch((errorCarga) => {
        if (errorCarga.name !== 'AbortError') setError(errorCarga.message)
      })

    return () => controller.abort()
  }, [sesion])

  if (!usuario) {
    return (
      <main className="mi-cuenta__gate">
        <span aria-hidden="true">👤</span>
        <h1>Mi cuenta</h1>
        <p>Iniciá sesión para ver tus puntos y movimientos.</p>
        <Link to="/">Volver a la tienda</Link>
      </main>
    )
  }

  return (
    <main className="mi-cuenta">
      <section className="mi-cuenta__heading">
        <div>
          <p>Nuestro Oasis</p>
          <h1>Hola, {usuario.nombre}</h1>
        </div>
        <Link to="/">Seguir comprando</Link>
      </section>

      <section className="mi-cuenta__points">
        <div>
          <span aria-hidden="true">✦</span>
          <p>Mis puntos</p>
          <strong>{usuario.puntos}</strong>
        </div>
        <div>
          <p>Equivalen a</p>
          <strong>${Math.floor(usuario.puntos / 100) * 100}</strong>
          <small>de descuento</small>
        </div>
      </section>

      <section className="mi-cuenta__history">
        <h2>Movimientos</h2>
        {error && <p className="mi-cuenta__error">{error}</p>}
        {!perfil ? (
          <p>Cargando movimientos...</p>
        ) : perfil.movimientos.length === 0 ? (
          <p>Todavía no tenés movimientos de puntos.</p>
        ) : (
          perfil.movimientos.map((movimiento) => (
            <article key={movimiento._id}>
              <span className={movimiento.puntos >= 0 ? 'positive' : 'negative'}>
                {movimiento.puntos >= 0 ? '+' : ''}{movimiento.puntos} pts
              </span>
              <div>
                <strong>{movimiento.descripcion}</strong>
                <time>{new Date(movimiento.createdAt).toLocaleDateString('es-AR')}</time>
              </div>
            </article>
          ))
        )}
      </section>
    </main>
  )
}

export default MiCuenta
