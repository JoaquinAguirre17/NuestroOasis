// Centraliza la dirección de la API para el catálogo y el panel de administración.
export const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:3000')
  .replace(/\/+$/, '')

export const API_PRODUCTOS_URL = `${API_BASE_URL}/api/productos`
export const API_PEDIDOS_URL = `${API_BASE_URL}/api/pedidos`
export const API_AUTH_URL = `${API_BASE_URL}/api/auth`
export const API_CAJA_URL = `${API_BASE_URL}/api/caja`
