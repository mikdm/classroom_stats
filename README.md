# 📊 Google Classroom Statistics – Multi-Class Dashboard

![Google Apps Script](https://img.shields.io/badge/Google%20Apps%20Script-4285F4?logo=google&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Google Classroom](https://img.shields.io/badge/Google%20Classroom-0F9D58?logo=googleclassroom&logoColor=white)
![Google Sheets](https://img.shields.io/badge/Google%20Sheets-34A853?logo=googlesheets&logoColor=white)

<h2 align="center"></h2>
<p align="center">
  <a href="#-descrizione">Descrizione</a> •
  <a href="#-funzionalità-principali">Funzionalità</a> •
  <a href="#-anteprima-del-progetto">Screenshot</a> •
  <a href="#-tecnologie-utilizzate">Tecnologie</a> •
  <a href="#-installazione">Installazione</a> •
  <a href="#-utilizzo">Utilizzo</a> •
  <a href="#-codice-sorgente">Codice</a> •
  <a href="#-privacy">Privacy</a>
</p>

---

## 📖 Descrizione

Google Classroom Statistics è uno strumento sviluppato in JavaScript 
tramite Google Apps Script, progettato per automatizzare il monitoraggio,
l'analisi e la gestione delle consegne degli studenti su Google Classroom.

Attraverso l'integrazione con Google Sheets e Google Classroom API,
il sistema consente ai docenti di trasformare i dati delle proprie classi
in report dettagliati, statistiche individuali e grafici riepilogativi,
facilitando l'individuazione di studenti in difficoltà, consegne mancanti,
ritardi e anomalie nell'andamento delle attività didattiche.

Il progetto supporta la gestione di più classi all'interno di un unico
foglio di lavoro e integra un sistema di comunicazione tramite Gmail,
per la generazione e l'invio di promemoria personalizzati agli studenti.

## 🚀 Funzionalità principali

- **Gestione multi-classe:** creazione e aggiornamento di una scheda
  dedicata per ogni corso, preservando i dati delle altre classi.
  ![Menu](screenshots/menu.png)
- **Importazione dei dati:** acquisizione di corsi attivi, studenti,
  argomenti, compiti pubblicati e relativi stati di consegna.
- **Filtri avanzati:** selezione per argomento, esclusione di argomenti
  specifici e intervalli temporali basati sulla creazione o sulla
  scadenza dei compiti.
- **Statistiche individuali:** calcolo del numero e della percentuale
  di lavori consegnati, non consegnati, ritirati, privi di allegato
  e consegnati in ritardo.
- **Dashboard grafiche:** grafici a barre, indicatori cromatici,
  medie di classe e formattazione condizionale.
  ![Dashboard](screenshots/dashboard.png)
- **Analisi per compito:** monitoraggio della puntualità, individuazione
  delle anomalie rispetto alla media della classe e rappresentazione
  grafica dello stato delle consegne.
  ![Compiti](screenshots/analisi-compiti.png)
- **Report delle consegne mancanti:** elenco centralizzato delle attività
  da regolarizzare, con scadenze e collegamenti diretti a Classroom.
- **Notifiche personalizzate:** creazione di bozze Gmail o invio diretto,
  previa conferma, agli studenti con una percentuale di consegna
  inferiore a una soglia configurabile.
  ![Email](screenshots/email.png)
- **Interfaccia integrata:** menu personalizzato all'interno di Google
  Sheets, utilizzabile senza modificare il codice.
- **Gestione degli errori:** paginazione delle richieste API, tentativi
  automatici in caso di errori temporanei e controllo della quota email.

  <p align="right">
  <a href="#top">⬆ Torna all'inizio</a>
  </p>

## 📈 Obiettivi del progetto

Il progetto nasce con l'obiettivo di semplificare e digitalizzare
le attività di monitoraggio didattico, riducendo il tempo necessario
per verificare manualmente le consegne degli studenti.

In particolare, permette di:

- Ridurre il carico di lavoro amministrativo dei docenti.
- Identificare tempestivamente situazioni di difficoltà.
- Monitorare la partecipazione e la puntualità degli studenti.
- Individuare attività con percentuali di consegna particolarmente basse.
- Migliorare la comunicazione tra docenti e studenti.
- Centralizzare la gestione delle informazioni di più classi.

## 🛠️ Tecnologie utilizzate

| Tecnologia | Funzione |
|---|---|
| JavaScript | Logica applicativa ed elaborazione dei dati |
| Google Apps Script | Ambiente di esecuzione e automazione |
| Google Classroom API v1 | Acquisizione dei dati delle classi |
| Google Sheets | Organizzazione e visualizzazione dei report |
| Gmail | Generazione e invio dei promemoria |
| HTML | Formattazione delle email personalizzate |

## ⚙️ Installazione

1. Creare un nuovo foglio di lavoro Google Sheets.
2. Accedere a **Estensioni → Apps Script**.
3. Copiare il codice presente nel repository nell'editor.
4. Aggiungere il servizio avanzato **Google Classroom API (v1)**.
5. Salvare il progetto e ricaricare il foglio di lavoro.
6. Accedere al menu **Classroom Statistiche**.
7. Inizializzare il foglio `Config` e autorizzare i permessi richiesti.
<p align="right">
  <a href="#top">⬆ Torna all'inizio</a>
  </p>

## 🔧 Utilizzo

Attraverso il menu personalizzato è possibile:

1. Inizializzare il foglio di configurazione.
2. Aggiornare l'elenco delle classi attive.
3. Caricare gli argomenti della classe selezionata.
4. Generare o aggiornare le statistiche.
5. Creare bozze Gmail personalizzate.
6. Inviare promemoria agli studenti sotto soglia.
7. Eliminare i report generati, mantenendo la configurazione.

## 🔒 Privacy

Lo strumento elabora dati personali degli studenti attraverso
i servizi Google autorizzati dall'utente.

Si raccomanda di utilizzare il progetto esclusivamente con account
autorizzati e di non condividere pubblicamente i report contenenti
informazioni personali o indirizzi email.

## 🎓 Destinatari

Il progetto è rivolto principalmente a docenti, istituti scolastici
e professionisti della didattica digitale che utilizzano Google
Classroom e desiderano adottare un sistema di monitoraggio più
efficiente, centralizzato e orientato all'analisi dei dati.
<p align="right">
  <a href="#top">⬆ Torna all'inizio</a>
  </p>
