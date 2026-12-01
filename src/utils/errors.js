const messages = {
  invalid_credentials: 'Email o password non corretta.',
  email_not_confirmed: 'Verifica l’indirizzo email prima di accedere.',
  user_already_exists: 'L’indirizzo email risulta già registrato.',
  email_exists: 'L’indirizzo email risulta già registrato.',
  weak_password: 'Scegli una password più sicura.',
  same_password: 'Scegli una password diversa da quella attuale.',
  over_email_send_rate_limit: 'Hai effettuato troppi tentativi. Riprova tra qualche minuto.',
  over_request_rate_limit: 'Hai effettuato troppi tentativi. Riprova tra qualche minuto.',
  otp_expired: 'Il link è scaduto. Richiedine uno nuovo.',
  '42501': 'Non hai i permessi per completare questa operazione.',
  '23503': 'L’automobile associata non è più disponibile.',
  '23505': 'Esiste già un elemento con gli stessi dati.',
  '23514': 'Controlla i dati o riprova ad aggiornare l’elenco prima di eliminare.',
  PGRST116: 'L’elemento non è disponibile.',
}

export function errorMessage(error, fallback = 'Si è verificato un errore. Riprova.') {
  return messages[error?.code] ?? (error instanceof Error && error.displayMessage ? error.message : fallback)
}

export function displayError(message) {
  return Object.assign(new Error(message), { displayMessage: true })
}
