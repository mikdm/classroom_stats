<a name="top"></a>

# 📊 Google Classroom Statistics – Multi-Class Dashboard

![Google Apps Script](https://img.shields.io/badge/Google%20Apps%20Script-4285F4?logo=google&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Google Classroom](https://img.shields.io/badge/Google%20Classroom-0F9D58?logo=googleclassroom&logoColor=white)
![Google Sheets](https://img.shields.io/badge/Google%20Sheets-34A853?logo=googlesheets&logoColor=white)
![License](https://img.shields.io/badge/License-Non--Commercial-orange)
![Commercial Licensing](https://img.shields.io/badge/Commercial_Licensing-Available-blue)
[![Tests](https://github.com/mikdm/classroom_stats/actions/workflows/tests.yml/badge.svg)](https://github.com/mikdm/classroom_stats/actions/workflows/tests.yml)

<p align="center">
  <a href="#descrizione">Descrizione</a> •
  <a href="#funzionalita">Funzionalità</a> •
  <a href="#screenshot">Screenshot</a> •
  <a href="#tecnologie">Tecnologie</a> •
  <a href="#installazione">Installazione</a> •
  <a href="#utilizzo">Utilizzo</a> •
  <a href="#codice">Codice</a> •
  <a href="#documentazione">Documentazione</a> •
  <a href="#sviluppo">Roadmap</a> •
  <a href="#privacy">Privacy</a> •
  <a href="#licenza">Licenza</a>
</p>

---

<a name="descrizione"></a>

## 📖 Descrizione

**Google Classroom Statistics** è uno strumento sviluppato in JavaScript tramite Google Apps Script, progettato per automatizzare il monitoraggio, l'analisi e la gestione delle consegne degli studenti su Google Classroom.

Attraverso l'integrazione con Google Sheets e Google Classroom API, il sistema consente ai docenti di trasformare i dati delle proprie classi in report dettagliati, statistiche individuali e grafici riepilogativi, facilitando l'individuazione di studenti in difficoltà, consegne mancanti, ritardi e anomalie nell'andamento delle attività didattiche.

Il progetto supporta la gestione di più classi all'interno di un unico foglio di lavoro e integra un sistema di comunicazione tramite Gmail per la generazione e l'invio di promemoria personalizzati agli studenti.

<a name="funzionalita"></a>

## 🚀 Funzionalità principali

- **Gestione multi-classe:** creazione e aggiornamento di una scheda dedicata per ogni corso, preservando i report delle altre classi.
- **Importazione dei dati:** acquisizione di corsi attivi, studenti, argomenti, lavori pubblicati e relativi stati di consegna.
- **Filtri avanzati:** selezione per argomento, esclusione di argomenti specifici e intervalli temporali basati sulla creazione o sulla scadenza dei compiti.
- **Statistiche individuali:** calcolo del numero di lavori consegnati, non consegnati, ritirati, privi di allegato e consegnati in ritardo, con indicatori percentuali di consegna.
- **Dashboard grafiche:** grafici a barre, indicatori cromatici, medie di classe e formattazione condizionale.
- **Controllo scadenze:** distingue attività da regolarizzare scadute, ancora aperte o senza scadenza certa; la soglia email si basa esclusivamente sui lavori scaduti.
- **Verifica allegati configurabile:** NO, SI per tutti gli ASSIGNMENT, oppure SOLO ELENCATI per i compiti scelti.
- **Prevenzione notifiche duplicate:** registro persistente per corso, studente e compito, condiviso tra bozze e invii diretti.
- **Analisi per compito:** monitoraggio della puntualità, individuazione delle anomalie rispetto alla media della classe e rappresentazione grafica dello stato delle consegne.
- **Report delle consegne mancanti:** elenco centralizzato delle attività da regolarizzare, con scadenze e collegamenti diretti a Classroom.
- **Notifiche personalizzate:** creazione di bozze Gmail o invio diretto, previa conferma, agli studenti con una percentuale di consegna inferiore a una soglia configurabile. L'associazione tra report, consegne e destinatari avviene tramite ID univoco dello studente; l'email viene verificata in Classroom prima dell'operazione.
- **Interfaccia integrata:** menu personalizzato all'interno di Google Sheets, utilizzabile senza modificare il codice; ricostruzione delle convalide durante il ripristino di Config.
- **Ottimizzazione delle richieste API:** recupero complessivo o mirato delle consegne in base ai filtri, esclusione dei campi allegato non necessari, lettura di Config in blocco e nessuna verifica destinatari superflua.
- **Diagnostica delle prestazioni:** nel riepilogo di aggiornamento sono mostrati strategia, richieste Classroom, retry, pagine, record ricevuti e durata.
- **Gestione degli errori:** paginazione delle richieste API, nuovi tentativi in caso di errori temporanei e controllo della quota email.

<a name="screenshot"></a>

## 📸 Anteprima del progetto

### Dashboard delle statistiche

Panoramica dei risultati della classe, con statistiche individuali e rappresentazione grafica delle consegne.

![Dashboard delle statistiche](screenshots/dashboard.png)

### Menu delle funzionalità

Accesso alle operazioni di configurazione, aggiornamento, invio dei promemoria e pulizia dei report.

![Menu Classroom Statistiche](screenshots/menu.png)

### Analisi per compito

Confronto tra consegne puntuali, in ritardo e ancora da regolarizzare.

![Analisi compiti](screenshots/analisi-compiti.png)

### Promemoria personalizzati

Esempio di comunicazione generata per uno studente sotto la soglia configurata.

![Email personalizzata](screenshots/email.png)

<p align="right"><a href="#top">⬆ Torna all'inizio</a></p>

## 📈 Obiettivi del progetto

Il progetto nasce con l'obiettivo di semplificare e digitalizzare le attività di monitoraggio didattico, riducendo il tempo necessario per verificare manualmente le consegne degli studenti.

In particolare, permette di:

- Ridurre il carico di lavoro amministrativo dei docenti.
- Identificare tempestivamente situazioni di difficoltà.
- Monitorare la partecipazione e la puntualità degli studenti.
- Individuare attività con percentuali di consegna particolarmente basse.
- Migliorare la comunicazione tra docenti e studenti.
- Centralizzare la gestione delle informazioni di più classi.

<a name="tecnologie"></a>

## 🛠️ Tecnologie utilizzate

| Tecnologia | Funzione |
|---|---|
| JavaScript | Logica applicativa ed elaborazione dei dati |
| Google Apps Script | Ambiente di esecuzione e automazione |
| Google Classroom API v1 | Acquisizione dei dati delle classi |
| Google Sheets | Organizzazione e visualizzazione dei report |
| Gmail | Generazione e invio dei promemoria |
| HTML | Formattazione delle email personalizzate |

<a name="installazione"></a>

## ⚙️ Installazione

### Prerequisiti

- Account Google autorizzato ad accedere ai dati delle classi da monitorare.
- Accesso a Google Sheets e Google Apps Script.
- Accesso ai servizi Classroom API e Gmail per le relative funzionalità.

### Procedura

1. Creare un nuovo foglio di lavoro Google Sheets dedicato al progetto.
2. Accedere a **Estensioni → Apps Script**.
3. Copiare il codice presente nel file [code.gs](./code.gs) nell'editor.
4. Aggiungere il servizio avanzato **Google Classroom API (v1)**. Il repository include anche il manifest [appsscript.json](./appsscript.json) con la configurazione del servizio.
5. Salvare il progetto e ricaricare il foglio di lavoro.
6. Accedere al menu **Classroom Statistiche**.
7. Inizializzare il foglio `Config` e autorizzare i permessi richiesti.

<p align="right"><a href="#top">⬆ Torna all'inizio</a></p>

<a name="utilizzo"></a>

## 🔧 Utilizzo

Attraverso il menu personalizzato **Classroom Statistiche** è possibile:

1. Inizializzare o ripristinare il foglio di configurazione.
2. Aggiornare l'elenco delle classi attive e scegliere la classe da analizzare.
3. Caricare gli argomenti della classe selezionata e impostare i filtri.
4. Generare o aggiornare le statistiche della classe.
5. Creare bozze Gmail personalizzate per gli studenti sotto soglia.
6. Inviare promemoria direttamente, dopo aver verificato i destinatari e confermato l'operazione.
7. Eliminare i report generati, mantenendo Config e Registro_Notifiche.

### Fogli generati

| Foglio | Contenuto |
|---|---|
| `Config` | Selezione della classe, filtri temporali e per argomento, soglia e impostazioni delle email |
| Scheda della classe | Statistiche individuali, riepilogo di classe, grafici e analisi per compito |
| `Dettaglio_Mancanti` | Elenco delle consegne da regolarizzare, separabili per stato della scadenza, con ID compito e report |
| `Registro_Notifiche` | Registro tecnico persistente per impedire duplicati anche dopo la rigenerazione dei report |

> [!IMPORTANT]
> Prima dell'invio dei promemoria, aggiornare i dati e controllare le bozze e i destinatari. Dalla versione 1.1.0 le email sono associate tramite ID univoco, salvato come testo nella colonna tecnica J nascosta, e verificate nell'elenco attuale degli studenti. Rigenerare i report creati con la versione precedente prima di utilizzare le funzioni email. Il codice blocca report non coerenti e salta destinatari privi di un indirizzo univoco verificabile. Le colonne K:P separano attività aperte, scadute e senza scadenza certa. I promemoria considerano solo le attività scadute al momento del report; gli allegati sono controllati solo se richiesti tramite B13/B14. Il registro blocca ulteriori notifiche per gli stessi ID di corso, studente e compito, comprese bozze ed esiti incerti; non va eliminato. Prima delle notifiche, rigenerare il report e controllare le bozze. La pulizia mantiene Config e Registro_Notifiche, ma elimina gli altri fogli confermati: utilizzare un documento dedicato.

<a name="codice"></a>

## 💻 Codice sorgente

| File | Descrizione |
|---|---|
| [code.gs](./code.gs) | Script principale con menu, configurazione, statistiche, report e notifiche |
| [appsscript.json](./appsscript.json) | Manifest Google Apps Script |
| [.gitignore](./.gitignore) | Regole per escludere configurazioni locali, credenziali e cartelle riservate |
| [Test automatici](./tests/email-id.test.cjs) | 40 verifiche locali di scadenze, allegati, ID, anti-duplicati, migrazione, strategia API, paginazione e sicurezza delle notifiche con servizi Google simulati |
| [Test dei menu Config](./tests/config-dropdown.test.cjs) | 5 verifiche di ripristino, selezioni, tipi di testo e liste lunghe; suite complessiva: 45 test simulati |
| [Workflow CI](./.github/workflows/tests.yml) | Configurazione per eseguire i test in GitHub Actions dopo push, pull request o avvio manuale |

<a name="documentazione"></a>

## 📚 Documentazione

La documentazione tecnica e operativa del progetto è organizzata nella cartella [docs/](./docs/).

| Documento | Descrizione |
|---|---|
| [Installation Guide](./docs/INSTALLATION.md) | Installazione, servizi avanzati e autorizzazioni |
| [User Guide](./docs/USER_GUIDE.md) | Manuale utente per i docenti |
| [Configuration](./docs/CONFIGURATION.md) | Parametri e impostazioni del foglio Config |
| [Architecture](./docs/ARCHITECTURE.md) | Architettura e flusso dei dati |
| [API Reference](./docs/API_REFERENCE.md) | Riferimento tecnico delle funzioni e dei servizi utilizzati |
| [Troubleshooting](./docs/TROUBLESHOOTING.md) | Risoluzione dei problemi più comuni |
| [Privacy](./docs/PRIVACY.md) | Gestione e protezione dei dati |
| [FAQ](./docs/FAQ.md) | Domande frequenti |
| [Performance](./docs/PERFORMANCE.md) | Ottimizzazione API, misurazioni e benchmark simulato |

<a name="sviluppo"></a>

## 🗺️ Roadmap e aggiornamenti

- [Roadmap del progetto](./ROADMAP.md) — funzionalità pianificate e sviluppi futuri.
- [Changelog](./CHANGELOG.md) — storico delle modifiche e delle versioni.

Le funzionalità indicate nella roadmap rappresentano obiettivi di sviluppo e non sono necessariamente già implementate.

<a name="privacy"></a>

## 🔒 Privacy

Lo strumento elabora dati personali degli studenti attraverso i servizi Google autorizzati dall'utente.

Si raccomanda di:

- Utilizzare il progetto esclusivamente con account autorizzati.
- Limitare l'accesso al foglio di lavoro ai soggetti autorizzati.
- Non pubblicare report, nomi, indirizzi email o identificativi degli studenti.
- Utilizzare dati fittizi o anonimizzati negli screenshot pubblicati.
- Non caricare credenziali, esportazioni o altri dati riservati nel repository.

Il progetto non sostituisce le procedure e le autorizzazioni previste dall'istituto per il trattamento dei dati.

## 🎓 Destinatari

Il progetto è rivolto principalmente a docenti, istituti scolastici e professionisti della didattica digitale che utilizzano Google Classroom e desiderano adottare un sistema di monitoraggio più efficiente, centralizzato e orientato all'analisi dei dati.

<a name="licenza"></a>

## ⚖️ Licenza e utilizzo commerciale

Copyright © 2026 Michele. Tutti i diritti riservati.

Il progetto è distribuito con una licenza personalizzata per uso personale e didattico non commerciale.

La redistribuzione, la vendita, l'utilizzo commerciale e l'integrazione in prodotti o servizi commerciali richiedono la preventiva autorizzazione scritta dell'autore, nei termini indicati nella licenza.

Sono disponibili licenze commerciali individuali, anche a pagamento, con condizioni concordate caso per caso. Per richiedere autorizzazioni o preventivi, contattare il titolare del copyright attraverso i riferimenti del repository.

### 📄 Documenti di licenza

- 🇮🇹 [Licenza italiana](./LICENSE)
- 🇬🇧 [English License](./LICENSE-EN.txt)

<p align="right"><a href="#top">⬆ Torna all'inizio</a></p>
