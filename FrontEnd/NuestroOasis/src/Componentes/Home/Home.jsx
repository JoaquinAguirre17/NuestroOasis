import './Home.css'
import { Link } from 'react-router-dom'
import Productos from '../Productos/Productos.jsx'

// Datos de las tarjetas de categorías; se recorren más abajo para no repetir el mismo JSX.
const categories = [
  { icon: '🥬', name: 'Frutas y verduras', detail: 'Frescura para todos los días', slug: 'frutas-verduras' },
  { icon: '🍗', name: 'Pollo', detail: 'Pata muslo, pechuga y más', slug: 'pollo' },
  { icon: '🍔', name: 'Medallones', detail: 'Una opción rica y práctica', slug: 'medallones' },
  { icon: '🥐', name: 'Especialidades', detail: 'Sabores propios de la casa', slug: 'especialidades' },
]

// Página de inicio de la verdulería, con enlaces internos a sus distintas secciones.
function Home() {
  return (
    <div className="home" id="inicio">
      <main>
        {/* Portada principal: presenta el negocio y guía al cliente hacia el pedido. */}
        <section className="home__hero" aria-labelledby="home-title">
          <div className="home__hero-copy">
            <p className="home__eyebrow">
              <span aria-hidden="true">✳</span> Tu almacén fresco de todos los días
            </p>
            <h1 id="home-title">
              Lo rico y fresco,
              <br />
              <span>más cerca tuyo.</span>
            </h1>
            <p className="home__intro">
              Frutas, verduras, pollo, medallones y esas especialidades de la casa
              que siempre dan ganas de compartir.
            </p>
            <div className="home__hero-actions">
              <a className="home__button home__button--primary" href="#catalogo">
                Elegir productos <span aria-hidden="true">→</span>
              </a>
              <a className="home__text-link" href="#como-pedir">
                ¿Cómo funciona?
              </a>
            </div>
            <div className="home__pickup-note">
              <span className="home__pickup-icon" aria-hidden="true">⌂</span>
              <span>
                <strong>Pedís online, retirás en el local</strong>
                <small>Elegí tus productos y pasá a buscarlos.</small>
              </span>
            </div>
          </div>

          {/* Ilustración decorativa hecha con CSS y emojis; no depende de imágenes externas. */}
          <div className="home__hero-art" aria-label="Ilustración de frutas y verduras frescas">
            <div className="home__art-sun" />
            <span className="home__art-leaf home__art-leaf--one" aria-hidden="true">✦</span>
            <span className="home__art-leaf home__art-leaf--two" aria-hidden="true">✳</span>
            <div className="home__produce-bowl">
              <span className="home__produce home__produce--apple" aria-hidden="true">🍎</span>
              <span className="home__produce home__produce--carrot" aria-hidden="true">🥕</span>
              <span className="home__produce home__produce--avocado" aria-hidden="true">🥑</span>
              <span className="home__produce home__produce--corn" aria-hidden="true">🌽</span>
              <span className="home__produce home__produce--orange" aria-hidden="true">🍊</span>
              <span className="home__produce home__produce--broccoli" aria-hidden="true">🥦</span>
              <span className="home__bowl-label">Fresco, rico y de acá</span>
            </div>
            <div className="home__art-caption">
              <span aria-hidden="true">☀</span>
              <span>Un poquito de oasis<br />para tu mesa</span>
            </div>
          </div>
        </section>

        {/* Categorías generales. Cada tarjeta lleva al lugar donde se mostrará el catálogo. */}
        <section className="home__categories home__section" id="categorias">
          <div className="home__section-heading">
            <div>
              <p className="home__eyebrow">Hay mucho para elegir</p>
              <h2>Todo lo que buscás, en un solo lugar.</h2>
            </div>
            <p>Del fresco de todos los días a algo rico para resolver la comida.</p>
          </div>

          <div className="home__category-grid">
            {/* map crea una tarjeta por cada elemento definido en categories. */}
            {categories.map((category) => (
              <Link className="home__category-card" to={`/categoria/${category.slug}`} key={category.name}>
                <span className="home__category-icon" aria-hidden="true">{category.icon}</span>
                <span className="home__category-name">{category.name}</span>
                <span className="home__category-detail">{category.detail}</span>
                <span className="home__category-arrow" aria-hidden="true">↗</span>
              </Link>
            ))}
          </div>
        </section>

        {/* Bloque destacado para arrollados y otras preparaciones propias del local. */}
        <section className="home__specialties home__section" id="especialidades">
          <div className="home__specialty-mark" aria-hidden="true">
            <span>✳</span>
            <span>🥐</span>
          </div>
          <div className="home__specialty-copy">
            <p className="home__eyebrow">Hecho con nuestro toque</p>
            <h2>Especialidades que tienen sabor a casa.</h2>
            <p>
              Arrollados y otras preparaciones especiales para sumar algo distinto
              a tu mesa. Encontrá los sabores de la casa en el catálogo.
            </p>
            <a className="home__text-link" href="#catalogo">
              Ver opciones <span aria-hidden="true">→</span>
            </a>
          </div>
          <div className="home__specialty-stamp" aria-label="Especialidades de la casa">
            <span>DE LA</span>
            <strong>CASA</strong>
            <span>CON CARIÑO</span>
          </div>
        </section>

        {/* El componente obtiene del backend los productos activos y los muestra en cards. */}
        <section className="home__catalog home__section" id="catalogo">
          <div className="home__section-heading">
            <div>
              <p className="home__eyebrow">Armá tu pedido</p>
              <h2>¿Qué te llevás hoy?</h2>
            </div>
            <p>Elegí tus favoritos y prepará tu visita al local.</p>
          </div>
          <Productos />
        </section>

        {/* Explica el recorrido esperado para hacer un pedido y retirarlo en el local. */}
        <section className="home__steps home__section" id="como-pedir">
          <div className="home__steps-heading">
            <p className="home__eyebrow">Fácil y sin vueltas</p>
            <h2>Tu pedido, en tres pasos.</h2>
          </div>
          <ol className="home__steps-list">
            <li>
              <span className="home__step-number">01</span>
              <div><strong>Elegí</strong><p>Explorá las categorías y encontrá lo que necesitás.</p></div>
            </li>
            <li>
              <span className="home__step-number">02</span>
              <div><strong>Armá tu pedido</strong><p>Sumá tus productos favoritos al pedido.</p></div>
            </li>
            <li>
              <span className="home__step-number">03</span>
              <div><strong>Pasá a retirar</strong><p>Te esperamos en el local para que lo lleves.</p></div>
            </li>
          </ol>
        </section>
      </main>

      {/* Pie de página con la marca y un enlace para volver al inicio. */}
      <footer className="home__footer">
        <a className="home__brand" href="#inicio">
          <span className="home__brand-icon" aria-hidden="true">🌿</span>
          <span>Nuestro <strong>Oasis</strong></span>
        </a>
        <p>Fresco, rico y más cerca de tu mesa.</p>
        <a href="#inicio">Volver arriba ↑</a>
      </footer>
    </div>
  )
}

export default Home
