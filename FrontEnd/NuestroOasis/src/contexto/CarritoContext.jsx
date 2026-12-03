import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { API_PRODUCTOS_URL } from '../servicios/api.js'

const CarritoContext = createContext(null)
const STORAGE_KEY = 'nuestro-oasis-carrito'

function leerCarrito() {
  try {
    const guardado = localStorage.getItem(STORAGE_KEY)
    return guardado ? JSON.parse(guardado) : []
  } catch {
    return []
  }
}

export function CarritoProvider({ children }) {
  const [items, setItems] = useState(leerCarrito)
  const [carritoAbierto, setCarritoAbierto] = useState(false)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items])

  useEffect(() => {
    const controller = new AbortController()

    async function sincronizarStock() {
      try {
        const respuesta = await fetch(API_PRODUCTOS_URL, { signal: controller.signal })
        if (!respuesta.ok) return

        const datos = await respuesta.json()
        if (!Array.isArray(datos.productos)) return

        const stockPorId = new Map(
          datos.productos.map((producto) => [
            String(producto._id),
            {
              disponible: Number(producto.stock?.valor || 0),
              unidad: producto.stock?.unidad === 'kg' ? 'kg' : 'unidad',
              activo: producto.activo !== false,
            },
          ]),
        )

        setItems((actuales) =>
          actuales.flatMap((item) => {
            const stock = stockPorId.get(String(item.productoId))
            if (!stock?.activo || stock.disponible <= 0) return []

            const cantidad =
              stock.unidad === 'unidad'
                ? Math.min(Math.floor(item.cantidad), stock.disponible)
                : Math.min(item.cantidad, stock.disponible)

            return [{
              ...item,
              unidad: stock.unidad,
              stockDisponible: stock.disponible,
              cantidad: cantidad > 0
                ? cantidad
                : stock.unidad === 'kg'
                  ? Math.min(0.5, stock.disponible)
                  : 1,
            }]
          }),
        )
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('No se pudo sincronizar el stock del carrito:', error)
        }
      }
    }

    sincronizarStock()
    return () => controller.abort()
  }, [])

  function agregarProducto(producto) {
    const unidad = producto.stock?.unidad === 'kg' ? 'kg' : 'unidad'
    const stockDisponible = Number(producto.stock?.valor || 0)
    if (stockDisponible <= 0) return

    setItems((actual) => {
      const existente = actual.find((item) => item.productoId === producto._id)
      if (existente) {
        return actual.map((item) => {
          if (item.productoId !== producto._id) return item
          const incremento = unidad === 'kg' ? 0.5 : 1
          const siguiente = unidad === 'kg'
            ? Math.round((item.cantidad + incremento) * 100) / 100
            : item.cantidad + incremento

          return {
            ...item,
            stockDisponible,
            cantidad: Math.min(siguiente, stockDisponible),
          }
        })
      }

      return [
        ...actual,
        {
          productoId: producto._id,
          nombre: producto.nombre,
          precio: producto.precio,
          unidad,
          stockDisponible,
          cantidad: unidad === 'kg'
            ? Math.min(0.5, stockDisponible)
            : 1,
          imagen: producto.imagenes?.[0] || '',
        },
      ]
    })
    setCarritoAbierto(true)
  }

  function establecerCantidad(productoId, cantidad) {
    if (!Number.isFinite(cantidad) || cantidad <= 0) {
      setItems((actual) => actual.filter((item) => item.productoId !== productoId))
      return
    }
    setItems((actual) =>
      actual.map((item) => {
        if (item.productoId !== productoId) return item

        const stockDisponible = Number(item.stockDisponible || 0)
        if (stockDisponible <= 0) return item

        const cantidadPermitida =
          item.unidad === 'unidad'
            ? Math.floor(Math.min(cantidad, stockDisponible))
            : Math.round(Math.min(cantidad, stockDisponible) * 100) / 100

        return { ...item, cantidad: cantidadPermitida }
      }),
    )
  }

  function eliminarProducto(productoId) {
    setItems((actual) => actual.filter((item) => item.productoId !== productoId))
  }

  function vaciarCarrito() {
    setItems([])
  }

  const cantidadItems = useMemo(
    () => items.reduce((total, item) => total + (item.unidad === 'unidad' ? item.cantidad : 1), 0),
    [items],
  )

  const total = useMemo(
    () => items.reduce((suma, item) => suma + item.precio * item.cantidad, 0),
    [items],
  )

  const valor = {
    items,
    cantidadItems,
    total,
    carritoAbierto,
    setCarritoAbierto,
    agregarProducto,
    establecerCantidad,
    eliminarProducto,
    vaciarCarrito,
  }

  return <CarritoContext.Provider value={valor}>{children}</CarritoContext.Provider>
}

export function useCarrito() {
  const contexto = useContext(CarritoContext)
  if (!contexto) throw new Error('useCarrito debe usarse dentro de CarritoProvider')
  return contexto
}
