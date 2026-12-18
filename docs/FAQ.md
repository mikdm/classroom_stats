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

Il conteggio si basa sullo stato NEW o CREATED, non sul superamento della scadenza. Verificare le date, usare filtri coerenti e controllare i lavori prima di inviare solleciti.

### La mancanza di allegati equivale a una consegna incompleta?

Non sempre. Nello script i lavori ASSIGNMENT in stato di consegna senza allegati rilevati vengono classificati come No Allegato. Se il docente non richiedeva allegati, la classificazione può non rappresentare un problema reale.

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

Gli studenti con percentuale consegnata strettamente inferiore alla soglia in Config!B9, totale lavori positivo e indirizzo email disponibile. Il report deve essere aggiornato e relativo al corso corretto.

### Posso cambiare l'oggetto e la firma?

Sì, rispettivamente in Config!B11 e B12. L'oggetto supporta il segnaposto {{CORSO}}.

### Posso escludere ritirati o consegne senza allegato dal messaggio?

Sì, impostando B10 su NO. Ciò modifica l'elenco delle attività nel messaggio, non la percentuale utilizzata per individuare gli studenti sotto soglia.

### Il sistema impedisce invii duplicati?

No. Ripetendo il comando puoi creare bozze o inviare email aggiuntive. Controllare Gmail prima di ripetere l'operazione.

### Cosa succede se due studenti hanno lo stesso nome?

Le statistiche sono aggregate per ID, ma la procedura email associa i dettagli tramite nome visualizzato. Questa versione richiede verifica manuale; non usare l'invio diretto in caso di omonimia.

## Dati e licenza

### Vengono modificati i voti o i compiti in Google Classroom?

No. Il codice documentato legge i dati delle classi, dei lavori e delle consegne. Scrive report in Sheets e crea bozze o invia email tramite Gmail.

### Posso condividere pubblicamente il foglio dei report?

Non è consigliato: i report possono contenere dati personali degli studenti. Utilizzare esclusivamente dati fittizi o correttamente anonimizzati per esempi pubblici. Vedere [Privacy](PRIVACY.md).

### Posso usarlo in un progetto commerciale o redistribuirlo?

Il repository prevede una licenza personalizzata per uso personale e didattico non commerciale, con autorizzazioni commerciali o di redistribuzione concordate separatamente. Consultare il [testo della licenza](../LICENSE) e contattare il titolare per autorizzazioni e preventivi.

### Dove segnalo un problema?

Prima consultare la [guida ai problemi comuni](TROUBLESHOOTING.md). Per una segnalazione riproducibile, usare dati fittizi e rimuovere informazioni personali, identificativi, link privati, nomi e credenziali.
