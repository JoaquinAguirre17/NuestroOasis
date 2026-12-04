
import './App.css'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AdminSeccion from './Componentes/AdminSeccion/AdminSeccion.jsx'
import ResumenAdmin from './Componentes/AdminSeccion/Componentes/ResumenAdmin.jsx'
import GestionProductos from './Componentes/AdminSeccion/Componentes/GestionProductos.jsx'
import GestionPedidos from './Componentes/AdminSeccion/Componentes/GestionPedidos.jsx'
import GestionVentas from './Componentes/AdminSeccion/Componentes/GestionVentas.jsx'
import Home from './Componentes/Home/Home.jsx'
import Navbar from './Componentes/Navbar/Navbar.jsx'
import Categoria from './Componentes/Categoria/Categoria.jsx'
import MiCuenta from './Componentes/Auth/MiCuenta.jsx'
import RestablecerContrasena from './Componentes/Auth/RestablecerContrasena.jsx'
import GestionClientes from './Componentes/AdminSeccion/Componentes/GestionClientes.jsx'

function Tienda() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/categoria/:categoria" element={<Categoria />} />
        <Route path="/mi-cuenta" element={<MiCuenta />} />
      </Routes>
    </>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/restablecer-contrasena" element={<RestablecerContrasena />} />
        <Route path="/*" element={<Tienda />} />
        <Route path="/admin" element={<AdminSeccion />}>
          <Route index element={<ResumenAdmin />} />
          <Route path="productos" element={<GestionProductos />} />
          <Route path="pedidos" element={<GestionPedidos />} />
          <Route path="ventas" element={<GestionVentas />} />
          <Route path="clientes" element={<GestionClientes />} />
        </Route>
        <Route
          path="*"
          element={
            <main>
              <h1>404</h1>
              <p>La página que buscas no existe.</p>
            </main>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App
