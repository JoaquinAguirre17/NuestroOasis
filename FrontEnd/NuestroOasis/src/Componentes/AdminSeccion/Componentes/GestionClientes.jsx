import { useEffect, useState } from 'react'
import { API_AUTH_URL } from '../../../servicios/api.js'
import './GestionClientes.css'

function GestionClientes() {
  const [clientes, setClientes] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const sesion = JSON.parse(localStorage.getItem('nuestro-oasis-sesion') || 'null')

    async function cargar() {
      try {
        const respuesta = await fetch(`${API_AUTH_URL}/usuarios`, {
          headers: sesion?.token ? { Authorization: `Bearer ${sesion.token}` } : {},
          signal: controller.signal,
        })
        const datos = await respuesta.json()
        if (!respuesta.ok) throw new Error(datos.mensaje)
        setClientes(datos.usuarios)
      } catch (errorCarga) {
        if (errorCarga.name !== 'AbortError') setError(errorCarga.message)
      } finally {
        if (!controller.signal.aborted) setCargando(false)
      }
    }

    cargar()
    return () => controller.abort()
  }, [])

  async function ajustar(usuario, puntos) {
    const descripcion = window.prompt('Motivo del ajuste de puntos:')
    if (!descripcion?.trim()) return

    const sesion = JSON.parse(localStorage.getItem('nuestro-oasis-sesion') || 'null')
    const respuesta = await fetch(`${API_AUTH_URL}/usuarios/${usuario._id}/puntos`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sesion?.token || ''}`,
      },
      body: JSON.stringify({ puntos, descripcion }),
    })
    const datos = await respuesta.json()

    if (!respuesta.ok) {
      setError(datos.mensaje)
      return
    }

    setClientes((actuales) =>
      actuales.map((cliente) =>
        cliente._id === usuario._id ? datos.usuario : cliente
      )
    )
  }

  return (
    <main>
      <div className="admin-page-heading">
        <div>
          <h2>Clientes y puntos</h2>
          <p>Consulta cuentas y realiza ajustes manuales del programa de fidelidad.</p>
        </div>
      </div>

      {error && <p className="admin-notice">{error}</p>}
      {cargando ? (
        <div className="clientes-state">Cargando clientes...</div>
      ) : (
        <section className="clientes-list">
          {clientes.map((cliente) => (
            <article className="cliente-card" key={cliente._id}>
              <div>
                <span aria-hidden="true">👤</span>
                <strong>{cliente.nombre}</strong>
                <small>{cliente.email}</small>
                <small>{cliente.telefono}</small>
              </div>
              <div className="cliente-card__points">
                <strong>{cliente.puntos}</strong>
                <span>puntos</span>
              </div>
              <div className="cliente-card__actions">
                <button type="button" onClick={() => ajustar(cliente, 100)}>+100</button>
                <button type="button" onClick={() => ajustar(cliente, -100)}>−100</button>
              </div>
            </article>
          ))}
        </section>
      )}
    </main>
  )
}

export default GestionClientes
