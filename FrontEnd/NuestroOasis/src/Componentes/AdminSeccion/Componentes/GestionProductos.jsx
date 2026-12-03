import { useEffect, useState } from 'react'
import { API_PRODUCTOS_URL } from '../../../servicios/api.js'
import './GestionProductos.css'

const categorias = [
  { valor: 'frutas-verduras', etiqueta: 'Frutas y verduras' },
  { valor: 'pollo', etiqueta: 'Pollo' },
  { valor: 'medallones', etiqueta: 'Medallones' },
  { valor: 'especialidades', etiqueta: 'Especialidades' },
  { valor: 'otros', etiqueta: 'Otros' },
]

const formularioVacio = {
  nombre: '',
  descripcion: '',
  categoria: 'frutas-verduras',
  codigo: '',
  precio: '',
  tipoStock: 'cantidad',
  valorStock: '',
  imagen: '',
  activo: true,
  destacado: false,
}

const formatoPrecio = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  maximumFractionDigits: 2,
})

function GestionProductos() {
  const [productos, setProductos] = useState([])
  const [formulario, setFormulario] = useState(formularioVacio)
  const [productoEditado, setProductoEditado] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [recargar, setRecargar] = useState(0)

  // El parámetro permite al panel ver también los productos desactivados.
  useEffect(() => {
    const controller = new AbortController()

    async function cargarProductos() {
      setCargando(true)
      setError('')

      try {
        const respuesta = await fetch(`${API_PRODUCTOS_URL}?incluirInactivos=true`, {
          signal: controller.signal,
        })
        const datos = await respuesta.json()

        if (!respuesta.ok) {
          throw new Error(datos.mensaje || `El servidor respondió ${respuesta.status}`)
        }
        if (!Array.isArray(datos.productos)) {
          throw new Error('La respuesta no contiene una lista de productos')
        }

        setProductos(datos.productos)
      } catch (errorCarga) {
        if (errorCarga.name === 'AbortError') return
        console.error('No se pudieron cargar los productos de administración:', errorCarga)
        setError('No se pudo cargar el inventario. Verificá que el backend esté iniciado.')
      } finally {
        if (!controller.signal.aborted) setCargando(false)
      }
    }

    cargarProductos()
    return () => controller.abort()
  }, [recargar])

  function actualizarCampo(evento) {
    const { name, value, type, checked } = evento.target
    setFormulario((actual) => ({
      ...actual,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  function cancelarEdicion() {
    setProductoEditado(null)
    setFormulario(formularioVacio)
    setError('')
  }

  function editar(producto) {
    setProductoEditado(producto._id)
    setFormulario({
      nombre: producto.nombre || '',
      descripcion: producto.descripcion || '',
      categoria: producto.categoria || 'otros',
      codigo: producto.codigo || '',
      precio: String(producto.precio ?? ''),
      tipoStock: producto.stock?.tipo || 'cantidad',
      valorStock: String(producto.stock?.valor ?? ''),
      imagen: producto.imagenes?.[0] || '',
      activo: Boolean(producto.activo),
      destacado: Boolean(producto.destacado),
    })
    setMensaje('')
    setError('')
  }

  // Envía el producto al endpoint de creación o al de edición parcial.
  async function guardarProducto(evento) {
    evento.preventDefault()
    setGuardando(true)
    setError('')
    setMensaje('')

    const datosProducto = {
      nombre: formulario.nombre.trim(),
      descripcion: formulario.descripcion.trim(),
      categoria: formulario.categoria,
      precio: Number(formulario.precio),
      stock: {
        tipo: formulario.tipoStock,
        valor: Number(formulario.valorStock),
        unidad: formulario.tipoStock === 'peso' ? 'kg' : 'unidad',
      },
      imagenes: formulario.imagen.trim() ? [formulario.imagen.trim()] : [],
      activo: formulario.activo,
      destacado: formulario.destacado,
    }

    if (formulario.codigo.trim()) {
      datosProducto.codigo = formulario.codigo.trim()
    }

    const url = productoEditado
      ? `${API_PRODUCTOS_URL}/${productoEditado}`
      : API_PRODUCTOS_URL

    try {
      const respuesta = await fetch(url, {
        method: productoEditado ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datosProducto),
      })
      const datos = await respuesta.json()

      if (!respuesta.ok) {
        const erroresValidacion = datos.errores
          ?.map((detalle) => detalle.mensaje)
          .join(' ')
        throw new Error(erroresValidacion || datos.mensaje || 'No se pudo guardar el producto.')
      }

      setMensaje(datos.mensaje)
      cancelarEdicion()
      setRecargar((actual) => actual + 1)
    } catch (errorGuardado) {
      console.error('No se pudo guardar el producto:', errorGuardado)
      setError(errorGuardado.message || 'No se pudo guardar el producto.')
    } finally {
      setGuardando(false)
    }
  }

  // Solicita confirmación antes de eliminar definitivamente el producto.
  async function eliminar(producto) {
    if (!window.confirm(`¿Eliminar "${producto.nombre}"? Esta acción no se puede deshacer.`)) {
      return
    }

    setError('')
    setMensaje('')

    try {
      const respuesta = await fetch(`${API_PRODUCTOS_URL}/${producto._id}`, {
        method: 'DELETE',
      })
      const datos = await respuesta.json()

      if (!respuesta.ok) {
        throw new Error(datos.mensaje || 'No se pudo eliminar el producto.')
      }

      setMensaje(datos.mensaje)
      setProductos((actuales) => actuales.filter((item) => item._id !== producto._id))
      if (productoEditado === producto._id) cancelarEdicion()
    } catch (errorEliminacion) {
      console.error('No se pudo eliminar el producto:', errorEliminacion)
      setError(errorEliminacion.message || 'No se pudo eliminar el producto.')
    }
  }

  return (
    <section className="admin-products">
      <header className="admin-page-heading">
        <div>
          <h2>Gestión de productos</h2>
          <p>Creá productos, actualizá el stock y elegí cuáles se publican en la tienda.</p>
        </div>
      </header>

      {mensaje && <p className="admin-products__message" role="status">{mensaje}</p>}
      {error && <p className="admin-notice" role="alert">{error}</p>}

      <div className="admin-products__layout">
        <form className="admin-product-form" onSubmit={guardarProducto}>
          <div className="admin-product-form__heading">
            <h3>{productoEditado ? 'Editar producto' : 'Nuevo producto'}</h3>
            <p>Los campos con * son obligatorios.</p>
          </div>

          <label className="admin-product-form__field">
            <span>Nombre *</span>
            <input
              autoComplete="off"
              maxLength={120}
              name="nombre"
              onChange={actualizarCampo}
              required
              value={formulario.nombre}
            />
          </label>

          <label className="admin-product-form__field">
            <span>Categoría *</span>
            <select
              name="categoria"
              onChange={actualizarCampo}
              required
              value={formulario.categoria}
            >
              {categorias.map((categoria) => (
                <option key={categoria.valor} value={categoria.valor}>
                  {categoria.etiqueta}
                </option>
              ))}
            </select>
          </label>

          <label className="admin-product-form__field">
            <span>Descripción</span>
            <textarea
              maxLength={1000}
              name="descripcion"
              onChange={actualizarCampo}
              rows={3}
              value={formulario.descripcion}
            />
          </label>

          <div className="admin-product-form__row">
            <label className="admin-product-form__field">
              <span>Precio *</span>
              <input
                min="0"
                name="precio"
                onChange={actualizarCampo}
                required
                step="0.01"
                type="number"
                value={formulario.precio}
              />
            </label>
            <label className="admin-product-form__field">
              <span>Código (opcional)</span>
              <input
                autoComplete="off"
                name="codigo"
                onChange={actualizarCampo}
                value={formulario.codigo}
              />
            </label>
          </div>

          <fieldset className="admin-product-form__stock">
            <legend>Control de stock *</legend>
            <div className="admin-product-form__stock-options">
              <label>
                <input
                  checked={formulario.tipoStock === 'cantidad'}
                  name="tipoStock"
                  onChange={actualizarCampo}
                  type="radio"
                  value="cantidad"
                />
                Por unidad
              </label>
              <label>
                <input
                  checked={formulario.tipoStock === 'peso'}
                  name="tipoStock"
                  onChange={actualizarCampo}
                  type="radio"
                  value="peso"
                />
                Por peso (kg)
              </label>
            </div>
            <label className="admin-product-form__field">
              <span>Stock disponible ({formulario.tipoStock === 'peso' ? 'kg' : 'unidades'}) *</span>
              <input
                min="0"
                name="valorStock"
                onChange={actualizarCampo}
                required
                step={formulario.tipoStock === 'peso' ? '0.01' : '1'}
                type="number"
                value={formulario.valorStock}
              />
            </label>
          </fieldset>

          <label className="admin-product-form__field">
            <span>URL de imagen (opcional)</span>
            <input
              name="imagen"
              onChange={actualizarCampo}
              placeholder="https://..."
              type="url"
              value={formulario.imagen}
            />
          </label>

          <div className="admin-product-form__checks">
            <label>
              <input
                checked={formulario.activo}
                name="activo"
                onChange={actualizarCampo}
                type="checkbox"
              />
              Publicado en la tienda
            </label>
            <label>
              <input
                checked={formulario.destacado}
                name="destacado"
                onChange={actualizarCampo}
                type="checkbox"
              />
              Marcar como destacado
            </label>
          </div>

          <div className="admin-product-form__actions">
            <button className="admin-button admin-button--primary" disabled={guardando} type="submit">
              {guardando ? 'Guardando...' : productoEditado ? 'Guardar cambios' : 'Crear producto'}
            </button>
            {productoEditado && (
              <button
                className="admin-button admin-button--secondary"
                onClick={cancelarEdicion}
                type="button"
              >
                Cancelar
              </button>
            )}
          </div>
        </form>

        <section className="admin-product-list">
          <div className="admin-product-list__heading">
            <h3>Inventario</h3>
            <span>{productos.length} productos</span>
          </div>

          {cargando && <p className="admin-product-list__state" role="status">Cargando inventario...</p>}
          {!cargando && !error && productos.length === 0 && (
            <p className="admin-product-list__state">Todavía no hay productos. Podés crear el primero con el formulario.</p>
          )}

          <div className="admin-product-list__items">
            {productos.map((producto) => (
              <article className="admin-product-row" key={producto._id}>
                <div className="admin-product-row__main">
                  <div className="admin-product-row__image" aria-hidden="true">
                    {producto.imagenes?.[0] ? (
                      <img alt="" src={producto.imagenes[0]} />
                    ) : (
                      '🧺'
                    )}
                  </div>
                  <div className="admin-product-row__info">
                    <strong>{producto.nombre}</strong>
                    <span>{producto.categoria?.replace(/-/g, ' ')}</span>
                    <small>
                      Stock: {producto.stock?.valor} {producto.stock?.unidad}
                      {' · '}
                      {producto.activo ? 'Publicado' : 'Oculto'}
                    </small>
                  </div>
                  <strong className="admin-product-row__price">
                    {formatoPrecio.format(producto.precio)}
                  </strong>
                </div>
                <div className="admin-product-row__actions">
                  <button
                    className="admin-button admin-button--secondary"
                    onClick={() => editar(producto)}
                    type="button"
                  >
                    Editar
                  </button>
                  <button
                    className="admin-button admin-button--danger"
                    onClick={() => eliminar(producto)}
                    type="button"
                  >
                    Eliminar
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </section>
  )
}

export default GestionProductos
