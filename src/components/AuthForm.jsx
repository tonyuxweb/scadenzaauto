import { useState } from 'react'
import { ArrowRight, CarFront, Eye, EyeOff } from 'lucide-react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { configMessage, supabase } from '../services/supabase'
import { errorMessage } from '../utils/errors'
import Loading from './Loading'

export function AuthPage({ title, description, children }) {
  return <main className="auth-layout">
    <div className="auth-brand">
      <div className="brand"><span className="brand-icon"><CarFront size={22} /></span>ScadenzaAuto</div>
      <div className="auth-intro">
        <div className="auth-illustration" aria-hidden="true"><CarFront strokeWidth={1.2} /></div>
        <p>Il tuo garage digitale</p>
        <span>Scadenze, manutenzioni, spese e documenti delle tue auto in un unico posto.</span>
      </div>
    </div>
    <section className="auth-content">
      <div className="auth-card">
        <h1>{title}</h1>
        <p className="muted">{description}</p>
        {!supabase && <p className="feedback error" role="alert">{configMessage}</p>}
        {children}
      </div>
    </section>
  </main>
}

export function AuthForm({ fields, action, submitText, successText, children }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    const values = Object.fromEntries(new FormData(event.currentTarget))
    if ('confirm' in values && values.confirm !== values.password) {
      setError('Le password non coincidono.')
      return
    }
    setPending(true)
    try {
      await action(values)
      setSuccess(successText)
    } catch (requestError) {
      setError(errorMessage(requestError, 'Non è stato possibile completare la richiesta. Riprova.'))
    } finally {
      setPending(false)
    }
  }

  return <form className="form-stack" onSubmit={submit}>
    {fields.map(({ name, label, type = 'text', autoComplete, minLength, maxLength }) => {
      const password = type === 'password'
      return <label key={name}>{label}
        <span className={password ? 'password-field' : undefined}>
          <input name={name} type={password && showPassword ? 'text' : type} autoComplete={autoComplete}
            minLength={minLength} maxLength={maxLength} required />
          {password && name === 'password' && <button type="button" className="icon-button" onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? 'Nascondi password' : 'Mostra password'}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>}
        </span>
      </label>
    })}
    {children}
    {error && <p className="feedback error" role="alert">{error}</p>}
    {success && <p className="feedback success" role="status">{success}</p>}
    <button className="button primary" disabled={pending || !supabase} type="submit">
      {pending ? 'Attendi…' : submitText}<ArrowRight size={17} />
    </button>
  </form>
}

export function GuestRoute({ children }) {
  const { session, loading, recovering } = useAuth()
  if (loading) return <Loading />
  if (recovering) return <Navigate to="/reset-password" replace />
  if (session) return <Navigate to="/dashboard" replace />
  return children
}

export const emailField = { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', maxLength: 254 }
export const newPasswordField = {
  name: 'password', label: 'Password (almeno 8 caratteri)', type: 'password', autoComplete: 'new-password', minLength: 8, maxLength: 128,
}
export const loginLink = <Link to="/login">Torna all’accesso</Link>
