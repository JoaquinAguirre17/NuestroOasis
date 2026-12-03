import { useState } from 'react'
import { NavLink, Link } from 'react-router-dom'
import { useCarrito } from '../../contexto/CarritoContext.jsx'
import { useAuth } from '../../contexto/AuthContext.jsx'
import CarritoDrawer from '../Carrito/CarritoDrawer.jsx'
import AuthModal from '../Auth/AuthModal.jsx'
import './Navbar.css'

const categorias = [
  { to: '/categoria/frutas-verduras', label: 'Frutas y verduras' },
  { to: '/categoria/pollo', label: 'Pollo' },
  { to: '/categoria/medallones', label: 'Medallones' },
  { to: '/categoria/especialidades', label: 'Especialidades' },
]

function Navbar() {
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [authAbierto, setAuthAbierto] = useState(false)
  const { cantidadItems, setCarritoAbierto } = useCarrito()
  const { usuario, cerrarSesion } = useAuth()

  function cerrarMenu() {
    setMenuAbierto(false)
  }

  return (
    <>
      <header className="navbar">
      <Link className="navbar__brand" to="/" onClick={cerrarMenu} aria-label="Nuestro Oasis, inicio">
        <span className="navbar__brand-icon" aria-hidden="true">🌿</span>
        <span>Nuestro <strong>Oasis</strong></span>
      </Link>

      <button
        className="navbar__toggle"
        type="button"
        aria-label="Abrir menú"
        aria-expanded={menuAbierto}
        onClick={() => setMenuAbierto((actual) => !actual)}
      >
        <span />
        <span />
        <span />
      </button>

      <nav className={`navbar__nav${menuAbierto ? ' navbar__nav--open' : ''}`} aria-label="Navegación principal">
        <NavLink to="/" end onClick={cerrarMenu}>Inicio</NavLink>
        {categorias.map((categoria) => (
          <NavLink
            className={({ isActive }) => isActive ? 'navbar__link--active' : undefined}
            key={categoria.to}
            to={categoria.to}
            onClick={cerrarMenu}
          >
            {categoria.label}
          </NavLink>
        ))}
        {usuario ? (
          <div className="navbar__account">
            <Link to="/mi-cuenta" onClick={cerrarMenu} aria-label={`Abrir cuenta de ${usuario.nombre}`}>
              <span aria-hidden="true">👤</span>
              <span><strong>{usuario.nombre}</strong><small>{usuario.puntos} puntos</small></span>
            </Link>
            <button type="button" className="navbar__logout" onClick={cerrarSesion}>Salir</button>
          </div>
        ) : (
          <button
            className="navbar__login"
            type="button"
            onClick={() => {
              cerrarMenu()
              setAuthAbierto(true)
            }}
          >
            Iniciar sesión
          </button>
        )}
        <button
          className="navbar__cart"
          type="button"
          onClick={() => {
            cerrarMenu()
            setCarritoAbierto(true)
          }}
          aria-label={`Abrir carrito, ${cantidadItems} productos`}
        >
          <span aria-hidden="true">🛒</span>
          <span>Mi pedido</span>
          {cantidadItems > 0 && <strong>{cantidadItems}</strong>}
        </button>
      </nav>
      </header>
      <AuthModal abierto={authAbierto} cerrar={() => setAuthAbierto(false)} />
      <CarritoDrawer />
    </>
  )
}

export default Navbar
