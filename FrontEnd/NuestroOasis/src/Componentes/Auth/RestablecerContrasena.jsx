import { useState } from 'react'
import { Link } from 'react-router-dom'
import { API_AUTH_URL } from '../../servicios/api.js'
import './RestablecerContrasena.css'

function RestablecerContrasena() {
  const token = new URLSearchParams(window.location.hash.slice(1)).get('token') || ''
  const [password, setPassword] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [error, setError] = useState('')
  const [completado, setCompletado] = useState(false)
  const [enviando, setEnviando] = useState(false)

  async function enviarFormulario(evento) {
    evento.preventDefault()
    setError('')

    if (password !== confirmacion) {
      setError('Las contraseñas no coinciden.')
      return
    }

    setEnviando(true)

    try {
      const respuesta = await fetch(`${API_AUTH_URL}/restablecer-contrasena`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      })
      const datos = await respuesta.json()

      if (!respuesta.ok) {
        throw new Error(datos.mensaje || 'No se pudo actualizar la contraseña.')
      }

      setCompletado(true)
    } catch (errorEnvio) {
      setError(errorEnvio.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="password-reset-page">
      <section className="password-reset-card">
        <p className="password-reset-card__brand">Nuestro Oasis</p>
        <h1>Restablecer contraseña</h1>
        {completado ? (
          <>
            <p className="password-reset-card__message" role="status">
              La contraseña se actualizó. Ya podés volver e iniciar sesión.
            </p>
            <Link className="password-reset-card__link" to="/">
              Volver a la tienda
            </Link>
          </>
        ) : (
          <>
            <p className="password-reset-card__message">
              Elegí una contraseña nueva de al menos 8 caracteres.
            </p>
            <form className="password-reset-form" onSubmit={enviarFormulario}>
              <label>
                Nueva contraseña
                <input
                  type="password"
                  value={password}
                  onChange={(evento) => setPassword(evento.target.value)}
                  minLength={8}
                  autoComplete="new-password"
                  required
                />
              </label>
              <label>
                Repetir contraseña
                <input
                  type="password"
                  value={confirmacion}
                  onChange={(evento) => setConfirmacion(evento.target.value)}
                  minLength={8}
                  autoComplete="new-password"
                  required
                />
              </label>
              {error && <p className="password-reset-form__error" role="alert">{error}</p>}
              {!token && (
                <p className="password-reset-form__error" role="alert">
                  El enlace no es válido o venció. Solicitá uno nuevo desde el inicio de sesión.
                </p>
              )}
              <button type="submit" disabled={enviando || !token}>
                {enviando ? 'Actualizando...' : 'Guardar contraseña nueva'}
              </button>
            </form>
            <Link className="password-reset-card__link" to="/">
              Volver a la tienda
            </Link>
          </>
        )}
      </section>
    </main>
  )
}

export default RestablecerContrasena
