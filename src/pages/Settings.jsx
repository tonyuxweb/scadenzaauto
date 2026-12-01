import { useEffect, useState } from 'react'
import { UserRound } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import PageHeader from '../components/PageHeader'
import Loading from '../components/Loading'
import { supabase } from '../services/supabase'
import { errorMessage } from '../utils/errors'

export default function Settings() {
  const { user } = useAuth()
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(true)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const { data, error: requestError } = await supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle()
        if (!active) return
        if (requestError) throw requestError
        setName(data?.full_name ?? '')
      } catch (requestError) {
        if (active) setError(errorMessage(requestError, 'Il profilo non è stato caricato.'))
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [user.id])

  async function save(event) {
    event.preventDefault()
    setPending(true)
    setError('')
    setSuccess('')
    try {
      const { error: requestError } = await supabase.from('profiles').upsert({ id: user.id, full_name: name.trim() })
      if (requestError) throw requestError
      setName(name.trim())
      setSuccess('Profilo aggiornato.')
    } catch (requestError) {
      setError(errorMessage(requestError, 'Non è stato possibile salvare il profilo.'))
    } finally {
      setPending(false)
    }
  }

  return <>
    <PageHeader title="Impostazioni" description="Gestisci il tuo profilo." />
    <section className="panel profile-panel">
      <div className="panel-heading"><h2><UserRound size={19} /> Profilo personale</h2></div>
      {loading ? <Loading /> : <form className="form-stack panel-body" onSubmit={save}>
        <label>Nome completo<input maxLength={120} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label>Email<input type="email" value={user.email ?? ''} readOnly /></label>
        {error && <p className="feedback error" role="alert">{error}</p>}
        {success && <p className="feedback success" role="status">{success}</p>}
        <button className="button primary" disabled={pending} type="submit">{pending ? 'Salvataggio…' : 'Salva profilo'}</button>
      </form>}
    </section>
  </>
}
