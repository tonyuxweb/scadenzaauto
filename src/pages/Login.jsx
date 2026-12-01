import { Link, useLocation } from 'react-router-dom'
import { AuthForm, AuthPage, emailField } from '../components/AuthForm'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { signIn } = useAuth()
  const { state } = useLocation()
  return <AuthPage title="Accedi" description="Accedi per ritrovare le tue automobili.">
    {state?.message && <p className="feedback success" role="status">{state.message}</p>}
    <AuthForm fields={[emailField, { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password' }]}
      action={({ email, password }) => signIn(email.trim(), password)} submitText="Accedi">
      <Link className="auth-aux" to="/password-dimenticata">Password dimenticata?</Link>
    </AuthForm>
    <p className="auth-footer">Prima volta qui? <Link to="/registrazione">Crea un account</Link></p>
  </AuthPage>
}
