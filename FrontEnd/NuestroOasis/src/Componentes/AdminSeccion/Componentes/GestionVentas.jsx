import { useEffect, useMemo, useState } from 'react'
import { API_CAJA_URL, API_PEDIDOS_URL, API_PRODUCTOS_URL } from '../../../servicios/api.js'
import './GestionVentas.css'

const formatoPrecio = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
})

const mediosPago = [
  { valor: 'efectivo', etiqueta: 'Efectivo', icono: '💵' },
  { valor: 'tarjeta', etiqueta: 'Tarjeta', icono: '💳' },
  { valor: 'transferencia', etiqueta: 'Transferencia', icono: '🏦' },
  { valor: 'mercado-pago', etiqueta: 'Mercado Pago', icono: '◉' },
]

function GestionVentas() {
  const [vista, setVista] = useState('venta')
  const [productos, setProductos] = useState([])
  const [ventas, setVentas] = useState([])
  const [carrito, setCarrito] = useState([])
  const [busqueda, setBusqueda] = useState('')
  const [categoria, setCategoria] = useState('todas')
  const [pagos, setPagos] = useState([{ metodo: 'efectivo', monto: '' }])
  const [pagoCombinado, setPagoCombinado] = useState(false)
  const [cliente, setCliente] = useState('')
  const [efectivoRecibido, setEfectivoRecibido] = useState('')
  const [cargando, setCargando] = useState(true)
  const [procesando, setProcesando] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [cajaSesion, setCajaSesion] = useState(null)
  const [totalesCaja, setTotalesCaja] = useState(null)
  const [efectivoInicial, setEfectivoInicial] = useState('')
  const [cajero, setCajero] = useState('Administrador')
  const [efectivoContado, setEfectivoContado] = useState('')
  const [observacionesCierre, setObservacionesCierre] = useState('')
  const [movimiento, setMovimiento] = useState({
    tipo: 'gasto',
    concepto: '',
    monto: '',
  })
  const [sesionesCerradas, setSesionesCerradas] = useState([])
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [resumen, setResumen] = useState(null)
  const [ventasResumen, setVentasResumen] = useState([])

  async function cargarDatos() {
    setCargando(true)
    setError('')

    try {
      const [respuestaProductos, respuestaVentas] = await Promise.all([
        fetch(`${API_PRODUCTOS_URL}?incluirInactivos=false`),
        fetch(API_PEDIDOS_URL),
      ])
      const datosProductos = await respuestaProductos.json()
      const datosVentas = await respuestaVentas.json()

      if (!respuestaProductos.ok) throw new Error(datosProductos.mensaje || 'No se pudieron cargar los productos.')
      if (!respuestaVentas.ok) throw new Error(datosVentas.mensaje || 'No se pudieron cargar las ventas.')

      setProductos(Array.isArray(datosProductos.productos) ? datosProductos.productos : [])
      setVentas(
        Array.isArray(datosVentas.pedidos)
          ? datosVentas.pedidos.filter((pedido) => pedido.origen === 'pos')
          : [],
      )
    } catch (errorCarga) {
      setError(errorCarga.message)
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargarDatos()
    cargarCaja()
    cargarSesiones()
    cargarResumen()
  }, [])

  async function cargarCaja() {
    try {
      const respuesta = await fetch(`${API_CAJA_URL}/activa`)
      const datos = await respuesta.json()
      if (!respuesta.ok) throw new Error(datos.mensaje || 'No se pudo consultar la caja.')
      setCajaSesion(datos.sesion)
      setTotalesCaja(datos.totales)
    } catch (errorCaja) {
      setError(errorCaja.message)
    }
  }

  async function cargarSesiones() {
    try {
      const respuesta = await fetch(`${API_CAJA_URL}/sesiones`)
      const datos = await respuesta.json()
      if (!respuesta.ok) throw new Error(datos.mensaje || 'No se pudo cargar el historial.')
      setSesionesCerradas(datos.sesiones || [])
    } catch (errorHistorial) {
      setError(errorHistorial.message)
    }
  }

  async function cargarResumen() {
    try {
      const parametros = new URLSearchParams()
      if (desde) parametros.set('desde', desde)
      if (hasta) parametros.set('hasta', hasta)
      const respuesta = await fetch(`${API_CAJA_URL}/resumen${parametros.size ? `?${parametros}` : ''}`)
      const datos = await respuesta.json()
      if (!respuesta.ok) throw new Error(datos.mensaje || 'No se pudo generar el reporte.')
      setResumen(datos.resumen)
      setVentasResumen(datos.ventas || [])
    } catch (errorReporte) {
      setError(errorReporte.message)
    }
  }

  async function abrirCaja() {
    setError('')
    setMensaje('')
    try {
      const respuesta = await fetch(`${API_CAJA_URL}/abrir`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cajero: cajero.trim(),
          efectivoInicial: Number(efectivoInicial || 0),
        }),
      })
      const datos = await respuesta.json()
      if (!respuesta.ok) throw new Error(datos.mensaje || 'No se pudo abrir la caja.')
      setCajaSesion(datos.sesion)
      setTotalesCaja(datos.totales)
      setMensaje(datos.mensaje)
      setEfectivoInicial('')
    } catch (errorApertura) {
      setError(errorApertura.message)
    }
  }

  async function agregarMovimientoCaja() {
    setError('')
    setMensaje('')
    if (!cajaSesion) return
    if (!movimiento.concepto.trim() || Number(movimiento.monto) <= 0) {
      setError('Completá el concepto y un monto válido.')
      return
    }
    try {
      const respuesta = await fetch(`${API_CAJA_URL}/${cajaSesion._id}/movimiento`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(movimiento),
      })
      const datos = await respuesta.json()
      if (!respuesta.ok) throw new Error(datos.mensaje || 'No se pudo registrar el movimiento.')
      setCajaSesion(datos.sesion)
      setTotalesCaja(datos.totales)
      setMovimiento({ tipo: 'gasto', concepto: '', monto: '' })
      setMensaje(datos.mensaje)
    } catch (errorMovimiento) {
      setError(errorMovimiento.message)
    }
  }

  async function cerrarCaja() {
    setError('')
    setMensaje('')
    if (!cajaSesion) return
    if (efectivoContado === '') {
      setError('Ingresá el efectivo contado para realizar el arqueo.')
      return
    }
    try {
      const respuesta = await fetch(`${API_CAJA_URL}/${cajaSesion._id}/cerrar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          efectivoContado: Number(efectivoContado),
          observaciones: observacionesCierre,
        }),
      })
      const datos = await respuesta.json()
      if (!respuesta.ok) throw new Error(datos.mensaje || 'No se pudo cerrar la caja.')
      setCajaSesion(null)
      setTotalesCaja(null)
      setEfectivoContado('')
      setObservacionesCierre('')
      setMensaje(
        `Caja cerrada. Diferencia: ${formatoPrecio.format(datos.diferencia)}`,
      )
      await cargarSesiones()
    } catch (errorCierre) {
      setError(errorCierre.message)
    }
  }

  function exportarCsv() {
    if (!ventasResumen.length) {
      setError('No hay ventas para exportar en el período seleccionado.')
      return
    }

    const filas = [
      ['Fecha', 'Número', 'Cliente', 'Productos', 'Subtotal', 'Descuento', 'Total', 'Medios de pago', 'Estado'],
      ...ventasResumen.map((venta) => [
        new Date(venta.createdAt).toLocaleString('es-AR'),
        `#${venta._id.slice(-6).toUpperCase()}`,
        venta.cliente?.nombre || 'Consumidor final',
        venta.items.map((item) => `${item.nombre} (${item.cantidad} ${item.unidad})`).join(' | '),
        venta.subtotal,
        venta.descuento,
        venta.total,
        (venta.pagos || []).map((pago) => `${pago.metodo}: ${pago.monto}`).join(' | '),
        venta.estado,
      ]),
    ]
    const csv = filas
      .map((fila) => fila.map((valor) => `"${String(valor).replaceAll('"', '""')}"`).join(','))
      .join('\n')
    const blob = new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const enlace = document.createElement('a')
    enlace.href = url
    enlace.download = `ventas-${desde || 'desde-inicio'}-${hasta || 'hoy'}.csv`
    enlace.click()
    URL.revokeObjectURL(url)
  }

  const categorias = useMemo(
    () => [...new Set(productos.map((producto) => producto.categoria))],
    [productos],
  )

  const productosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase()
    return productos.filter((producto) => {
      const coincideCategoria = categoria === 'todas' || producto.categoria === categoria
      const coincideTexto =
        !texto ||
        producto.nombre.toLowerCase().includes(texto) ||
        (producto.codigo || '').toLowerCase().includes(texto)
      return coincideCategoria && coincideTexto && producto.stock?.valor > 0
    })
  }, [productos, busqueda, categoria])

  const total = useMemo(
    () => carrito.reduce((suma, item) => suma + item.precio * item.cantidad, 0),
    [carrito],
  )

  const pagado = useMemo(
    () => pagos.reduce((suma, pago) => suma + (Number(pago.monto) || 0), 0),
    [pagos],
  )

  const faltante = Math.max(0, total - pagado)
  const efectivoAPagar = pagoCombinado
    ? pagos
        .filter((pago) => pago.metodo === 'efectivo')
        .reduce((suma, pago) => suma + (Number(pago.monto) || 0), 0)
    : pagos[0]?.metodo === 'efectivo'
      ? total
      : 0
  const cambio = Math.max(0, (Number(efectivoRecibido) || 0) - efectivoAPagar)

  function agregarProducto(producto) {
    const incremento = producto.stock?.tipo === 'peso' ? 0.1 : 1
    setCarrito((actual) => {
      const existente = actual.find((item) => item._id === producto._id)
      if (existente) {
        const siguienteCantidad = existente.cantidad + incremento
        if (siguienteCantidad > producto.stock.valor) return actual
        return actual.map((item) =>
          item._id === producto._id
            ? { ...item, cantidad: siguienteCantidad }
            : item,
        )
      }
      return [
        ...actual,
        {
          _id: producto._id,
          nombre: producto.nombre,
          precio: producto.precio,
          cantidad: incremento,
          unidad: producto.stock?.unidad || 'unidad',
          tipoStock: producto.stock?.tipo || 'cantidad',
          maximo: producto.stock?.valor || 0,
          imagen: producto.imagenes?.[0] || '',
        },
      ]
    })
  }

  function cambiarCantidad(item, cantidad) {
    const siguiente = Number(cantidad)
    if (!Number.isFinite(siguiente) || siguiente <= 0) {
      setCarrito((actual) => actual.filter((producto) => producto._id !== item._id))
      return
    }
    setCarrito((actual) =>
      actual.map((producto) =>
        producto._id === item._id
          ? { ...producto, cantidad: Math.min(siguiente, item.maximo) }
          : producto,
      ),
    )
  }

  function actualizarPago(indice, campo, valor) {
    setPagos((actuales) =>
      actuales.map((pago, posicion) =>
        posicion === indice ? { ...pago, [campo]: valor } : pago,
      ),
    )
  }

  function elegirMedio(medio) {
    setPagoCombinado(false)
    setPagos([{ metodo: medio, monto: total ? total.toFixed(2) : '' }])
    setEfectivoRecibido(medio === 'efectivo' && total ? total.toFixed(2) : '')
  }

  function activarPagoCombinado() {
    setPagoCombinado(true)
    setPagos([
      { metodo: 'efectivo', monto: '' },
      { metodo: 'tarjeta', monto: '' },
    ])
    setEfectivoRecibido('')
  }

  async function finalizarVenta() {
    setError('')
    setMensaje('')

    if (carrito.length === 0) {
      setError('Agregá al menos un producto a la venta.')
      return
    }

    const pagosPreparados = pagoCombinado
      ? pagos
          .filter((pago) => Number(pago.monto) > 0)
          .map((pago) => ({ metodo: pago.metodo, monto: Number(pago.monto) }))
      : [{ metodo: pagos[0].metodo, monto: total }]

    if (pagosPreparados.length === 0) {
      setError('Cargá los importes de los medios de pago.')
      return
    }
    if (Math.abs(pagosPreparados.reduce((suma, pago) => suma + pago.monto, 0) - total) > 0.01) {
      setError('La suma de los medios de pago debe coincidir con el total.')
      return
    }
    if (
      efectivoAPagar > 0 &&
      (Number(efectivoRecibido) || 0) < efectivoAPagar
    ) {
      setError('El efectivo recibido no alcanza para cubrir la parte en efectivo.')
      return
    }

    setProcesando(true)
    try {
      const respuesta = await fetch(`${API_PEDIDOS_URL}/pos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cliente: {
            nombre: cliente.trim(),
            notas: 'Venta realizada en el punto de venta.',
          },
          items: carrito.map((item) => ({
            productoId: item._id,
            cantidad: item.cantidad,
          })),
          pagos: pagosPreparados,
        }),
      })
      const datos = await respuesta.json()
      if (!respuesta.ok) throw new Error(datos.mensaje || 'No se pudo registrar la venta.')

      setMensaje(`Venta registrada: ${formatoPrecio.format(datos.pedido.total)}`)
      setCarrito([])
      setPagos([{ metodo: 'efectivo', monto: '' }])
      setPagoCombinado(false)
      setEfectivoRecibido('')
      setCliente('')
      await cargarDatos()
      await cargarCaja()
      await cargarResumen()
    } catch (errorVenta) {
      setError(errorVenta.message)
    } finally {
      setProcesando(false)
    }
  }

  return (
    <section className="pos">
      <header className="admin-page-heading pos-heading">
        <div>
          <h2>Punto de venta</h2>
          <p>Buscá productos, armá la venta y registrá uno o varios medios de pago.</p>
        </div>
        <button className="admin-button admin-button--secondary" onClick={cargarDatos} type="button">
          Actualizar
        </button>
      </header>

      {mensaje && <p className="pos-message" role="status">{mensaje}</p>}
      {error && <p className="admin-notice" role="alert">{error}</p>}

      <nav className="pos-tabs" aria-label="Secciones del punto de venta">
        <button
          className={vista === 'venta' ? 'pos-tabs__active' : ''}
          onClick={() => setVista('venta')}
          type="button"
        >
          Venta
        </button>
        <button
          className={vista === 'caja' ? 'pos-tabs__active' : ''}
          onClick={() => setVista('caja')}
          type="button"
        >
          Caja y cierre
        </button>
        <button
          className={vista === 'reportes' ? 'pos-tabs__active' : ''}
          onClick={() => setVista('reportes')}
          type="button"
        >
          Reportes
        </button>
      </nav>

      {!cajaSesion && vista === 'venta' && (
        <div className="pos-box-alert">
          <span>La caja está cerrada.</span>
          <button onClick={() => setVista('caja')} type="button">Abrir caja</button>
        </div>
      )}

      {vista === 'venta' && <div className="pos-layout">
        <div className="pos-products">
          <div className="pos-tools">
            <label className="pos-search">
              <span aria-hidden="true">⌕</span>
              <input
                autoComplete="off"
                onChange={(evento) => setBusqueda(evento.target.value)}
                placeholder="Buscar por nombre o código..."
                value={busqueda}
              />
            </label>
            <select
              aria-label="Filtrar por categoría"
              onChange={(evento) => setCategoria(evento.target.value)}
              value={categoria}
            >
              <option value="todas">Todas las categorías</option>
              {categorias.map((nombre) => (
                <option key={nombre} value={nombre}>
                  {nombre.replace(/-/g, ' ').replace(/\b\w/g, (letra) => letra.toUpperCase())}
                </option>
              ))}
            </select>
          </div>

          {cargando ? (
            <p className="pos-state">Cargando productos...</p>
          ) : productosFiltrados.length === 0 ? (
            <p className="pos-state">No se encontraron productos disponibles.</p>
          ) : (
            <div className="pos-product-grid">
              {productosFiltrados.map((producto) => (
                <button
                  className="pos-product-card"
                  key={producto._id}
                  onClick={() => agregarProducto(producto)}
                  type="button"
                >
                  <span className="pos-product-card__image" aria-hidden="true">
                    {producto.imagenes?.[0] ? (
                      <img alt="" src={producto.imagenes[0]} />
                    ) : (
                      '🧺'
                    )}
                  </span>
                  <span className="pos-product-card__name">{producto.nombre}</span>
                  <span className="pos-product-card__meta">
                    {producto.stock.valor} {producto.stock.unidad}
                  </span>
                  <strong>{formatoPrecio.format(producto.precio)}</strong>
                </button>
              ))}
            </div>
          )}
        </div>

        <aside className="pos-checkout">
          <div className="pos-checkout__heading">
            <h3>Venta actual</h3>
            <span>{carrito.length} productos</span>
          </div>

          <label className="pos-client">
            <span>Cliente (opcional)</span>
            <input
              onChange={(evento) => setCliente(evento.target.value)}
              placeholder="Consumidor final"
              value={cliente}
            />
          </label>

          <div className="pos-cart">
            {carrito.length === 0 ? (
              <p className="pos-cart__empty">Seleccioná productos para comenzar.</p>
            ) : (
              carrito.map((item) => (
                <div className="pos-cart-item" key={item._id}>
                  <div>
                    <strong>{item.nombre}</strong>
                    <span>{formatoPrecio.format(item.precio)} c/{item.unidad}</span>
                  </div>
                  <div className="pos-cart-item__qty">
                    <button
                      aria-label={`Reducir ${item.nombre}`}
                      onClick={() =>
                        cambiarCantidad(item, item.cantidad - (item.tipoStock === 'peso' ? 0.1 : 1))
                      }
                      type="button"
                    >
                      −
                    </button>
                    <input
                      aria-label={`Cantidad de ${item.nombre}`}
                      max={item.maximo}
                      min={item.tipoStock === 'peso' ? 0.1 : 1}
                      onChange={(evento) => cambiarCantidad(item, evento.target.value)}
                      step={item.tipoStock === 'peso' ? 0.1 : 1}
                      type="number"
                      value={item.cantidad}
                    />
                    <button
                      aria-label={`Aumentar ${item.nombre}`}
                      onClick={() =>
                        cambiarCantidad(item, item.cantidad + (item.tipoStock === 'peso' ? 0.1 : 1))
                      }
                      type="button"
                    >
                      +
                    </button>
                  </div>
                  <strong>{formatoPrecio.format(item.precio * item.cantidad)}</strong>
                  <button
                    className="pos-cart-item__remove"
                    aria-label={`Eliminar ${item.nombre}`}
                    onClick={() => setCarrito((actual) => actual.filter((producto) => producto._id !== item._id))}
                    type="button"
                  >
                    ×
                  </button>
                </div>
              ))
            )}
          </div>

          <section className="pos-payments">
            <div className="pos-payments__heading">
              <h4>Medios de pago</h4>
            </div>
            <div className="pos-payment-options">
              {mediosPago.map((medio) => (
                <button
                  className={
                    !pagoCombinado && pagos[0]?.metodo === medio.valor
                      ? 'pos-payment-option pos-payment-option--active'
                      : 'pos-payment-option'
                  }
                  key={medio.valor}
                  onClick={() => elegirMedio(medio.valor)}
                  type="button"
                >
                  <span aria-hidden="true">{medio.icono}</span>
                  {medio.etiqueta}
                </button>
              ))}
            </div>

            <button
              className={pagoCombinado ? 'pos-combined-button pos-combined-button--active' : 'pos-combined-button'}
              onClick={activarPagoCombinado}
              type="button"
            >
              Pago combinado
            </button>

            {pagoCombinado && (
              <div className="pos-combined-payments">
                {pagos.map((pago, indice) => (
                  <label key={indice}>
                    <span>{indice === 0 ? 'Primer pago' : 'Segundo pago'}</span>
                    <select
                      aria-label={`Medio del pago ${indice + 1}`}
                      onChange={(evento) => actualizarPago(indice, 'metodo', evento.target.value)}
                      value={pago.metodo}
                    >
                      {mediosPago.map((medio) => (
                        <option key={medio.valor} value={medio.valor}>
                          {medio.etiqueta}
                        </option>
                      ))}
                    </select>
                    <input
                      aria-label={`Importe del pago ${indice + 1}`}
                      min="0"
                      onChange={(evento) => actualizarPago(indice, 'monto', evento.target.value)}
                      placeholder="$0"
                      step="0.01"
                      type="number"
                      value={pago.monto}
                    />
                  </label>
                ))}
                <button
                  className="pos-remainder-button"
                  onClick={() =>
                    setPagos((actuales) => {
                      const primerMonto = Number(actuales[0].monto) || 0
                      return [
                        actuales[0],
                        { ...actuales[1], monto: Math.max(0, total - primerMonto).toFixed(2) },
                      ]
                    })
                  }
                  type="button"
                >
                  Completar resto
                </button>
              </div>
            )}

            {efectivoAPagar > 0 && (
              <label className="pos-cash">
                <span>Recibido en efectivo</span>
                <input
                  min={efectivoAPagar || 0}
                  onChange={(evento) => setEfectivoRecibido(evento.target.value)}
                  placeholder="$0"
                  step="0.01"
                  type="number"
                  value={efectivoRecibido}
                />
              </label>
            )}
          </section>

          <div className="pos-totals">
            <div><span>Subtotal</span><strong>{formatoPrecio.format(total)}</strong></div>
            {pagoCombinado && pagado !== total && (
              <div className="pos-totals__pending">
                <span>{faltante > 0 ? 'Falta completar' : 'Importe ajustado'}</span>
                <strong>{formatoPrecio.format(Math.abs(total - pagado))}</strong>
              </div>
            )}
            {cambio > 0 && (
              <div><span>Vuelto</span><strong>{formatoPrecio.format(cambio)}</strong></div>
            )}
            <div className="pos-totals__total">
              <span>Total</span>
              <strong>{formatoPrecio.format(total)}</strong>
            </div>
          </div>

          <button
            className="pos-checkout__button"
            disabled={procesando || carrito.length === 0 || !cajaSesion}
            onClick={finalizarVenta}
            type="button"
          >
            {procesando ? 'Registrando...' : `Cobrar ${formatoPrecio.format(total)}`}
          </button>
        </aside>
      </div>}

      {vista === 'caja' && (
        <div className="pos-cash-management">
          {!cajaSesion ? (
            <section className="pos-cash-panel">
              <h3>Apertura de caja</h3>
              <p>Indicá quién opera y cuánto efectivo había al iniciar el turno.</p>
              <label>
                <span>Cajero</span>
                <input
                  onChange={(evento) => setCajero(evento.target.value)}
                  value={cajero}
                />
              </label>
              <label>
                <span>Efectivo inicial</span>
                <input
                  min="0"
                  onChange={(evento) => setEfectivoInicial(evento.target.value)}
                  step="0.01"
                  type="number"
                  value={efectivoInicial}
                />
              </label>
              <button className="pos-primary-button" onClick={abrirCaja} type="button">
                Abrir caja
              </button>
            </section>
          ) : (
            <section className="pos-cash-panel pos-cash-panel--wide">
              <div className="pos-cash-status">
                <div>
                  <span>Caja abierta</span>
                  <h3>{cajaSesion.cajero}</h3>
                  <p>Desde {new Date(cajaSesion.apertura).toLocaleString('es-AR')}</p>
                </div>
                <strong>{formatoPrecio.format(totalesCaja?.efectivoEsperado || 0)}</strong>
                <span>Efectivo esperado</span>
              </div>

              <div className="pos-cash-totals">
                <article><span>Ventas</span><strong>{totalesCaja?.ventas || 0}</strong></article>
                <article><span>Total vendido</span><strong>{formatoPrecio.format(totalesCaja?.total || 0)}</strong></article>
                <article><span>Efectivo</span><strong>{formatoPrecio.format(totalesCaja?.efectivoSistema || 0)}</strong></article>
                <article><span>Tarjeta</span><strong>{formatoPrecio.format(totalesCaja?.tarjeta || 0)}</strong></article>
                <article><span>Transferencia</span><strong>{formatoPrecio.format(totalesCaja?.transferencia || 0)}</strong></article>
                <article><span>Mercado Pago</span><strong>{formatoPrecio.format(totalesCaja?.mercadoPago || 0)}</strong></article>
              </div>

              <div className="pos-cash-actions">
                <section>
                  <h4>Ingreso, gasto o retiro</h4>
                  <div className="pos-movement-form">
                    <select
                      onChange={(evento) => setMovimiento((actual) => ({ ...actual, tipo: evento.target.value }))}
                      value={movimiento.tipo}
                    >
                      <option value="ingreso">Ingreso</option>
                      <option value="gasto">Gasto</option>
                      <option value="retiro">Retiro</option>
                    </select>
                    <input
                      onChange={(evento) => setMovimiento((actual) => ({ ...actual, concepto: evento.target.value }))}
                      placeholder="Concepto"
                      value={movimiento.concepto}
                    />
                    <input
                      min="0"
                      onChange={(evento) => setMovimiento((actual) => ({ ...actual, monto: evento.target.value }))}
                      placeholder="$0"
                      step="0.01"
                      type="number"
                      value={movimiento.monto}
                    />
                    <button onClick={agregarMovimientoCaja} type="button">Registrar</button>
                  </div>
                  <div className="pos-cash-movement-summary">
                    <span>Ingresos: <strong>{formatoPrecio.format(totalesCaja?.ingresos || 0)}</strong></span>
                    <span>Gastos: <strong>{formatoPrecio.format(totalesCaja?.gastos || 0)}</strong></span>
                    <span>Retiros: <strong>{formatoPrecio.format(totalesCaja?.retiros || 0)}</strong></span>
                  </div>
                </section>

                <section>
                  <h4>Arqueo y cierre</h4>
                  <label>
                    <span>Efectivo contado físicamente</span>
                    <input
                      min="0"
                      onChange={(evento) => setEfectivoContado(evento.target.value)}
                      step="0.01"
                      type="number"
                      value={efectivoContado}
                    />
                  </label>
                  <label>
                    <span>Observaciones</span>
                    <textarea
                      onChange={(evento) => setObservacionesCierre(evento.target.value)}
                      rows={2}
                      value={observacionesCierre}
                    />
                  </label>
                  <div className="pos-close-difference">
                    Diferencia esperada:{' '}
                    <strong>
                      {efectivoContado === ''
                        ? formatoPrecio.format(0)
                        : formatoPrecio.format(Number(efectivoContado) - (totalesCaja?.efectivoEsperado || 0))}
                    </strong>
                  </div>
                  <button className="pos-close-button" onClick={cerrarCaja} type="button">
                    Cerrar caja
                  </button>
                </section>
              </div>
            </section>
          )}

          {sesionesCerradas.length > 0 && (
            <section className="pos-cash-history">
              <h3>Últimos cierres</h3>
              {sesionesCerradas.map((sesion) => (
                <article key={sesion._id}>
                  <div>
                    <strong>{sesion.cajero}</strong>
                    <span>{new Date(sesion.apertura).toLocaleString('es-AR')} – {new Date(sesion.cierre).toLocaleString('es-AR')}</span>
                  </div>
                  <div><span>Ventas</span><strong>{sesion.totalesCierre?.ventas || 0}</strong></div>
                  <div><span>Total</span><strong>{formatoPrecio.format(sesion.totalesCierre?.total || 0)}</strong></div>
                  <div>
                    <span>Diferencia</span>
                    <strong className={sesion.diferencia ? 'pos-difference--bad' : 'pos-difference--ok'}>
                      {formatoPrecio.format(sesion.diferencia || 0)}
                    </strong>
                  </div>
                </article>
              ))}
            </section>
          )}
        </div>
      )}

      {vista === 'reportes' && (
        <div className="pos-reports">
          <section className="pos-report-tools">
            <label>
              <span>Desde</span>
              <input type="date" value={desde} onChange={(evento) => setDesde(evento.target.value)} />
            </label>
            <label>
              <span>Hasta</span>
              <input type="date" value={hasta} onChange={(evento) => setHasta(evento.target.value)} />
            </label>
            <button className="admin-button admin-button--secondary" onClick={cargarResumen} type="button">
              Aplicar
            </button>
            <button className="pos-primary-button" onClick={exportarCsv} type="button">
              Exportar CSV
            </button>
          </section>

          {resumen && (
            <>
              <div className="pos-report-cards">
                <article><span>Ventas</span><strong>{resumen.ventas}</strong></article>
                <article><span>Facturación</span><strong>{formatoPrecio.format(resumen.total)}</strong></article>
                <article><span>Efectivo</span><strong>{formatoPrecio.format(resumen.efectivo)}</strong></article>
                <article><span>Tarjeta</span><strong>{formatoPrecio.format(resumen.tarjeta)}</strong></article>
                <article><span>Transferencia</span><strong>{formatoPrecio.format(resumen.transferencia)}</strong></article>
                <article><span>Mercado Pago</span><strong>{formatoPrecio.format(resumen.mercadoPago)}</strong></article>
              </div>

              <div className="pos-report-columns">
                <section>
                  <h3>Productos vendidos</h3>
                  {resumen.productos.length === 0 ? (
                    <p className="pos-state">No hay productos en el período.</p>
                  ) : resumen.productos.map((producto) => (
                    <article key={producto.nombre}>
                      <div>
                        <strong>{producto.nombre}</strong>
                        <span>{producto.cantidad} {producto.unidades}</span>
                      </div>
                      <strong>{formatoPrecio.format(producto.total)}</strong>
                    </article>
                  ))}
                </section>
                <section>
                  <h3>Últimas ventas</h3>
                  {ventasResumen.slice(0, 20).map((venta) => (
                    <article key={venta._id}>
                      <div>
                        <strong>#{venta._id.slice(-6).toUpperCase()}</strong>
                        <span>{new Date(venta.createdAt).toLocaleString('es-AR')}</span>
                      </div>
                      <strong>{formatoPrecio.format(venta.total)}</strong>
                    </article>
                  ))}
                </section>
              </div>
            </>
          )}
        </div>
      )}

      {vista === 'venta' && ventas.length > 0 && (
        <section className="pos-recent">
          <h3>Últimas ventas de caja</h3>
          {ventas.slice(0, 5).map((venta) => (
            <article key={venta._id}>
              <div>
                <strong>#{venta._id.slice(-6).toUpperCase()}</strong>
                <span>{new Date(venta.createdAt).toLocaleString('es-AR')}</span>
              </div>
              <span>{venta.pagos?.map((pago) => mediosPago.find((medio) => medio.valor === pago.metodo)?.etiqueta || pago.metodo).join(' + ')}</span>
              <strong>{formatoPrecio.format(venta.total)}</strong>
            </article>
          ))}
        </section>
      )}
    </section>
  )
}

export default GestionVentas
