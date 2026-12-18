# ❓ Domande frequenti (FAQ)

[← Torna al README](../README.md) · [Installazione](INSTALLATION.md) · [Manuale utente](USER_GUIDE.md)

## Utilizzo generale

### Devo installare programmi sul computer?

No. Per l'installazione di base sono necessari Google Sheets, Google Apps Script e i servizi Google consentiti dall'account. VS Code, Git e strumenti di sincronizzazione sono facoltativi per lo sviluppo.

### Devo pubblicare una web app?

No. Il progetto è uno script associato a Google Sheets. Il menu viene aggiunto all'apertura del documento.

### Posso usarlo con più classi?

Sì. Si analizza una classe per volta e ogni corso ha una scheda dedicata. Dettaglio_Mancanti raccoglie i dati delle classi già elaborate. I report di altri corsi non sono aggiornati automaticamente quando si rigenera una sola classe.

### Include anche i corsi archiviati?

La versione attuale recupera nell'elenco soltanto i corsi in stato ACTIVE. Il filtro del codice riguarda inoltre i lavori PUBLISHED.

### Come cambio classe?

Selezionare il corso in Config!B2, ricaricare gli argomenti con la voce 3, impostare gli eventuali filtri e rigenerare il report. Vedere la [configurazione](CONFIGURATION.md).

## Statistiche

### Cosa misura la percentuale di consegna?

Il rapporto fra consegne riconosciute come complete e totale dei record di consegna dello studente relativi ai lavori filtrati, moltiplicato per 100. Non è una percentuale di voti sufficienti o di apprendimento.

### Perché un lavoro appare da consegnare anche se non è ancora scaduto?

La colonna E conta tutti i record NEW o CREATED; K:P distinguono i lavori scaduti, aperti e senza termine certo. L'email considera soltanto i lavori scaduti al momento dell'aggiornamento.

### La mancanza di allegati equivale a una consegna incompleta?

No. Impostare B13 su NO (predefinito) se l'allegato non è richiesto, SI per tutti gli ASSIGNMENT oppure SOLO ELENCATI indicando i titoli o gli ID in B14.

### Perché la percentuale di un compito appare vuota?

La percentuale alla scadenza è riportata soltanto per lavori con scadenza superata. Per lavori aperti o privi di scadenza la cella resta vuota.

### Cosa significa Anomalia compito?

Per un compito scaduto, è un'indicazione descrittiva basata su una percentuale di puntualità inferiore alla media delle attività scadute di più di 20 punti percentuali. Non costituisce una diagnosi pedagogica.

### I report si aggiornano automaticamente?

No. Lo script attuale aggiorna le statistiche su comando. L'aggiornamento programmato è un possibile sviluppo futuro. Rigenerare i report prima di analizzare cambiamenti o preparare email.

### È possibile visualizzare lo storico?

Non nella versione documentata. Lo stesso report di classe viene sovrascritto quando si aggiorna. È possibile conservare report solo secondo le regole di trattamento dei dati dell'istituto.

## Email

### Le email partono automaticamente quando genero un report?

No. La generazione delle statistiche non invia email. La voce 5 crea bozze e la voce 6 invia soltanto previa conferma.

### Quali studenti ricevono i promemoria?

Gli studenti con percentuale consegnata sui soli lavori scaduti strettamente inferiore a Config!B9, almeno un compito scaduto eleggibile e non ancora registrato, e indirizzo univoco valido verificabile nella lista attuale di Classroom. Il report deve essere aggiornato e relativo al corso corretto.

### Posso cambiare l'oggetto e la firma?

Sì, rispettivamente in Config!B11 e B12. L'oggetto supporta il segnaposto {{CORSO}}.

### Posso escludere ritirati o consegne senza allegato dal messaggio?

Sì, impostando B10 su NO. Ciò modifica l'elenco delle attività nel messaggio, non la percentuale utilizzata per individuare gli studenti sotto soglia.

### Il sistema impedisce invii duplicati?

Sì per le attività registrate nel documento con l'aggiornamento: la chiave è ID corso + ID studente + ID compito. Se è stata già creata una bozza, il menu non invia nuovamente quel compito; occorre controllare la bozza esistente in Gmail. Nuovi compiti scaduti possono generare nuovi promemoria. Il registro non ricostruisce notifiche delle versioni precedenti o altri documenti.

### Cosa succede se due studenti hanno lo stesso nome?

Dalla v1.1.0 sia le statistiche sia i dettagli e i destinatari sono associati per ID univoco. Le email vengono verificate nell'elenco corrente e non si usano nomi come chiavi. Le schede precedenti devono essere rigenerate. Controllare comunque manualmente le bozze prima dell'invio.

## Dati e licenza

### Vengono modificati i voti o i compiti in Google Classroom?

No. Il codice documentato legge i dati delle classi, dei lavori e delle consegne. Scrive report in Sheets e crea bozze o invia email tramite Gmail.

### Posso condividere pubblicamente il foglio dei report?

Non è consigliato: i report possono contenere dati personali degli studenti. Utilizzare esclusivamente dati fittizi o correttamente anonimizzati per esempi pubblici. Vedere [Privacy](PRIVACY.md).

### Posso usarlo in un progetto commerciale o redistribuirlo?

Il repository prevede una licenza personalizzata per uso personale e didattico non commerciale, con autorizzazioni commerciali o di redistribuzione concordate separatamente. Consultare il [testo della licenza](../LICENSE) e contattare il titolare per autorizzazioni e preventivi.

### Dove segnalo un problema?

Prima consultare la [guida ai problemi comuni](TROUBLESHOOTING.md). Per una segnalazione riproducibile, usare dati fittizi e rimuovere informazioni personali, identificativi, link privati, nomi e credenziali.

### Il registro è cancellato dalla pulizia?

No, Config e Registro_Notifiche vengono mantenuti. La rimozione manuale del registro può annullare la protezione dai duplicati. Per una notifica in esito incerto controllare Gmail invece di forzare un nuovo invio.

### Devo cambiare qualcosa per usare l'ottimizzazione API?

No. La scelta della modalità di recupero è automatica, preserva Config e il registro, e non cambia l'installazione in Google Apps Script. I dati sono letti nuovamente quando si genera un report.
