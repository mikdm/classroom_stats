# Statistiche classroom
# Classroom Statistiche per Fogli Google

Script Google Apps Script (V8) integrato in Fogli Google per estrarre, filtrare e visualizzare le statistiche di consegna di una classe Google Classroom, con riepilogo KPI, grafici automatici, tracciamento dei ritardi e promemoria email via Gmail per gli studenti sotto soglia.

![Google Apps Script](https://img.shields.io/badge/Google%20Apps%20Script-V8-4285F4?logo=google&logoColor=white)
![Google Classroom API](https://img.shields.io/badge/Classroom%20API-v1-0F9D58?logo=googleclassroom&logoColor=white)
![Google Sheets](https://img.shields.io/badge/Google%20Sheets-Dashboard-34A853?logo=googlesheets&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue)

> Anteprima: aggiungi qui uno screenshot del foglio `Statistiche` (es. `docs/anteprima.png`) e decommenta la riga seguente:
> `![Anteprima del foglio Statistiche](docs/anteprima.png)`

---

## Indice

- [Funzionalità principali](#funzionalità-principali)
- [Requisiti](#requisiti)
- [Installazione e configurazione](#installazione-e-configurazione)
- [Struttura dei fogli generati](#struttura-dei-fogli-generati)
- [Parametri del foglio `Config`](#parametri-del-foglio-config)
- [Flusso d'uso](#flusso-duso)
- [Struttura del repository](#struttura-del-repository)
- [Note tecniche e casi limite](#note-tecniche-e-casi-limite)
- [Personalizzazione](#personalizzazione)
- [Licenza](#licenza)

---

## Funzionalità principali

### Robustezza e prestazioni API
- Paginazione completa (`nextPageToken`) su tutte le chiamate API (`Courses`, `Students`, `Topics`, `CourseWork`, `StudentSubmissions`).
- Chiamata massiva singola `StudentSubmissions.list(courseId, '-')` al posto di una richiesta per singolo compito, riducendo drasticamente il rischio di superare il limite di esecuzione di Apps Script.
- Partial response (`fields`) su ogni richiesta per scaricare solo i campi strettamente necessari.
- Retry con exponential backoff (`Utilities.sleep`) su errori transitori (`429`, `500`, `502`, `503`, `504`, timeout o rate limit).
- Solo lavori pubblicati (`courseWorkStates: ['PUBLISHED']`), escludendo bozze e compiti programmati.
- Ordinamento da registro per cognome (`familyName`) e nome (`givenName`).

### Dashboard, filtri e grafici
- Menu personalizzato in Fogli Google (`Classroom Statistiche`) tramite `onOpen()`, utilizzabile senza riaprire l'editor di script.
- Selezione classe e argomenti da menu a tendina sul foglio `Config` (nessun ID hardcoded nel codice).
- Filtro per periodo su scadenza (`dueDate`) o data di creazione (`creationTime`), con scelta di inclusione/esclusione dei lavori senza scadenza.
- Filtro per argomento (`Topic`) sia in inclusione (singolo argomento o `[Senza argomento]`) sia in esclusione multipla (nomi separati da virgola).
- Formule live su percentuali (`Perc.da Consegnare`, `Perc. Consegnato`) e su tutta la barra di riepilogo classe: eventuali correzioni manuali ricalcolano medie e percentuali in automatico.
- Colonna `Consegnati in Ritardo` basata sul flag `late` di Classroom, conteggiata senza alterare il totale `C + D + E + F = B`.
- Formattazione condizionale a gradiente assoluto `0 → 60 → 100` su `Perc. Consegnato` e alert giallo sui ritardi `> 0`.
- Due grafici automatici: istogramma della distribuzione `% Consegnato` e grafico a barre orizzontali in pila per studente.

### Gestione promemoria email (Gmail)
- Genera bozze Gmail o invia email dirette agli studenti con `Perc. Consegnato` strettamente inferiore alla soglia impostata.
- Include nell'email (in formato HTML e testo semplice) l'elenco puntuale dei lavori da regolarizzare con link diretto a Google Classroom.
- Verifica preventiva della quota giornaliera residua (`MailApp.getRemainingDailyQuota()`) e finestra di conferma obbligatoria prima di ogni invio diretto.

---

## Requisiti

- Un account Google (personale o Google Workspace for Education) con ruolo di docente o co-docente sui corsi da analizzare.
- Google Classroom API (v1) abilitata tra i servizi avanzati di Apps Script.
- Nessuna attivazione aggiuntiva richiesta per Gmail: lo script utilizza i servizi nativi `GmailApp` e `MailApp`.

---

## Installazione e configurazione

1. Crea un nuovo Foglio Google (o aprine uno dedicato).
2. Vai su Estensioni > Apps Script.
3. Elimina il codice predefinito e incolla l'intero contenuto di [`Codice.gs`](Codice.gs).
4. Salva il progetto (`Ctrl + S` / `Cmd + S`).
5. Nel menu laterale sinistro clicca su Servizi > +, seleziona Google Classroom API (versione `v1`) e clicca Aggiungi.
6. Torna al Foglio Google e ricarica la pagina (`F5`): nella barra superiore comparirà il menu Classroom Statistiche.
7. Al primo avvio di una funzione del menu, autorizza i permessi richiesti (Fogli Google, Google Classroom, Gmail).
   - Se compare l'avviso *"App non verificata"*, clicca Avanzate > Vai a [nome progetto] (non sicuro) > Consenti.

---

## Struttura dei fogli generati

Lo script crea e aggiorna automaticamente tre fogli:

| Foglio | Scopo |
| :--- | :--- |
| `Config` | Pannello di controllo per selezionare la classe, impostare filtri (argomento/periodo), soglia email e testo del promemoria. |
| `Statistiche` | Tabella riepilogativa per studente, banner informativo, KPI di classe (righe 2–3), filtri sulla riga 4 e due grafici affiancati dalla colonna `K`. |
| `Dettaglio_Mancanti` | Elenco analitico di tutti i lavori `Non consegnato`, `Ritirato` e `Consegnato senza allegato` con link diretto a Classroom; alimenta i promemoria email. |

### Colonne del foglio `Statistiche`

| Col. | Intestazione | Descrizione |
| :---: | :--- | :--- |
| `A` | `Studente` | Nominativo in maiuscolo (`COGNOME NOME`), ordinato per cognome e poi nome. |
| `B` | `Totale Lavori` | Numero di lavori pubblicati nel filtro corrente assegnati allo studente. |
| `C` | `Totale Consegnato` | Lavori `TURNED_IN`, `RETURNED` o `STUDENT_EDITED_AFTER_TURN_IN` con allegato/risposta valida. |
| `D` | `No Allegato` | Compiti di tipo `ASSIGNMENT` consegnati senza alcun file/allegato collegato. |
| `E` | `Totale da Consegnare` | Lavori in stato `CREATED` o `NEW`. |
| `F` | `Totale Ritirati` | Lavori in stato `RECLAIMED_BY_STUDENT`. |
| `G` | `Perc.da Consegnare` | Formula live: `=IF(B>0, ROUND((E/B)*100, 2), 0)`. |
| `H` | `Perc. Consegnato` | Formula live: `=IF(B>0, ROUND((C/B)*100, 2), 0)` con scala colore `0`–`60`–`100`. |
| `I` | `Consegnati in Ritardo` | Sottoinsieme di `C` con flag `late === true` (evidenziato se `> 0`). |

---

## Parametri del foglio `Config`

| Cella | Parametro | Default | Descrizione |
| :---: | :--- | :--- | :--- |
| `B2` | Classe selezionata | *(vuoto)* | Popolata dal comando 2 (`Nome (Sezione) \| ID`); accetta anche l'ID numerico incollato manualmente. |
| `B3` | Filtro Argomento (Includi) | `TUTTI` | Popolato dal comando 3. Supporta `TUTTI`, `[Senza argomento]` o il nome di un singolo argomento. |
| `B4` | Argomenti da Escludere | *(vuoto)* | Elenco di nomi esatti di argomenti separati da virgola (es. `Facoltativi, Recupero`). |
| `B5` | Campo Data per Filtro Periodo | `Scadenza (dueDate)` | Applica il filtro date a `Scadenza (dueDate)` oppure `Data creazione (creationTime)`. |
| `B6` | Data Inizio (dal) | *(vuoto)* | Formato `gg/mm/aaaa`. Vuoto = nessun limite inferiore. |
| `B7` | Data Fine (al) | *(vuoto)* | Formato `gg/mm/aaaa`. Vuoto = nessun limite superiore. |
| `B8` | Includi lavori senza scadenza | `SI` | Rilevante solo filtrando per `Scadenza (dueDate)` con almeno una data impostata (`SI` / `NO`). |
| `B9` | Soglia Email (%) | `50` | Soglia stretta (`Perc. Consegnato < soglia`) per bozze e invii email. |
| `B10` | Includi in email: Ritirati / No Allegato | `SI` | Se `SI`, l'email elenca anche i lavori ritirati o consegnati senza allegato. |
| `B11` | Oggetto Email | `Promemoria consegne mancanti - {{CORSO}}` | Supporta il segnaposto `{{CORSO}}`. |
| `B12` | Firma Docente (Email) | *(vuoto)* | Testo facoltativo aggiunto in calce all'email. |

---

## Flusso d'uso

Dal menu Classroom Statistiche in Fogli Google:

1. `1. Inizializza / Ripristina foglio Config` — crea o resetta la configurazione con validazioni e formattazione.
2. `2. Aggiorna elenco classi attive` — popola la tendina in `Config!B2`. Seleziona la classe desiderata.
3. `3. Carica argomenti (Topics) della classe` *(opzionale)* — popola la tendina in `Config!B3` con gli argomenti della classe selezionata.
4. `4. Aggiorna statistiche classe` — rigenera i fogli `Statistiche` e `Dettaglio_Mancanti` con KPI, filtri e grafici.
5. `5. Crea bozze Gmail (sotto soglia)` — prepara le bozze nella tua casella Gmail per una verifica prima dell'invio.
6. `6. Invia email dirette (sotto soglia)` — controlla la quota residua, mostra un'anteprima con conferma e invia direttamente le email.

---

## Struttura del repository

```text
.
├── Codice.gs          # Sorgente completo Google Apps Script (V8)
├── README.md          # Documentazione del progetto
├── LICENSE            # (Opzionale) File di licenza MIT
└── docs/
    └── anteprima.png  # (Opzionale) Screenshot del foglio Statistiche
```

---

## Note tecniche e casi limite

- Materiali di Classroom: l'endpoint `CourseWork.list` esclude nativamente gli elementi di tipo *Materiale*, quindi non alterano i conteggi.
- Compiti con Google Moduli (`No Allegato`): nei compiti di tipo `ASSIGNMENT` in cui lo studente compila un modulo e preme *"Contrassegna come completato"* senza allegare file, l'API può riportare zero allegati e conteggiare la voce in `No Allegato`. Poiché percentuali e medie sono formule live, puoi correggere manualmente la cella sul foglio `Statistiche`.
- Visibilità email degli studenti: alcuni domini Google Workspace for Education nascondono l'indirizzo email degli studenti alle chiamate API (`emailAddress`). In quel caso lo script salta i destinatari privi di email visibile e li segnala nel riepilogo finale.
- Reperimento email per `Dettaglio_Mancanti