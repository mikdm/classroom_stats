# 🧩 Guida alla configurazione

[← Torna al README](../README.md) · [Installazione](INSTALLATION.md) · [Manuale utente](USER_GUIDE.md)

Il foglio `Config` viene creato dalla voce **1. Inizializza / Ripristina foglio Config**. La colonna A contiene i parametri, la B i valori modificabili e la C le spiegazioni.

> [!CAUTION]
> La funzione di inizializzazione cancella e ricrea contenuti e formattazione di Config, ripristinando i valori predefiniti. Annotare le impostazioni da conservare prima di eseguirla.

## Parametri

| Cella | Parametro | Valore iniziale | Significato |
|---|---|---|---|
| B2 | Classe selezionata | Vuoto | Corso scelto dall'elenco; è possibile inserire direttamente l'ID del corso come testo. |
| B3 | Filtro Argomento (Includi) | TUTTI | Tutti gli argomenti, un argomento specifico oppure `[Senza argomento]`. |
| B4 | Argomenti da Escludere | Vuoto | Nomi degli argomenti separati da virgola, es. `Facoltativi, Recupero`. |
| B5 | Campo Data per Filtro Periodo | Scadenza (dueDate) | Scadenza oppure Data creazione (creationTime). |
| B6 | Data Inizio (dal) | Vuoto | Limite iniziale incluso; lasciare vuoto per nessun limite. |
| B7 | Data Fine (al) | Vuoto | Limite finale incluso; lasciare vuoto per nessun limite. |
| B8 | Includi lavori senza scadenza | SI | Si applica al filtro per scadenza quando almeno un limite temporale è impostato. |
| B9 | Soglia Email (%) | 50 | Numero tra 0 e 100. La soglia si applica alla percentuale consegnata sui soli lavori scaduti, strettamente inferiore al valore. |
| B10 | Includi in email: Ritirati / No Allegato | SI | Include questi stati nell'elenco email solo se scaduti; con NO restano soltanto i non consegnati. |
| B11 | Oggetto Email | Promemoria consegne mancanti - {{CORSO}} | Oggetto personalizzato; il segnaposto viene sostituito dal nome del corso. |
| B12 | Firma Docente (Email) | Vuoto | Firma facoltativa inserita alla fine del promemoria. |
| B13 | Verifica allegati obbligatori | NO | NO: nessun obbligo. SI: tutti i compiti ASSIGNMENT. SOLO ELENCATI: soltanto le assegnazioni indicate in B14. |
| B14 | Compiti con allegato obbligatorio | Vuoto | Un ID compito o titolo esatto per riga in modalità SOLO ELENCATI. |

## Selezione della classe e dell'argomento

Eseguire **2. Aggiorna elenco classi attive** per popolare B2 e **3. Carica argomenti (Topics) della classe** dopo ogni cambio di corso. La selezione della classe ha forma `Nome corso (Sezione) | ID`; il codice usa la parte dopo l'ultimo separatore come ID.

Le colonne Y e Z conservano le liste gestite e nascoste automaticamente dallo script. B2 e B3 usano la convalida diretta dei valori fino a 100 opzioni e la convalida da intervallo per elenchi più lunghi. Non modificarle manualmente. Gli ID devono essere mantenuti come testo per evitare conversioni numeriche indesiderate.

I valori dei filtri per i topic sono confrontati senza distinzione tra maiuscole e minuscole. B4 richiede nomi completi, non ricerche parziali. L'esclusione si applica anche quando si è scelto uno specifico argomento in B3.

## Filtri temporali

- Inserire date valide nel formato `gg/mm/aaaa`, preferibilmente come date effettive del foglio.
- Per `Scadenza (dueDate)` si confronta il giorno di calendario della scadenza; B8 decide come includere i lavori senza data.
- Per `Data creazione (creationTime)` la data viene convertita utilizzando il fuso orario del foglio. B8 non si applica.
- Con B6 e B7 vuote non si applica alcun filtro temporale: B8 non esclude lavori senza scadenza.
- Se la data iniziale è successiva alla finale, la generazione delle statistiche si interrompe con un avviso.

La funzione di parsing accetta anche alcuni formati ISO, ma non controlla completamente la validità dei singoli giorni inseriti come stringa. Utilizzare date reali per evitare risultati inattesi.

### Esempi di configurazione

| Scenario | B3 | B4 | B5 | B6 | B7 | B8 |
|---|---|---|---|---|---|---|
| Tutte le attività pubblicate | TUTTI | — | Scadenza | — | — | SI |
| Attività con scadenza in novembre | TUTTI | — | Scadenza | 01/11/2026 | 30/11/2026 | NO |
| Esclusi i lavori facoltativi | TUTTI | Facoltativi | Scadenza | — | — | SI |
| Lavori creati in un periodo | TUTTI | — | Data creazione | 01/09/2026 | 30/09/2026 | SI (ignorato) |
| Attività senza topic | [Senza argomento] | — | Scadenza | — | — | SI |

## Soglia per le notifiche

Il confronto è strettamente minore di B9, applicato alla percentuale P, pari a O/N × 100 per i soli lavori scaduti. Se N=0 il valore è vuoto e non si prepara alcun promemoria. Per esempio, con soglia 50:

| Percentuale consegnata | Selezionato? |
|---:|---|
| 35% | Sì |
| 50% | No |
| 72% | No |

B10 modifica soltanto il dettaglio dei lavori nel messaggio, non il conteggio o la percentuale. Si genera una notifica solo se esistono attività scadute selezionabili e non già registrate.

> [!IMPORTANT]
> La soglia è applicata alle statistiche già generate, non ad una nuova interrogazione di Classroom. Rigenerare il report dopo aver cambiato i filtri. Se si opera dalla scheda di una classe, questa può avere precedenza sulla classe selezionata in Config.

## Configurazione del fuso orario e della lingua

Il manifest propone `Europe/Rome`. Lo script preferisce il fuso orario del foglio quando elabora le date e mostra l'orario di aggiornamento. Verificare le impostazioni del file Google Sheets.

Le formule sono scritte con separatori tipici delle impostazioni locali italiane; se si riscontrano errori di formula, controllare la localizzazione del foglio (vedere [Risoluzione dei problemi](TROUBLESHOOTING.md)).

## Verifica degli allegati

B13 viene inizializzato a NO per evitare di classificare automaticamente come mancanti i compiti senza obbligo di allegato. Con SI, tutti gli ASSIGNMENT consegnati senza allegati rilevati vengono classificati come No Allegato. Con SOLO ELENCATI, il controllo si applica soltanto agli ASSIGNMENT per cui B14 contiene un titolo esatto (senza distinzione tra maiuscole e minuscole) o l'ID del compito.

In B14 inserire un elemento per riga; se più compiti hanno lo stesso titolo, usare gli ID per distinguerli. Una selezione vuota o non riconosciuta blocca la generazione. B13 non impone allegati alle domande. Rigenerare le statistiche dopo ogni cambio di regola.

## Scadenze

La classificazione usa dueDate e dueTime di Classroom in UTC; componenti omessi di TimeOfDay presente valgono zero. Se uno dei due oggetti manca oppure non è valido, la scadenza è considerata non certa. Non si presume arbitrariamente un'ora di fine giornata.

Lo stato è riferito al momento in cui inizia l'aggiornamento del report. Per nuove scadenze o modifiche ai compiti, aggiornare nuovamente.

## Prestazioni

Non occorre configurare nuovi parametri. La selezione della strategia è automatica. Quando B13 è NO, le richieste di consegna omettono i campi degli allegati; con SI o SOLO ELENCATI li includono soltanto se rilevanti per i lavori della richiesta.

Il ripristino di Config rimuove le vecchie convalide prima di ricreare i valori iniziali. L'aggiornamento dei menu preserva una selezione ancora valida; altrimenti sceglie la prima classe disponibile o TUTTI per gli argomenti. L'inserimento manuale di un ID non presente nell'elenco rimane ammesso con eventuale avviso di convalida.
