import { Link, NavLink, Outlet } from 'react-router-dom'
import './AdminSeccion.css'
import './Componentes/AdminResumen.css'

const enlaces = [
  { to: '.', label: 'Resumen', icon: '▦', end: true },
  { to: 'productos', label: 'Productos', icon: '▣' },
  { to: 'pedidos', label: 'Pedidos', icon: '▤' },
  { to: 'ventas', label: 'Punto de venta', icon: '$' },
  { to: 'clientes', label: 'Clientes', icon: '◉' },
]

function AdminSeccion() {
  return (
    <div className="admin-panel">
      <aside className="admin-sidebar">
        <Link className="admin-brand" to="/">
          <span className="admin-brand__icon" aria-hidden="true">🌿</span>
          <span>Nuestro <strong>Oasis</strong></span>
        </Link>

        <p className="admin-sidebar__label">Administración</p>
        <nav className="admin-nav" aria-label="Navegación de administración">
          {enlaces.map((enlace) => (
            <NavLink
              className={({ isActive }) =>
                `admin-nav__link${isActive ? ' admin-nav__link--active' : ''}`
              }
              end={enlace.end}
              key={enlace.to}
              to={enlace.to}
            >
              <span className="admin-nav__icon" aria-hidden="true">{enlace.icon}</span>
              {enlace.label}
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar__bottom">
          <span>Panel de gestión</span>
          <Link to="/">Volver a la tienda ↗</Link>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div>
            <p className="admin-topbar__eyebrow">Nuestro Oasis</p>
            <h1>Administración</h1>
          </div>
          <span className="admin-topbar__status">
            <span aria-hidden="true" />
            Panel local
          </span>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default AdminSeccion
