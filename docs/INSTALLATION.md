# ⚙️ Guida all'installazione

[← Torna al README](../README.md) · [Configurazione](CONFIGURATION.md) · [Manuale utente](USER_GUIDE.md)

Questa guida descrive l'installazione di Google Classroom Statistics come script associato a un foglio Google Sheets. Non occorre pubblicare un'applicazione web né installare un'estensione del browser.

## 1. Prerequisiti

- Account Google autorizzato a consultare i corsi, gli studenti e le consegne da analizzare, normalmente un account docente.
- Accesso a Google Classroom, Google Sheets, Google Apps Script e, per le notifiche, Gmail.
- Autorizzazione dell'istituto ad utilizzare lo strumento e a trattare i dati degli studenti. Consultare [Privacy](PRIVACY.md).
- Una copia del file sorgente e del manifest presenti nel repository.

Le policy di Google Workspace dell'organizzazione potrebbero impedire l'utilizzo di alcuni servizi o restringere l'accesso a determinati dati.

## 2. Creazione del foglio di lavoro

1. Aprire [Google Sheets](https://sheets.google.com/).
2. Creare un nuovo foglio di calcolo e assegnargli un nome, ad esempio `Classroom Statistics`.
3. Dal menu selezionare **Estensioni → Apps Script**.
4. Nell'editor aprire il file `Code.gs` predefinito.
5. Sostituire il contenuto con il codice sorgente del repository (il nome locale può essere `code.gs`).
6. Salvare il progetto.

> [!WARNING]
> Utilizzare un foglio dedicato. L'inizializzazione ripristina il foglio Config; la funzione di pulizia può eliminare i fogli non riservati, ma conserva Config e Registro_Notifiche.

## 3. Abilitazione del servizio Google Classroom API

### Opzione A — Tramite l'editor (consigliata)

1. Nell'editor Apps Script individuare **Servizi** nella barra laterale.
2. Premere **+** (aggiungi servizio).
3. Selezionare **Google Classroom API**.
4. Utilizzare la versione **v1** e l'identificatore **Classroom**.
5. Confermare l'aggiunta.

### Opzione B — Tramite il manifest

In **Impostazioni progetto**, abilitare la visualizzazione del file manifest `appsscript.json` nell'editor. In un progetto nuovo è possibile utilizzare il manifest del repository:

```json
{
  "timeZone": "Europe/Rome",
  "dependencies": {
    "enabledAdvancedServices": [
      {
        "userSymbol": "Classroom",
        "serviceId": "classroom",
        "version": "v1"
      }
    ]
  },
  "exceptionLogging": "STACKDRIVER",
  "runtimeVersion": "V8"
}
```

Per un progetto preesistente integrare la dipendenza Classroom senza rimuovere altre configurazioni necessarie.

Google abilita automaticamente l'API associata quando viene aggiunto il servizio avanzato in un progetto Cloud predefinito; se si utilizza un progetto Google Cloud standard, verificare che la **Google Classroom API** sia abilitata anche in quel progetto.

## 4. Autorizzazioni

1. Tornare al foglio e ricaricare la pagina.
2. Aprire il menu **Classroom Statistiche**.
3. Eseguire **1. Inizializza / Ripristina foglio Config**.
4. Scegliere l'account autorizzato e verificare le autorizzazioni che Google presenta.
5. Eseguire **2. Aggiorna elenco classi attive** per verificare l'accesso a Classroom.

Il manifest fornito non imposta esplicitamente gli scope OAuth: Apps Script determina le autorizzazioni in base ai servizi utilizzati dal codice. Le operazioni Gmail richiedono le autorizzazioni corrispondenti. Non procedere se l'account utilizzato o i permessi non sono quelli approvati dall'istituto.

Se un avviso impedisce l'autorizzazione, rivolgersi all'amministratore Workspace; non aggirare le restrizioni di sicurezza.

## 5. Primo report e collaudo

- In `Config!B2`, selezionare un corso di prova.
- Eseguire **3. Carica argomenti (Topics) della classe**.
- Mantenere inizialmente `TUTTI` e scegliere un intervallo noto.
- Eseguire **4. Aggiorna statistiche classe**.
- Verificare che siano presenti Config, la scheda della classe e Dettaglio_Mancanti.
- Confrontare alcuni conteggi con Classroom.
- Per collaudare la funzione email, usare dati dimostrativi e destinatari di prova autorizzati; iniziare dalle bozze, non dall'invio diretto.

Per i criteri di calcolo e i limiti della versione documentata, leggere [Manuale utente](USER_GUIDE.md).

## 6. Aggiornamento dello script

Prima di aggiornare il codice, salvare una copia del progetto e dei report che occorre conservare secondo le regole dell'istituto. Sostituire il sorgente, controllare le dipendenze del manifest, salvare, ricaricare il foglio e ripetere il collaudo. Il comando di inizializzazione Config ripristina le impostazioni, quindi eseguirlo solo se necessario.

**Migrazione all'aggiornamento affidabilità v1.1:** selezionare e aggiornare ogni classe con la voce 4 del menu. La configurazione aggiunge B13/B14 senza ripristinare B2:B12, il report aggiunge K:P e Dettaglio_Mancanti si estende alle 14 colonne preservando i dati delle altre classi con formato noto. Il codice blocca le notifiche su report precedenti. Il registro è creato alla prima nuova notifica: non contiene gli invii e le bozze realizzati prima dell'aggiornamento. Verificare Gmail prima del primo utilizzo e non ripetere comunicazioni già eseguite.

## Riferimenti ufficiali

- [Classroom Service](https://developers.google.com/apps-script/advanced/classroom)
- [Servizi Google avanzati](https://developers.google.com/apps-script/guides/services/advanced)
- [Autorizzazioni Apps Script](https://developers.google.com/apps-script/guides/services/authorization)
- [Struttura del manifest](https://developers.google.com/apps-script/manifest)

## Test automatici locali

Con Node.js installato, dalla radice del repository:

```bash
node tests/email-id.test.cjs
```

I servizi Google sono simulati: i test non inviano messaggi reali. Il workflow .github/workflows/tests.yml è predisposto per GitHub Actions dopo push, pull request o avvio manuale. Il file code.gs deve corrispondere al nome previsto dal workflow. Completare il collaudo manuale in una classe dimostrativa prima di usare dati effettivi.

**Aggiornamento Performance:** sostituire solo il file code.gs nell'editor Apps Script, salvare e rieseguire la voce 4. Non ripristinare Config e non cancellare Registro_Notifiche. Il formato del report e il manifest sono invariati. Node.js è necessario soltanto agli sviluppatori per eseguire i test locali, non ai docenti.

**Correzione Config:** dopo aver sostituito code.gs, provare la voce 2 senza cancellare Config. Per verificare il ripristino completo, prima salvare le impostazioni personali e poi eseguire 1 → 2 → 3. La voce 1 continua a ripristinare i parametri, come indicato nel menu.
