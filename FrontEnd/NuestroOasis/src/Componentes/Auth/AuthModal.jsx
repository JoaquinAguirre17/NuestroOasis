import { useState } from 'react'
import { API_AUTH_URL } from '../../servicios/api.js'
import { useAuth } from '../../contexto/AuthContext.jsx'
import './Auth.css'

function AuthModal({ abierto, cerrar }) {
  const { guardarSesion } = useAuth()
  const [modo, setModo] = useState('login')
  const [formulario, setFormulario] = useState({
    nombre: '',
    telefono: '',
    email: '',
    password: '',
  })
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [enviando, setEnviando] = useState(false)

  if (!abierto) return null

  function cambiarCampo(evento) {
    const { name, value } = evento.target
    setFormulario((actual) => ({ ...actual, [name]: value }))
  }

  async function enviarFormulario(evento) {
    evento.preventDefault()
    setError('')
    setMensaje('')
    setEnviando(true)

    try {
      const ruta =
        modo === 'registro'
          ? '/registro'
          : modo === 'recuperacion'
            ? '/solicitar-restablecimiento'
            : '/login'
      const body =
        modo === 'registro'
          ? formulario
          : modo === 'recuperacion'
            ? { email: formulario.email }
            : { email: formulario.email, password: formulario.password }

      const respuesta = await fetch(`${API_AUTH_URL}${ruta}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const datos = await respuesta.json()

      if (!respuesta.ok) throw new Error(datos.mensaje || 'No se pudo completar la operación.')

      if (modo === 'recuperacion') {
        setMensaje(datos.mensaje)
        return
      }

      guardarSesion(datos)
      setFormulario({ nombre: '', telefono: '', email: '', password: '' })
      cerrar()
    } catch (errorEnvio) {
      setError(errorEnvio.message)
    } finally {
      setEnviando(false)
    }
  }

  function cambiarModo(nuevoModo) {
    setModo(nuevoModo)
    setError('')
    setMensaje('')
  }

  return (
    <div className="auth-modal" role="dialog" aria-modal="true" aria-label="Cuenta de cliente">
      <button className="auth-modal__backdrop" type="button" onClick={cerrar} aria-label="Cerrar" />
      <section className="auth-modal__panel">
        <header>
          <div>
            <p>Nuestro Oasis</p>
            <h2>
              {modo === 'registro'
                ? 'Crear cuenta'
                : modo === 'recuperacion'
                  ? 'Recuperar contraseña'
                  : 'Iniciar sesión'}
            </h2>
          </div>
          <button type="button" onClick={cerrar} aria-label="Cerrar">×</button>
        </header>

        {modo === 'recuperacion' ? (
          <div className="auth-modal__return">
            <button type="button" onClick={() => cambiarModo('login')}>
              Volver a iniciar sesión
            </button>
          </div>
        ) : (
          <div className="auth-modal__tabs">
            <button
              type="button"
              className={modo === 'login' ? 'auth-modal__tab--active' : ''}
              onClick={() => cambiarModo('login')}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              className={modo === 'registro' ? 'auth-modal__tab--active' : ''}
              onClick={() => cambiarModo('registro')}
            >
              Crear cuenta
            </button>
          </div>
        )}

        <form className="auth-modal__form" onSubmit={enviarFormulario}>
          {modo === 'registro' && (
            <>
              <label>Nombre<input name="nombre" value={formulario.nombre} onChange={cambiarCampo} required maxLength={100} /></label>
              <label>Teléfono<input name="telefono" value={formulario.telefono} onChange={cambiarCampo} required maxLength={30} /></label>
            </>
          )}
          <label>Email<input name="email" type="email" value={formulario.email} onChange={cambiarCampo} required maxLength={150} /></label>
          {modo !== 'recuperacion' && (
            <label>Contraseña<input name="password" type="password" value={formulario.password} onChange={cambiarCampo} required minLength={8} /></label>
          )}
          {error && <p className="auth-modal__error" role="alert">{error}</p>}
          {mensaje && <p className="auth-modal__success" role="status">{mensaje}</p>}
          <button type="submit" disabled={enviando}>
            {enviando
              ? 'Procesando...'
              : modo === 'registro'
                ? 'Crear mi cuenta'
                : modo === 'recuperacion'
                  ? 'Enviar instrucciones'
                  : 'Ingresar'}
          </button>
        </form>
        {modo === 'login' && (
          <div className="auth-modal__return">
            <button type="button" onClick={() => cambiarModo('recuperacion')}>
              ¿Olvidaste tu contraseña?
            </button>
          </div>
        )}
      </section>
    </div>
  )
}

export default AuthModal
