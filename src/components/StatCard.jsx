export default function StatCard({ icon: Icon, label, value, tone = 'blue' }) {
  return <article className="stat-card">
    <span className={`stat-icon tone-${tone}`}><Icon size={19} aria-hidden="true" /></span>
    <p>{label}</p>
    <strong>{value}</strong>
  </article>
}
