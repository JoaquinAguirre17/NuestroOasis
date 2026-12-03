import { createContext, useContext, useEffect, useState } from 'react'
import { API_AUTH_URL } from '../servicios/api.js'

const AuthContext = createContext(null)
const STORAGE_KEY = 'nuestro-oasis-sesion'

function leerSesion() {
  try {
    const guardada = localStorage.getItem(STORAGE_KEY)
    return guardada ? JSON.parse(guardada) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(leerSesion)
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    if (!sesion?.token) {
      setCargando(false)
      return
    }

    const controller = new AbortController()
    fetch(`${API_AUTH_URL}/perfil`, {
      headers: { Authorization: `Bearer ${sesion.token}` },
      signal: controller.signal,
    })
      .then(async (respuesta) => {
        const datos = await respuesta.json()
        if (!respuesta.ok) throw new Error(datos.mensaje)
        setSesion((actual) => ({ ...actual, usuario: datos.usuario }))
      })
      .catch((error) => {
        if (error.name !== 'AbortError') cerrarSesion()
      })
      .finally(() => setCargando(false))

    return () => controller.abort()
  }, [])

  function guardarSesion(datos) {
    const nuevaSesion = { token: datos.token, usuario: datos.usuario }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nuevaSesion))
    setSesion(nuevaSesion)
  }

  function cerrarSesion() {
    localStorage.removeItem(STORAGE_KEY)
    setSesion(null)
  }

  return (
    <AuthContext.Provider
      value={{ sesion, usuario: sesion?.usuario || null, cargando, guardarSesion, cerrarSesion }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const contexto = useContext(AuthContext)
  if (!contexto) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return contexto
}
