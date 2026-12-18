# Changelog

Tutte le modifiche significative al progetto saranno documentate in questo file.

Il formato si ispira a [Keep a Changelog](https://keepachangelog.com/it/1.1.0/)
e le versioni seguiranno, ove applicabile, il [Versionamento Semantico](https://semver.org/lang/it/).

## [Non pubblicato]

### Aggiunto

- Distinzione tra attività scadute, aperte e senza scadenza certa, basata su data e ora UTC.
- Colonne K:P nella dashboard e nuovi campi in Dettaglio_Mancanti; soglia email sui soli scaduti.
- Modalità allegati configurabili NO, SI e SOLO ELENCATI, migrazione Config conservando B2:B12.
- Registro_Notifiche persistente per ID corso/studente/compito con protezione condivisa tra bozze e invii diretti, lock documento e prenotazione prima di Gmail.
- Verifica di coerenza tra ID di generazione, scadenze, contatori e dettaglio prima dei promemoria.
- 30 test automatici locali, inclusi aggiornamento, migrazione e simulazioni di errori Gmail; workflow GitHub Actions per CI.
- Pulizia report che conserva Config e Registro_Notifiche.

### Cambiato

- Il controllo allegati è disattivato per impostazione iniziale (NO); il docente può attivarlo per tutti o soltanto per alcuni ASSIGNMENT.
- Le email riguardano attività scadute al momento del report, non ancora registrate come notificate.
- Un esito Gmail incerto richiede verifica manuale e non viene ritentato automaticamente.

### Migrazione

- Rigenerare ogni classe; i report vecchi non sono utilizzabili dalle funzioni email.
- Il registro inizia da questo aggiornamento: non ricostruisce bozze o invii delle versioni precedenti.
- La release definitiva e il collaudo Classroom reale restano da eseguire.

## [1.1.0] - Aggiornamento proposto

### Corretto

- Associazione delle statistiche, delle attività da regolarizzare e dei destinatari tramite ID univoco di studente e corso, anziché nome visualizzato.
- Verifica degli indirizzi email nel registro studenti attuale di Classroom prima della creazione delle bozze e dell'invio.
- Esclusione degli indirizzi assenti, non validi o condivisi da più ID.
- Blocco delle notifiche quando il report non contiene ID testuali validi o quando contatori, percentuali e dettaglio delle consegne non risultano coerenti.

### Aggiunto

- Colonna tecnica J nascosta per gli ID, inclusa nel filtro A:J per mantenerne la relazione durante l'ordinamento.
- Anteprima dell'indirizzo dei destinatari nella conferma dell'invio diretto.
- Test automatici locali sulle omonimie, sugli ID lunghi, sulla coerenza dei report e sulla gestione delle notifiche.

### Migrazione

- Rigenerare ogni report creato con la versione precedente prima di usare le funzioni email.
- La documentazione operativa e tecnica è stata allineata al nuovo flusso.

> Versione proposta; eseguire un collaudo nel proprio ambiente Classroom prima della pubblicazione della release.

## [1.0.0] - Versione iniziale

### Aggiunto

- Menu personalizzato "Classroom Statistiche" in Google Sheets.
- Foglio Config per la selezione delle classi attive e la configurazione dei filtri.
- Supporto multi-classe con una scheda dedicata per ogni corso.
- Recupero di studenti, argomenti, lavori pubblicati e consegne tramite Google Classroom API v1.
- Filtri per argomento, esclusioni, data di creazione o scadenza.
- Statistiche per studente: numero e percentuali di consegne, ritiri, lavori senza allegato e ritardi.
- Riepilogo di classe, grafico a barre e formattazione condizionale.
- Analisi per compito con puntualità, stato delle consegne e indicatori di anomalia.
- Report centralizzato Dettaglio_Mancanti, con scadenze e collegamenti a Classroom.
- Creazione di bozze Gmail e invio di promemoria personalizzati sotto una soglia configurabile, previa conferma per l'invio.
- Controllo della quota giornaliera di invio, paginazione delle chiamate API e nuovi tentativi in caso di errori temporanei.
- Gestione dei fogli delle classi tramite metadati associati all'ID del corso.
- Funzione di pulizia dei fogli, con conservazione del foglio Config.

### Documentazione

- Descrizione del progetto e istruzioni di installazione e utilizzo nel README.
- Manifest di Google Apps Script con servizio avanzato Classroom API v1.
- Changelog, licenza MIT e regole Git per escludere configurazioni locali e dati riservati.

> La versione 1.0.0 identifica la release iniziale proposta. Aggiungere
> la data di pubblicazione effettiva quando viene creata la release su GitHub.
