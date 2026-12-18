# 🏗️ Architettura del sistema

[← Torna al README](../README.md) · [Riferimento tecnico](API_REFERENCE.md) · [Configurazione](CONFIGURATION.md)

## Panoramica

Google Classroom Statistics è uno script JavaScript eseguito da Google Apps Script all'interno di un progetto associato a un foglio Google Sheets. L'architettura attuale è monolitica: la separazione in moduli indipendenti è una possibile evoluzione, non una caratteristica già implementata.

```mermaid
flowchart TD
    A[Docente - menu Classroom Statistiche] --> B[Config - classe e filtri]
    B --> C[Classroom API v1]
    C --> D[Corsi, studenti, topic, lavori, record di consegna]
    D --> E[Filtraggio e aggregazione in Apps Script]
    E --> F[Scheda statistiche della classe]
    E --> G[Dettaglio Mancanti multi-classe]
    F --> H[Selezione studenti sotto soglia]
    G --> H
    B --> H
    H --> I{Modalità}
    I -->|Bozza| J[Gmail - bozza]
    I -->|Invio e conferma| K[Gmail - email]
```

## Componenti logici

| Componente | Responsabilità | Funzioni principali |
|---|---|---|
| Interfaccia | Costruire il menu del foglio | `onOpen` |
| Configurazione | Creare Config, listare corsi e topic, leggere valori | `inizializzaConfig`, `aggiornaElencoClassi`, `caricaArgomentiClasse`, `leggiConfig_` |
| Estrazione | Interrogare Classroom con paginazione e retry | `generaStatisticheClasse`, `fetchAllPages_`, `chiamataConRetry_` |
| Elaborazione e report | Aggregare e rappresentare i risultati | `generaStatisticheClasse`, `scriviFoglioStatistiche_`, `scriviFoglioMancanti_` |
| Comunicazioni | Selezionare destinatari e comporre le email | `processaEmailSottoSoglia_`, `costruisciCorpoEmail_` |
| Gestione fogli | Identificare le schede, gestire i nomi e pulire | `getOrCreateFoglioClasse_`, `trovaFoglioPerCourseId_`, `cancellaTuttiIFogli` |

## Pipeline di una classe

1. Lettura di Config e controllo dell'intervallo temporale.
2. Recupero informazioni sul corso, studenti e argomenti.
3. Recupero di CourseWork pubblicati.
4. Applicazione dei filtri per topic e date.
5. Recupero delle consegne del corso (parametro corso/lavoro `'-'` per la lista complessiva dei lavori).
6. Collegamento dei record con le mappe in memoria indicizzate da ID studente e ID lavoro.
7. Classificazione di ogni record e aggiornamento dei contatori.
8. Scrittura delle tabelle, formule, formattazione e grafico nel report.
9. Aggiornamento delle righe di Dettaglio_Mancanti della classe.

Le liste API vengono ottenute in pagine fino all'esaurimento di nextPageToken. Il valore pageSize richiesto è 100. Le risposte utilizzano proiezioni `fields` per limitare i dati acquisiti.

## Modello dei dati

### In memoria

- Studente: ID, nome/cognome, etichetta, email, totale record, consegnati, senza allegato, da consegnare, ritirati e in ritardo.
- Compito: ID, titolo, tipo, argomento, scadenza, timestamp, link e contatori per stato.
- Record da regolarizzare: riferimenti al corso, allo studente e al compito, stato e link.

### Persistenza in Google Sheets

| Oggetto | Identificazione | Aggiornamento |
|---|---|---|
| Config | Nome riservato | Ripristinabile; contiene anche cache delle liste in Y e Z |
| Scheda classe | Developer metadata `classroomCourseId` | Riutilizzata e riscritta per lo stesso corso |
| Dettaglio_Mancanti | Nome riservato, ID corso per riga | Sostituzione delle righe del corso appena elaborato, conservazione delle altre |
| Grafici e statistiche | Scheda classe | Ricreati ad ogni generazione |

Lo script usa i metadati per ritrovare il report anche se il corso cambia nome. In alcuni casi riconosce e adotta una scheda preesistente dal suo nome e dal contenuto. I nomi sono normalizzati per evitare caratteri non ammessi e collisioni.

## Algoritmo di classificazione

```mermaid
flowchart TD
    S[Record relativo a studente e lavoro filtrato] --> T{Stato}
    T -->|NEW o CREATED| M[Da consegnare]
    T -->|RECLAIMED_BY_STUDENT| R[Ritirato]
    T -->|TURNED_IN, RETURNED o STUDENT_EDITED_AFTER_TURN_IN| A{ASSIGNMENT senza allegati?}
    A -->|Sì| N[Senza allegato]
    A -->|No| C[Consegnato]
    C --> L{late?}
    L -->|Sì| I[Consegna in ritardo]
    L -->|No| P[Consegna puntuale]
    T -->|Altro stato| U[Non assegnato ai contatori specifici]
```

Il totale per studente aumenta per ogni record associato, anche quando lo stato non viene gestito da un ramo specifico. L'analisi non ricostruisce tutte le coppie studente-compito assenti nell'API. Il controllo allegati riguarda soltanto ASSIGNMENT.

## Flusso email

La scheda di classe attiva, se riconosciuta come report, ha precedenza; altrimenti si cerca quella del corso selezionato in Config. Il numero di studenti viene letto da A3. I valori sono poi letti dalla tabella studenti, mentre i dettagli e le email provengono da Dettaglio_Mancanti.

La selezione usa la percentuale di consegna strettamente inferiore alla soglia. Le email e i dettagli sono indicizzati per nome visualizzato, rendendo possibile una collisione con omonimi. La futura migrazione all'ID studente è consigliata. Le email vengono composte in testo semplice e HTML e destinate individualmente agli indirizzi disponibili.

## Affidabilità e confini

- Le operazioni Sheets usano blocchi di valori e formule per le tabelle; il report non usa un database esterno.
- Il wrapper API applica fino a quattro tentativi per errori riconosciuti come temporanei, con attesa crescente e una componente casuale.
- Lo script non offre transazioni, locking applicativo o checkpoint duraturi. Evitare aggiornamenti contemporanei sullo stesso documento.
- Se una lettura API fallisce o non trova lavori, un report preesistente può rimanere invariato. Un errore durante la scrittura può lasciare dati parziali.
- Non sono implementati uno storico temporale, un aggiornamento schedulato, deduplicazione delle email o un server applicativo autonomo.
- Le elaborazioni e le comunicazioni sono soggette alle autorizzazioni e quote del servizio Google utilizzato.

Per possibili miglioramenti, consultare la [roadmap](../ROADMAP.md).
