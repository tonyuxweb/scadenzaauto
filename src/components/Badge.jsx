export default function Badge({ label, tone = 'blue' }) {
  return <span className={`badge tone-${tone}`}><span aria-hidden="true" />{label}</span>
}
