import './ModuloPendiente.css'

// Presenta una sección sin datos sin inventar métricas o registros.
function ModuloPendiente({ icono, titulo, descripcion, requisito }) {
  return (
    <section className="admin-page-placeholder">
      <div className="admin-page-placeholder__icon" aria-hidden="true">{icono}</div>
      <p className="admin-page-placeholder__eyebrow">Módulo de administración</p>
      <h2>{titulo}</h2>
      <p className="admin-page-placeholder__description">{descripcion}</p>
      <p className="admin-page-placeholder__requirement">{requisito}</p>
    </section>
  )
}

export default ModuloPendiente
