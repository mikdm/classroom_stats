# 🛠️ Risoluzione dei problemi

[← Torna al README](../README.md) · [Installazione](INSTALLATION.md) · [FAQ](FAQ.md)

Prima di modificare il sorgente, controllare il foglio attivo, il corso selezionato, i filtri in Config e la data di aggiornamento del report. Conservare solo i dati che si è autorizzati a mantenere.

## Installazione e connessione

| Problema | Possibile causa | Soluzione |
|---|---|---|
| Il menu Classroom Statistiche non compare | Script non associato al foglio o modifiche non salvate | Salvare nell'editor Apps Script del foglio corretto e ricaricare il foglio. Verificare che onOpen sia presente. |
| ReferenceError: Classroom is not defined | Servizio avanzato non abilitato o identificatore errato | Aggiungere Google Classroom API v1 con simbolo Classroom e controllare il manifest. |
| 403 / accesso negato | Account non autorizzato, policy Workspace, API disabilitata o permessi insufficienti | Verificare account e accessi; se si usa un progetto Cloud standard controllare l'abilitazione dell'API. Consultare l'amministratore. |
| 401 / autorizzazione richiesta | Autorizzazione mancante o revocata | Rieseguire un comando autorizzato e completare il flusso Google. Non condividere token o credenziali. |
| Nessuna classe attiva | Account errato o assenza di corsi attivi visibili | Accedere con l'account docente corretto e aggiornare l'elenco. Il codice non richiede corsi archiviati. |
| Nessuno studente trovato | Corso vuoto o elenco non accessibile | Controllare il corso e i permessi in Classroom. |

Seguire [Installazione](INSTALLATION.md) se il progetto non è ancora operativo.

## Configurazione e report

| Problema | Possibile causa | Soluzione |
|---|---|---|
| Nessun lavoro trovato | Topic o date troppo restrittivi, nessun lavoro pubblicato | Impostare B3 su TUTTI, svuotare B4 e i limiti B6/B7 in un test autorizzato. Verificare B8. |
| Topic non corrispondente | La classe è stata cambiata senza ricaricare gli argomenti | Eseguire la voce 3 del menu. |
| Intervallo date non valido | Data iniziale successiva alla finale | Correggere B6 e B7 e usare date effettive del foglio. |
| Errore di formula o #ERROR! | Impostazioni locali non compatibili con separatori e formule usate | Controllare in File → Impostazioni il paese/localizzazione; il codice è concepito per formule con separatori tipici italiani. Rigenerare e ricontrollare i risultati. |
| Report con valori precedenti | L'ultimo aggiornamento è stato interrotto o non ha trovato lavori | Verificare il timestamp nel banner. Aggiornare con filtri validi prima di usare i dati. |
| Foglio classe apparentemente duplicato | Metadato assente, rinomina manuale o collisione di nomi | Controllare nome e ID corso; non copiare o alterare manualmente i metadati senza comprendere la logica. |
| Conteggi diversi da Classroom | Filtri, record API disponibili, classificazione allegati o stati differenti | Confrontare lo stesso periodo e insieme di compiti, verificare gli stati e leggere [Manuale utente](USER_GUIDE.md). |
| Compito appare mancante ma è ancora aperto | Non consegnato non equivale a scadenza superata | Controllare la colonna E totale e K:P. I promemoria riguardano solo scaduti. Rigenerare il report se è cambiata la scadenza. |
| Compito consegnato risulta senza allegato | ASSIGNMENT senza allegato rilevato | Controllare B13/B14: NO disabilita l'obbligo, SI lo applica a tutti gli ASSIGNMENT e SOLO ELENCATI soltanto a quelli selezionati. Rigenerare il report. |

## Email e notifiche

| Messaggio / problema | Soluzione |
|---|---|
| Scheda classe non trovata | Generare prima le statistiche e aprire la scheda del corso corretto. |
| Soglia non valida | Inserire in Config!B9 un numero da 0 a 100, ad esempio 50. |
| Nessuno studente sotto soglia | Il confronto è strettamente inferiore: valori esattamente uguali non vengono selezionati. |
| Nessun destinatario verificato | Controllare gli indirizzi nell'elenco attuale di Classroom, gli studenti esclusi e il dettaglio dei mancanti. Non vengono usati indirizzi copiati manualmente nei report. |
| Vecchio formato Dettaglio_Mancanti | Rieseguire la generazione delle statistiche; il codice si aspetta il nuovo formato di 14 colonne con ID compito, stato scadenza, scadenza UTC e ID report. |
| Report precedente o ID mancante | Rigenerare la classe: l'aggiornamento richiede ID corso, ID testuali in J, ID report in J1, timestamp di riferimento J2 e aggregati K:P. |
| Dati non coerenti - operazione annullata | Rigenerare il report e il dettaglio. Non ordinare manualmente solo una parte delle colonne; usare il filtro A:P. |
| Destinatario escluso / email ambigua | Verificare la presenza dello studente e la sua email in Classroom. Gli ID mancanti o duplicati e gli indirizzi condivisi non vengono usati per l'invio. |
| Verifica destinatari non riuscita | Nessuna email viene generata se la richiesta a Classroom fallisce; verificare permessi e connessione. |
| Quota email insufficiente | Non forzare l'invio. Preparare bozze e inviare quando le quote lo consentono. |
| Bozze o email duplicate | Controllare Registro_Notifiche e Gmail. Le attività già registrate non vengono notificate di nuovo; la protezione non è retroattiva né condivisa tra documenti. |
| Errore solo su alcuni studenti | Leggere il riepilogo, controllare il singolo destinatario e evitare di reinviare agli altri. |

**Prima dell'invio diretto**, creare e controllare le bozze. In caso di errore o omonimia, sospendere le comunicazioni fino a verifica.

## Prestazioni e limiti

- Le API e i servizi Apps Script applicano quote e limiti di esecuzione. Fare riferimento alle [quote aggiornate di Google](https://developers.google.com/apps-script/guides/services/quotas), poiché possono variare.
- Se si verifica un errore temporaneo, lo script tenta nuovamente la richiesta fino al limite previsto. Gli errori persistenti richiedono un intervento.
- Evitare esecuzioni concorrenti sullo stesso documento.
- Filtri molto selettivi possono attivare il recupero mirato delle consegne; filtri ampi mantengono il recupero complessivo. Il riepilogo di aggiornamento riporta strategia, richieste Classroom, retry, pagine, record ricevuti e durata. Confrontare classi e filtri identici; vedere [Performance](PERFORMANCE.md).

## Diagnostica

1. Aprire **Estensioni → Apps Script → Esecuzioni**.
2. Individuare l'esecuzione interessata.
3. Leggere il messaggio di errore, la funzione coinvolta e i log.
4. Annotare ciò che è riproducibile con dati di prova.
5. Se occorre chiedere assistenza, fornire messaggio anonimizzato, configurazione generale, versione dello script e passaggi per riprodurre il problema.

Non inserire screenshot o log contenenti dati personali, nomi, indirizzi, ID, link privati, token o credenziali in ticket GitHub pubblici. Vedere [Privacy](PRIVACY.md).

## Anti-duplicati

| Problema | Azione |
|---|---|
| Nessun nuovo promemoria | Tutte le attività eleggibili sono già registrate, oppure non risultano lavori scaduti da regolarizzare. |
| IN_CORSO o DA_VERIFICARE | Controllare bozze e posta inviata: non è noto se Gmail abbia completato l'operazione. |
| Registro non valido | Non cancellare il foglio; verificarne intestazioni e righe, ripristinando una copia affidabile se necessario. |
| Documento occupato | Attendere la fine di altre generazioni o notifiche. |
| Il report è cambiato | Rigenerare/riaprire la procedura e confermare la nuova anteprima. |

## Menu a tendina: valore non valido dopo il ripristino di Config

Se dopo «1. Inizializza / Ripristina foglio Config» e «2. Aggiorna elenco classi attive» appare l'avviso «Valore non valido: il valore inserito deve cadere nell'intervallo specificato», aggiornare code.gs con la correzione Config, salvare e riaprire il foglio.

1. Prima di ripristinare, annotare o copiare i valori personalizzati di Config: la voce 1 li ripristina ai valori iniziali.
2. Provare innanzitutto la sola voce 2, che non azzera la configurazione.
3. Per verificare la reinizializzazione, usare una copia del foglio o salvare i propri parametri, poi eseguire 1 → 2 → selezionare la classe → 3.
4. Ripetere 1 → 2 sullo stesso foglio Config senza cancellarlo. Verificare che B2 e B3 non mostrino l'avviso per le opzioni selezionate dal menu.
5. Se l'errore persiste, annotare se è un avviso sulla cella B2/B3 oppure un'eccezione in Esecuzioni di Apps Script, e inviare uno screenshot anonimizzato.

Non eliminare Registro_Notifiche. Un avviso per un ID inserito manualmente che non compare fra le opzioni può essere previsto: l'inserimento manuale rimane permesso. I test simulati verificano la sequenza operativa, non la UI di Google Sheets.
