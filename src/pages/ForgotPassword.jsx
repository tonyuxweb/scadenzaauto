import { AuthForm, AuthPage, emailField, loginLink } from '../components/AuthForm'
import { useAuth } from '../context/AuthContext'

export default function ForgotPassword() {
  const { forgot, callbackError } = useAuth()
  return <AuthPage title="Recupera password" description="Ti invieremo un link per impostare una nuova password.">
    {callbackError && <p className="feedback error" role="alert">Il link è scaduto o non è valido. Richiedine uno nuovo.</p>}
    <AuthForm fields={[emailField]} action={({ email }) => forgot(email.trim())} submitText="Invia link"
      successText="Se esiste un account per questo indirizzo, riceverai un’email con il link di recupero." />
    <p className="auth-footer">{loginLink}</p>
  </AuthPage>
}
