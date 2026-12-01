import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { AuthForm, AuthPage, newPasswordField } from '../components/AuthForm'
import Loading from '../components/Loading'
import { useAuth } from '../context/AuthContext'

export default function ResetPassword() {
  const { session, recovering, loading, reset } = useAuth()
  const [submitted, setSubmitted] = useState(false)

  async function save({ password }) {
    setSubmitted(true)
    try {
      await reset(password)
    } catch (error) {
      setSubmitted(false)
      throw error
    }
  }

  if (loading) return <Loading />
  if (!recovering) {
    if (submitted && session) {
      return <Navigate to="/dashboard" replace state={{ message: 'Password aggiornata.' }} />
    }
    return <Navigate to="/password-dimenticata" replace />
  }
  return <AuthPage title="Imposta una nuova password" description="Scegli la password da usare per accedere al tuo account.">
    <AuthForm fields={[newPasswordField, { ...newPasswordField, name: 'confirm', label: 'Conferma la password' }]}
      submitText="Salva password" action={save} />
  </AuthPage>
}
