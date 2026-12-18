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
| Compito appare mancante ma è ancora aperto | Non consegnato non equivale a scadenza superata | Usare filtri di scadenza adatti e verificare manualmente la situazione in Classroom. |
| Compito consegnato risulta senza allegato | ASSIGNMENT senza allegato rilevato | Verificare se il compito prevedeva effettivamente un allegato. |

## Email e notifiche

| Messaggio / problema | Soluzione |
|---|---|
| Scheda classe non trovata | Generare prima le statistiche e aprire la scheda del corso corretto. |
| Soglia non valida | Inserire in Config!B9 un numero da 0 a 100, ad esempio 50. |
| Nessuno studente sotto soglia | Il confronto è strettamente inferiore: valori esattamente uguali non vengono selezionati. |
| Email non disponibili | Controllare che gli indirizzi siano visibili all'account e che Dettaglio_Mancanti sia aggiornato. |
| Vecchio formato Dettaglio_Mancanti | Rieseguire la generazione delle statistiche; il codice si aspetta il formato attuale di 10 colonne. |
| Destinatari sbagliati o omonimi | Interrompere l'invio; la versione corrente usa il nome visualizzato per associare email e lavori. Verificare manualmente tramite gli ID nel report e non inviare in caso di dubbio. |
| Quota email insufficiente | Non forzare l'invio. Preparare bozze e inviare quando le quote lo consentono. |
| Bozze o email duplicate | Non ripetere indiscriminatamente il comando: lo script non conserva uno storico degli invii. Controllare la cartella Bozze e Posta inviata. |
| Errore solo su alcuni studenti | Leggere il riepilogo, controllare il singolo destinatario e evitare di reinviare agli altri. |

**Prima dell'invio diretto**, creare e controllare le bozze. In caso di errore o omonimia, sospendere le comunicazioni fino a verifica.

## Prestazioni e limiti

- Le API e i servizi Apps Script applicano quote e limiti di esecuzione. Fare riferimento alle [quote aggiornate di Google](https://developers.google.com/apps-script/guides/services/quotas), poiché possono variare.
- Se si verifica un errore temporaneo, lo script tenta nuovamente la richiesta fino al limite previsto. Gli errori persistenti richiedono un intervento.
- Evitare esecuzioni concorrenti sullo stesso documento.
- Il filtro per date riduce la quantità di dati elaborati e riportati, ma non elimina il recupero API complessivo delle consegne del corso nella versione corrente.

## Diagnostica

1. Aprire **Estensioni → Apps Script → Esecuzioni**.
2. Individuare l'esecuzione interessata.
3. Leggere il messaggio di errore, la funzione coinvolta e i log.
4. Annotare ciò che è riproducibile con dati di prova.
5. Se occorre chiedere assistenza, fornire messaggio anonimizzato, configurazione generale, versione dello script e passaggi per riprodurre il problema.

Non inserire screenshot o log contenenti dati personali, nomi, indirizzi, ID, link privati, token o credenziali in ticket GitHub pubblici. Vedere [Privacy](PRIVACY.md).
