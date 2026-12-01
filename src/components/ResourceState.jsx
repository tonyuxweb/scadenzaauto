import Loading from './Loading'

export default function ResourceState({ resource, children }) {
  if (resource.pending) return <div className="panel"><Loading /></div>
  if (resource.error) return <section className="panel panel-body form-stack">
    <p className="feedback error" role="alert">{resource.error}</p>
    <button className="button secondary" type="button" onClick={resource.refresh}>Riprova</button>
  </section>
  return children(resource.data)
}
