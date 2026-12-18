# Changelog

Tutte le modifiche significative al progetto saranno documentate in questo file.

Il formato si ispira a [Keep a Changelog](https://keepachangelog.com/it/1.1.0/)
e le versioni seguiranno, ove applicabile, il [Versionamento Semantico](https://semver.org/lang/it/).

## [Non pubblicato]

Nessuna modifica successiva alla versione iniziale documentata.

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
