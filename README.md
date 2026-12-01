# ScadenzaAuto

[Apri ScadenzaAuto su GitHub Pages](https://tonyuxweb.github.io/scadenzaauto/)

ScadenzaAuto è un’app personale per organizzare automobili, scadenze, manutenzioni, spese e documenti. L’interfaccia è in italiano e si adatta a computer, tablet e smartphone. Le scadenze sono consultabili nell’applicazione. Le email sono limitate ai flussi di verifica dell’indirizzo e recupero password di Supabase Auth. L’applicazione non usa servizi di intelligenza artificiale.

Il frontend usa React, JavaScript, Vite, React Router, Lucide e Recharts. Supabase gestisce PostgreSQL, autenticazione e Storage. GitHub Pages serve la build statica. Il progetto può essere configurato con i piani gratuiti di Supabase e GitHub Pages, entro le rispettive quote.


## Avvio in locale

1. Installa Node.js 22.12 o successivo. Il workflow usa Node.js 24.
2. Crea e configura il progetto Supabase seguendo la sezione successiva.
3. Crea `.env.local` con le due variabili di [.env.example](.env.example) e avvia Vite.

```sh
npm ci
cp .env.example .env.local
# Inserisci i valori reali in .env.local.
npm run dev
```

Apri [http://localhost:5173/ScadenzaAuto/](http://localhost:5173/ScadenzaAuto/). La pagina di accesso segnala se il collegamento a Supabase manca.

| Variabile | Valore |
| --- | --- |
| `VITE_SUPABASE_URL` | Project URL del progetto Supabase, disponibile nel pannello **Connect**. |
| `VITE_SUPABASE_ANON_KEY` | Chiave pubblica **publishable** oppure chiave legacy **anon** dello stesso progetto. |

Le variabili `VITE_` sono incorporate nella build. La configurazione Vite rifiuta chiavi `service_role` o `sb_secret_`. I file `.env` locali sono ignorati da Git.

## Configurazione Supabase

1. Crea un progetto Supabase e apri **SQL Editor**. Esegui i file per intero nel seguente ordine, su un progetto in cui le tabelle di ScadenzaAuto non sono già presenti.

   1. [001_initial_schema.sql](supabase/migrations/001_initial_schema.sql) crea tabelle, relazioni, indici e profili.
   2. [002_rls_policies.sql](supabase/migrations/002_rls_policies.sql) applica le policy RLS per utente e per auto associata.
   3. [003_storage_policies.sql](supabase/migrations/003_storage_policies.sql) crea il bucket privato `documents`, le policy e il controllo sulle eliminazioni.

2. In **Authentication → Sign In / Providers**, abilita il provider **Email** e lascia attiva la conferma dell’indirizzo.
3. In **Authentication → URL Configuration**, imposta come **Site URL** l’indirizzo pubblico dell’app con la barra finale. Aggiungi anche gli indirizzi effettivamente usati alla lista **Redirect URLs**.

   - Produzione → `https://<proprietario>.github.io/ScadenzaAuto/`
   - Sviluppo → `http://localhost:5173/ScadenzaAuto/`
   - Anteprima locale, se usata → `http://localhost:4173/ScadenzaAuto/`

   L’host e la porta devono corrispondere a quelli aperti nel browser. Mantieni i link di conferma e recupero generati da Supabase (`{{ .ConfirmationURL }}`) nei relativi template. L’app legge il callback sulla pagina principale e poi riprende la navigazione con HashRouter.
4. Copia URL e chiave pubblica in `.env.local`. Registra un account e verifica la consegna dell’email. Le quote e i destinatari del servizio email integrato dipendono dalle impostazioni di Supabase. Se i destinatari del progetto lo richiedono, configura un SMTP personalizzato in **Authentication**.

Il database verifica il legame `(car_id, user_id)` anche quando si chiama Supabase direttamente. Le targhe accettano da 5 a 10 caratteri alfanumerici, con rimozione di spazi e trattini e conversione in maiuscolo nel modulo. Ogni utente può riutilizzare una targa presente nel garage di un altro utente.

Il bucket accetta PDF, JPEG, PNG e WEBP fino a 10 MiB. Un oggetto corrisponde a un record nell’archivio e a un percorso che include utente, auto e documento. L’accesso passa da URL firmati che scadono dopo 60 secondi. Per eliminare un documento o un’auto, l’app chiede alla Storage API di rimuovere i file prima di cancellare i record. Se la rimozione dei file viene interrotta, la cancellazione si può ripetere.

## Pubblicazione su GitHub Pages

1. Crea un repository GitHub pubblico chiamato esattamente `ScadenzaAuto`, con branch principale `main`. Pubblica i sorgenti includendo [il workflow](.github/workflows/deploy.yml).
2. Apri **Settings → Secrets and variables → Actions → Variables** e crea `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
3. Da **Settings → Pages → Build and deployment** scegli **GitHub Actions** come sorgente.
4. Configura l’URL di Pages nel progetto Supabase. Il primo push su `main` dopo la configurazione attiva i test e il deploy. Puoi anche avviare il workflow dalla scheda **Actions**.
5. Quando il deploy è passato, apri `https://<proprietario>.github.io/ScadenzaAuto/`. Accedi, visita ad esempio `#/automobili` e ricarica la pagina. Il server riceve sempre il percorso di base `/ScadenzaAuto/` e React Router legge la parte dopo `#`.

Per vedere la build in locale, esegui `npm run build` e `npm run preview`, poi apri [http://localhost:4173/ScadenzaAuto/](http://localhost:4173/ScadenzaAuto/).

## Test

```sh
npm test
npm run test:integration
npx playwright install chromium
npm run test:e2e
npm run build
```

- **Unitari** per validazione dei moduli, date, fasce di scadenza, importi, file e chiavi pubbliche.
- **SQL** su PostgreSQL locale tramite PGlite, con ruoli e schema minimo di Supabase. Verificano vincoli, proprietà, RLS e cancellazioni a cascata.
- **Browser** su una build servita sotto il percorso di GitHub Pages. Playwright intercetta le richieste HTTP per verificare auth, CRUD, caricamento, apertura e download, grafici, layout mobile e refresh. I dati di prova esistono solo nei test.
- **Supabase reale** con `npm run test:live` dopo aver applicato le migrazioni. Oltre alla configurazione in `.env.local`, valorizza `TEST_USER_A_EMAIL`, `TEST_USER_A_PASSWORD`, `TEST_USER_B_EMAIL` e `TEST_USER_B_PASSWORD` con due account di test distinti già verificati. Il test controlla accesso, CRUD, isolamento, upload, URL firmati e cancellazione dei file usando la chiave pubblica. Viene saltato quando manca la configurazione.

L’ultima verifica locale ha superato la build, 6 test unitari, 3 test SQL e 8 test Chromium. La verifica su Supabase reale e il deploy richiedono la configurazione del progetto e del repository.

Per verificare consegna e redirect delle email sul progetto pubblicato, registra un account, verifica l’indirizzo dalla posta, esci, usa **Password dimenticata?** e segui il link ricevuto. Accedi con la nuova password e ricarica una pagina interna. Ripeti il test di isolamento con due account e verifica che ciascuno visualizzi soltanto le proprie auto e i relativi dati.

## Struttura

- `src/pages` contiene le schermate in italiano.
- `src/components`, `src/layouts` e `src/styles` contengono navigazione, componenti e stili responsive.
- `src/context` gestisce la sessione. `src/services` comunica con Supabase.
- `src/utils` contiene validazione, formattazione e aggregazioni.
- `supabase/migrations` contiene le migrazioni SQL versionate.
- `tests` contiene le suite unitarie, SQL, browser e Supabase reale.
