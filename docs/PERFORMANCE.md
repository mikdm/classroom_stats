# ⚡ Prestazioni e ottimizzazione API

[← Torna al README](../README.md) · [Riferimento tecnico](API_REFERENCE.md) · [Roadmap](../ROADMAP.md)

## Strategia di recupero

Lo script legge i compiti pubblicati, valida B13/B14 e applica i filtri. Se non trova lavori evita le richieste a studenti e consegne. Per il recupero delle consegne sceglie:

- **COMPLESSIVA**: una sequenza paginata con ID lavoro `-`, seguita dal filtro in memoria.
- **MIRATA**: una sequenza paginata per ogni compito selezionato, quando il numero stimato di richieste è significativamente inferiore.

La strategia mirata è scelta solo per un sottoinsieme non vuoto di massimo 10 compiti, con studenti presenti, quando il costo stimato è al massimo metà di quello complessivo. La stima utilizza il numero di studenti iscritti, il numero di lavori pubblicati e una pagina richiesta di 100 record. Il numero effettivo di pagine può variare in presenza di compiti assegnati individualmente, altri record o pagine più corte: la scelta è euristica, non una garanzia di risparmio in ogni classe.

Le due strategie utilizzano gli stessi filtri e classificazione; la paginazione prosegue anche con pagine corte. Un errore API non restituisce un report parziale dall'acquisizione.

## Altri risparmi

- Le proiezioni escludono gli allegati quando non occorre verificarli. Non scaricano i file degli studenti.
- Il recupero dei topic viene saltato se nessun lavoro ha topic o se il filtro richiede solo lavori senza argomento.
- Due letture in blocco consentono di verificare la migrazione e leggere i 13 valori Config. Le impostazioni già migrate non vengono riscritte.
- Una verifica preliminare del registro evita di leggere gli studenti per notifiche già registrate. Per le nuove notifiche viene comunque acquisita l'intera lista attuale (anche per identificare email condivise); il controllo finale sotto lock e le prenotazioni rimangono invariati.
- Nessuna cache persistente di studenti, email, compiti o consegne, per evitare di basare le decisioni su informazioni scadute.

## Benchmark simulato riproducibile

Scenario: 25 studenti, 40 compiti pubblicati, 1.000 record; filtro su 2 compiti, 100 record per pagina nel simulatore.

| Metrica | Prima | Dopo | Riduzione |
|---|---:|---:|---:|
| Richieste per le consegne | 10 | 2 | 80% |
| Record di consegna ricevuti | 1.000 | 50 | 95% |
| Richieste Classroom totali, ipotizzando una sola pagina per studenti, lavori e topic | 14 | 6 | 57,1% |

Le percentuali riguardano il numero di richieste o record, non il tempo reale di esecuzione. L'equivalenza dei contatori e del dettaglio è verificata con servizi simulati. La riduzione dei campi degli allegati non implica automaticamente una riduzione del numero di chiamate; i byte risparmiati dipendono dai dati reali.

## Come misurare sul proprio ambiente

1. Prima di aggiornare lo script, usare una copia del foglio con la versione precedente e misurare 3–5 esecuzioni dalla voce 4 (durata nella sezione Esecuzioni di Apps Script).
2. Sostituire il codice con quello aggiornato. Mantenere classe, configurazione, periodo e regole sugli allegati il più possibile identici.
3. Ripetere 3–5 esecuzioni in condizioni comparabili. Verificare che contatori, scadenze e dettaglio coincidano quando i dati Classroom non sono cambiati.
4. Annotare strategia, numero di richieste, retry, pagine, record ricevuti e durata; confrontare i tempi mediani. Calcolare la riduzione del tempo come (tempo prima − tempo dopo) / tempo prima × 100.

Il riepilogo della nuova versione include anche il tempo impiegato nella scrittura del report. La diagnostica conta solo le chiamate Classroom per la generazione del report, non le operazioni Sheets o Gmail. Non avviare invii reali per misurare le prestazioni.

## Verifiche automatiche

```powershell
node tests/email-id.test.cjs
```

40 test delle statistiche/API e 5 test dei menu Config (`node tests/config-dropdown.test.cjs`), senza servizi Google reali. Il workflow esegue entrambe le suite dopo push o pull request. Non si presume che la CI remota abbia avuto successo prima del push.
