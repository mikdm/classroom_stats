# 🔌 Riferimento tecnico delle API e delle funzioni

[← Torna al README](../README.md) · [Architettura](ARCHITECTURE.md) · [Risoluzione dei problemi](TROUBLESHOOTING.md)

Questa pagina descrive le interfacce usate dal sorgente aggiornato. Non si tratta di una API HTTP pubblica del progetto: le funzioni sono eseguite nel contesto di un foglio Google Sheets e utilizzano i servizi Google.

## 1. Google Classroom API v1

Il simbolo `Classroom` è fornito dal servizio avanzato abilitato nel progetto Apps Script. Le funzioni richiedono dati compatibili con le autorizzazioni dell'account esecutore.

| Metodo Apps Script | Parametri usati | Risultato utilizzato |
|---|---|---|
| `Classroom.Courses.list(params)` | courseStates: ACTIVE, pageSize: 100 | courses(id, name, section) |
| `Classroom.Courses.get(courseId, params)` | ID del corso | id, name, section |
| `Classroom.Courses.Students.list(courseId, params)` | ID corso, pageSize: 100 | students(userId, profile.name.fullName/givenName/familyName, profile.emailAddress) |
| `Classroom.Courses.Topics.list(courseId, params)` | ID corso, pageSize: 100 | topic(topicId, name) |
| `Classroom.Courses.CourseWork.list(courseId, params)` | courseWorkStates: PUBLISHED, pageSize: 100 | courseWork(id, title, workType, topicId, dueDate, dueTime, creationTime, alternateLink) |
| `Classroom.Courses.CourseWork.StudentSubmissions.list(courseId, workId, params)` | ID corso, workId specifico o '-', pageSize: 100 | studentSubmissions(courseWorkId, userId, state, late, alternateLink, assignmentSubmission.attachments solo se necessario) |

Per le funzioni di notifica con almeno una nuova attività registrabile, Students.list viene richiamata nuovamente sulla classe identificata dal metadato, con proiezione `students(userId,profile(emailAddress)),nextPageToken`. L'indirizzo salvato in Dettaglio_Mancanti non è più la fonte del destinatario.

Per le liste, lo script include nextPageToken nella selezione fields. Il parametro `'-'` di StudentSubmissions.list permette di richiedere i record di tutti i lavori del corso. La modalità MIRATA usa invece l'ID del singolo lavoro selezionato. Entrambe filtrano i record in memoria per sicurezza. Vedere [Performance](PERFORMANCE.md).

Le chiamate Classroom del codice sono di lettura: non cambiano lo stato dei compiti degli studenti né assegnano voti.

### Stati delle consegne

| Stato | Classificazione nello script |
|---|---|
| NEW, CREATED | Non consegnato |
| RECLAIMED_BY_STUDENT | Ritirato |
| TURNED_IN, RETURNED, STUDENT_EDITED_AFTER_TURN_IN | Consegnato, tranne ASSIGNMENT con obbligo configurato e privo di allegati |
| Altro / non gestito | Concorre al numero totale di record, senza categoria specifica |

Per le consegne complete, il flag `late` distingue tra consegne puntuali e tardive. Il codice non deduce il ritardo confrontando l'ora effettiva di consegna con la scadenza.

## 2. Servizi Apps Script

| Servizio | Utilizzo |
|---|---|
| SpreadsheetApp | Foglio attivo, celle, menu, convalida, filtri, formule, formattazione, grafici, metadati |
| Charts | Opzioni di unione/visualizzazione del grafico |
| GmailApp | `createDraft(email, oggetto, textBody, {htmlBody})` e `sendEmail(...)` |
| MailApp | `getRemainingDailyQuota()` prima dell'invio diretto |
| LockService | DocumentLock durante aggiornamenti, pulizia e operazioni Gmail con registro |
| Utilities | Formattazione delle date e attesa tra tentativi |
| Logger | Messaggi di log, retry e alcuni errori |

Le autorizzazioni sono gestite da Apps Script. Il manifest del repository specifica Classroom API v1 ma non contiene un elenco esplicito degli scope OAuth: controllare gli scope effettivi dall'editor e le autorizzazioni istituzionali. Non inserire token o credenziali nel sorgente.

## 3. Funzioni richiamabili dal menu

| Funzione | Parametri | Risultato / effetto |
|---|---|---|
| `onOpen()` | Nessuno | Crea il menu personalizzato all'apertura. |
| `inizializzaConfig()` | Nessuno | Crea o ripristina il foglio Config con i valori iniziali. |
| `aggiornaElencoClassi()` | Nessuno | Popola il menu delle classi attive (B2), conservando la lista in Y. |
| `caricaArgomentiClasse()` | Nessuno | Popola il menu argomenti (B3), conservando la lista in Z. |
| `generaStatisticheClasse()` | Nessuno | Recupera dati, calcola contatori e scrive i report. |
| `creaBozzeEmailSottoSoglia()` | Nessuno | Chiama la procedura email in modalità BOZZA. |
| `inviaEmailSottoSoglia()` | Nessuno | Chiama la procedura email in modalità INVIO, soggetta a quota e conferma. |
| `cancellaTuttiIFogli()` | Nessuno | Dopo conferma rimuove i fogli selezionati, preservando Config e Registro_Notifiche. |

Queste funzioni non restituiscono un report strutturato al chiamante: scrivono nel foglio, mostrano avvisi o operano su Gmail. Eseguirle da un foglio dedicato.

## 4. Funzioni interne

Il suffisso `_` indica una convenzione di denominazione per le funzioni di supporto. Non sono un'interfaccia stabile di integrazione esterna.

### Configurazione e lettura

| Funzione | Parametri / risultato |
|---|---|
| `leggiConfig_()` | Restituisce valori normalizzati: sheet, courseId, nomeCorsoFallback, filtri, date, dataInizioKey, dataFineKey, sogliaEmail, oggettoEmail, firmaEmail e flags. |
| `getOrCreateConfigSheet_()` | Restituisce il foglio Config, creandolo se manca. |
| `impostaValidazioneLista_(range, valori, allowInvalid)` | Imposta un menu di convalida sulla cella o intervallo. |
| `impostaValidazioneDaColonna_(sheet, targetCell, colIndex, header, opzioni, allowInvalid)` | Rimuove la vecchia convalida, aggiorna e verifica la lista, imposta la selezione, installa la nuova regola diretta (fino a 100 voci) o da intervallo e nasconde la colonna; restituisce l'intervallo A1. |

### API e report

| Funzione | Parametri / risultato |
|---|---|
| `fetchAllPages_(apiFn, listKey, baseParams, descrizione, metriche)` | Accumula e restituisce un array da tutte le pagine API. |
| `chiamataConRetry_(fn, descrizione, maxTentativi = 4, metriche)` | Esegue fn, restituisce la risposta o genera un errore descrittivo. |
| `scegliStrategiaConsegne_(totaleCompiti, selezionati, studenti)` | Sceglie fra NESSUNA, MIRATA e COMPLESSIVA usando una stima prudente delle pagine. |
| `acquisisciConsegneOttimizzate_(courseId, totaleCompiti, compiti, studenti, regole, metriche)` | Esegue la strategia scelta, limitando campi e record; restituisce strategia, consegne e numero record ricevuti. |
| `scriviFoglioStatistiche_(ss, tz, courseId, nomeCorsoCompleto, cfg, listaStudenti, compitiFiltrati, reportId, oraRiferimento)` | Scrive il report e restituisce {sheet, creata}. |
| `scriviFoglioMancanti_(ss, tz, courseId, dettaglioMancantiClasse)` | Ricostruisce il report centralizzato, preservando per ID le righe degli altri corsi nel formato previsto. |

Il retry si applica ai messaggi che corrispondono, tra gli altri, a errori 429, 500, 502, 503, 504, rate limit, timeout o quota. L'attesa è calcolata come 2^tentativo × 1000 ms, più 0–499 ms casuali. Errori non riconosciuti come transitori interrompono immediatamente l'operazione.

### Email

| Funzione | Parametri / risultato |
|---|---|
| `processaEmailSottoSoglia_(modalita)` | BOZZA o INVIO; valida il report con ID, verifica l'elenco attuale della classe, genera il contenuto e prepara o invia le email. |
| `idClassroomTestuale_(valore)` | Restituisce una stringa ID senza spazi esterni o stringa vuota per dati non testuali. |
| `preparaStudentiSottoSogliaPerId_(righeStats, righeManc, courseId, cfg, tz, reportId, oraRiferimento)` | Valida ID, snapshot, scadenze, contatori e percentuali; restituisce studenti sotto soglia con attività scadute eleggibili. |
| `emailSingolaValida_(email)` | Controllo conservativo per un solo indirizzo email, senza liste di destinatari. |
| `associaEmailPerId_(studentiSottoSoglia, studentiAttuali)` | Restituisce {destinatari, esclusi}; usa la lista attuale per ID e scarta indirizzi mancanti, invalidi o condivisi. |
| `costruisciCorpoEmail_(studente, nomeCorso, firma)` | Restituisce {textBody, htmlBody}. |
| `escapeHtml_(testo)` | Effettua escaping di caratteri HTML per il corpo delle email. |

Il record studente per l'email contiene userId, nome, email verificata, haDettagli, conteggiDettagli, totaleLavori, consegnato, noAllegato, daConsegnare, ritirati, percConsegnato e lavori. Ciascun lavoro contiene stato, titolo, argomento, scadenza e link.

### Fogli, date e utilità

| Funzione | Risultato |
|---|---|
| `getOrCreateFoglioClasse_(ss, courseId, nomeCorsoCompleto)` | Trova, adotta o crea la scheda; restituisce {sheet, creata}. |
| `trovaFoglioPerCourseId_(ss, courseId)` | Cerca il metadato del corso, restituendo il foglio o null. |
| `getMetaCourseId_(sheet)` | Restituisce l'ID del corso dal metadato o stringa vuota. |
| `isSheetRiservato_(sheet)` | Identifica Config e Dettaglio_Mancanti. |
| `pulisciNomeFoglio_(nome, courseId)` | Normalizza e limita i nomi dei fogli. |
| `generaNomeFoglioUnico_(ss, nomeBase, sheetIdEscludere)` | Evita collisioni tra nomi. |
| `rimuoviFoglio1SeVuoto_(ss)` | Prova a rimuovere un foglio iniziale predefinito vuoto (senza grafici/disegni). |
| `pulisciEtichettaOpzione_(testo)` | Normalizza spazi e caratteri di controllo. |
| `dateToKey_(dateObj, tz)` | Data come numero YYYYMMDD nel fuso specificato. |
| `getDeadlineTimestamp_(dueDate, dueTime)` | Timestamp UTC o null; oggetto TimeOfDay presente con componenti omessi equivale a zero, oggetto assente non determina una scadenza certa. |
| `parseConfigDateKey_(val, tz, nomeCampo)` | Chiave data o null; errore se il formato non è interpretabile. |
| `formatDueDate_(dueDate)` | DD/MM/YYYY oppure Nessuna. |
| `parseDueDateStrToKey_(val, tz)` | Chiave per ordinamento; 99999999 per data non valida/assente. |
| `costruisciDescrizioneFiltri_(cfg)` | Crea il testo dei filtri per il banner del report. |
| `formatKeyDate_(key)` | Converte YYYYMMDD in DD/MM/YYYY. |
| `notifica_(titolo, messaggio)` | Mostra un alert o scrive nel log in caso di indisponibilità dell'interfaccia. |

## 5. Riferimenti ufficiali

- [Classroom advanced service](https://developers.google.com/apps-script/advanced/classroom)
- [Classroom API REST reference](https://developers.google.com/workspace/classroom/reference/rest)
- [StudentSubmissions resource](https://developers.google.com/workspace/classroom/reference/rest/v1/courses.courseWork.studentSubmissions)
- [StudentSubmissions.list](https://developers.google.com/workspace/classroom/reference/rest/v1/courses.courseWork.studentSubmissions/list)
- [Apps Script authorization scopes](https://developers.google.com/apps-script/concepts/scopes)
- [Apps Script service quotas](https://developers.google.com/apps-script/guides/services/quotas)

## Funzioni introdotte nell'aggiornamento affidabilità

| Funzione | Responsabilità |
|---|---|
| `righeConfigAllegati_()` | Definizioni e valori default B13/B14. |
| `assicuraConfigAvanzata_(sheet)` | Migrazione impostazioni allegati, senza cancellare B2:B12. |
| `leggiRegoleAllegati_(modalita, elenco)` | Normalizzazione e validazione delle modalità. |
| `richiedeAllegato_(compito, regole)` | Controllo obbligo del singolo ASSIGNMENT. |
| `compitiAllegatiNonTrovati_(compiti, regole)` | Verifica i titoli o ID espliciti prima della generazione. |
| `classificaScadenza_(timestamp, oraRiferimento)` | Scaduto, Non scaduto o Senza scadenza certa. |
| `classificaConsegna_(compito, sub, regoleAllegati)` | Stato di consegna secondo regole configurate. |
| `registraConsegna_(st, cw, stato, inRitardo)` | Aggiorna i contatori individuali e per compito, inclusi quelli di scadenza. |
| `chiaveNotifica_(courseId, userId, workId)` | Chiave JSON deterministica basata sui tre ID testuali. |
| `leggiRegistroNotifiche_(ss)` | Valida il registro e restituisce un Set di chiavi bloccanti. |
| `getOrCreateRegistroNotifiche_(ss)` | Restituisce o crea il nuovo registro. |
| `filtraNotificheGiaRegistrate_(destinatari, courseId, archivio)` | Restituisce destinatari con soli lavori nuovi e il numero di attività escluse. |
| `prenotaNotifica_(sheet, courseId, studente, modalita)` | Scrive IN_CORSO per tutte le nuove attività prima di Gmail. |
| `aggiornaStatoNotifica_(sheet, prenotazione, stato)` | Aggiorna le righe prenotate con lo stato dell'operazione. |

Queste funzioni di registro devono essere chiamate durante una procedura che mantiene il document lock dal controllo finale fino alla scrittura e all'esecuzione di Gmail. Non richiedono un retry automatico delle chiamate Gmail.

- [CourseWork, scadenze UTC](https://developers.google.com/workspace/classroom/reference/rest/v1/courses.courseWork)
- [LockService](https://developers.google.com/apps-script/reference/lock/)
