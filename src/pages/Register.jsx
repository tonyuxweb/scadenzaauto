import { AuthForm, AuthPage, emailField, loginLink, newPasswordField } from '../components/AuthForm'
import { useAuth } from '../context/AuthContext'
import { displayError } from '../utils/errors'

export default function Register() {
  const { signUp } = useAuth()
  return <AuthPage title="Crea un account" description="Inizia a organizzare le tue automobili.">
    <AuthForm fields={[{ name: 'fullName', label: 'Nome completo', autoComplete: 'name', maxLength: 120 }, emailField, newPasswordField]}
      action={({ email, password, fullName }) => {
        if (!fullName.trim()) throw displayError('Inserisci il tuo nome.')
        return signUp(email.trim(), password, fullName.trim())
      }}
      submitText="Registrati" successText="Controlla la posta e apri il link per verificare il tuo indirizzo email." />
    <p className="auth-footer">{loginLink}</p>
  </AuthPage>
}
