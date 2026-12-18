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
    H --> R[Controllo Registro Notifiche]
    R --> V[Verifica email per ID se nuovi promemoria]
    V --> P[Lock e nuovo controllo registro prima di Gmail]
    P --> I{Modalità}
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
2. Recupero informazioni del corso e CourseWork pubblicati; verifica delle regole B13/B14.
3. Recupero dei topic solo se necessario, applicazione dei filtri per topic e date.
4. Se esistono lavori selezionati, recupero degli studenti.
5. Recupero delle consegne: strategia complessiva con `'-'` oppure per ID dei lavori selezionati; allegati solo se necessari.
6. Collegamento dei record con le mappe in memoria indicizzate da ID studente e ID lavoro.
7. Classificazione di ogni record e aggiornamento dei contatori.
8. Scrittura delle tabelle, formule, formattazione e grafico nel report.
9. Aggiornamento delle righe di Dettaglio_Mancanti della classe.

Le liste API vengono ottenute in pagine fino all'esaurimento di nextPageToken. Il valore pageSize richiesto è 100. Le risposte utilizzano proiezioni `fields` per limitare i dati acquisiti. La scelta della strategia è una stima, non una garanzia sulle pagine del server. Per criteri e misurazioni consultare [Performance](PERFORMANCE.md).

## Modello dei dati

### In memoria

- Studente: ID, nome/cognome, etichetta, email, totale record, consegnati, senza allegato, da consegnare, ritirati e in ritardo.
- Compito: ID, titolo, tipo, argomento, scadenza, timestamp, link e contatori per stato.
- Record da regolarizzare: riferimenti al corso, allo studente e al compito, stato e link.

### Persistenza in Google Sheets

| Oggetto | Identificazione | Aggiornamento |
|---|---|---|
| Config | Nome riservato | Ripristinabile; convalide ricostruite, liste in Y/Z, menu diretti fino a 100 voci e da intervallo oltre |
| Scheda classe | Developer metadata `classroomCourseId` | Riutilizzata e riscritta per lo stesso corso; colonna J nascosta con ID studente e ID report, filtro A:P; K:P aggregati per scadenza |
| Dettaglio_Mancanti | Nome riservato, ID corso, studente, compito e report | Sostituzione delle righe del corso, conservazione delle altre nel formato riconosciuto |
| Registro_Notifiche | Chiave ID corso/studente/compito | Append persistente; stati di prenotazione, bozza, invio o esito incerto |
| Grafici e statistiche | Scheda classe | Ricreati ad ogni generazione |

Lo script usa i metadati per ritrovare il report anche se il corso cambia nome. In alcuni casi riconosce e adotta una scheda preesistente dal suo nome e dal contenuto. I nomi sono normalizzati per evitare caratteri non ammessi e collisioni.

## Algoritmo di classificazione

```mermaid
flowchart TD
    S[Record relativo a studente e lavoro filtrato] --> T{Stato}
    T -->|NEW o CREATED| M[Da consegnare]
    T -->|RECLAIMED_BY_STUDENT| R[Ritirato]
    T -->|TURNED_IN, RETURNED o STUDENT_EDITED_AFTER_TURN_IN| A{ASSIGNMENT con obbligo e senza allegati?}
    A -->|Sì| N[Senza allegato]
    A -->|No| C[Consegnato]
    C --> L{late?}
    L -->|Sì| I[Consegna in ritardo]
    L -->|No| P[Consegna puntuale]
    T -->|Altro stato| U[Non assegnato ai contatori specifici]
```

Il totale per studente aumenta per ogni record associato, anche quando lo stato non viene gestito da un ramo specifico. L'analisi non ricostruisce tutte le coppie studente-compito assenti nell'API. Il controllo allegati riguarda soltanto ASSIGNMENT e si applica in base alle regole B13/B14. Ogni record alimenta anche gli indicatori di scadenza; la classificazione è effettuata una volta al tempo di avvio del report.

## Flusso email

La scheda di classe attiva, se riconosciuta come report, ha precedenza; altrimenti si cerca quella del corso selezionato in Config. Il numero di studenti viene letto da A3. I valori sono poi letti dalla tabella studenti, mentre i dettagli provengono da Dettaglio_Mancanti e gli indirizzi sono acquisiti direttamente dall’elenco attuale di Classroom.

La selezione usa la percentuale di consegna sui soli lavori scaduti, strettamente inferiore alla soglia, ed esclude attività aperte o senza scadenza certa. La colonna tecnica J contiene gli ID testuali ed è inclusa nel filtro A:P. Il dettaglio delle attività viene associato tramite ID del corso e ID studente. `preparaStudentiSottoSogliaPerId_` verifica struttura, contatori e corrispondenza tra le due schede. In caso di incoerenza, l'operazione viene bloccata. Se il registro indica almeno un nuovo promemoria, una nuova chiamata paginata Students.list recupera l'elenco attuale e `associaEmailPerId_` associa gli indirizzi usando solo gli ID. Gli indirizzi ambigui, assenti o riferiti a studenti non più presenti vengono esclusi. Le email vengono composte in testo semplice e HTML e destinate individualmente agli indirizzi verificati.

## Affidabilità e confini

- Le operazioni Sheets usano blocchi di valori e formule per le tabelle; il report non usa un database esterno.
- Il wrapper API applica fino a quattro tentativi per errori riconosciuti come temporanei, con attesa crescente e una componente casuale.
- Lo script usa un document lock durante la scrittura coordinata dei report, la pulizia e la prenotazione/notifica. Il registro viene riletto dopo la conferma e prima di Gmail; uno stato IN_CORSO viene scritto e sincronizzato prima dell'azione esterna. Non esiste una transazione unica tra Sheets e Gmail: in caso di esito incerto è bloccato il reinvio automatico.
- Se una lettura API fallisce o non trova lavori, un report preesistente può rimanere invariato. Un errore durante la scrittura può lasciare dati parziali.
- Non sono implementati uno storico temporale delle statistiche, un aggiornamento schedulato o un server applicativo autonomo. La deduplicazione delle notifiche vale per il registro mantenuto nel documento, non retroattivamente per invii già avvenuti.
- Le elaborazioni e le comunicazioni sono soggette alle autorizzazioni e quote del servizio Google utilizzato.

Per possibili miglioramenti, consultare la [roadmap](../ROADMAP.md).
