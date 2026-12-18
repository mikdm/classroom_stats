# Aggiornamento cumulativo — Roadmap affidabilità v1.1

Questa versione integra la precedente correzione studente/email per ID e implementa altre quattro attività della roadmap: scadenze, allegati configurabili, prevenzione delle notifiche duplicate e test automatici estesi.

## 1. Modifiche principali

### Scadenze

Il report distingue Scaduto, Non scaduto e Senza scadenza certa al momento d'inizio della generazione. Usa data e ora UTC di Classroom; l'assenza di uno dei due oggetti o dati non validi non autorizza un sollecito.

Le colonne A:I conservano i conteggi complessivi, J contiene gli ID tecnici nascosti e K:P riportano i lavori da regolarizzare scaduti, aperti, senza termine certo, totale lavori scaduti, consegnati scaduti e percentuale consegnata sui soli scaduti.

In Dettaglio_Mancanti compaiono anche ID compito, stato scadenza, scadenza UTC e ID report. Gli ID sono trattati come testo e vengono inclusi nell'intervallo ordinabile A:P.

**Config!B9** si riferisce ora alla percentuale consegnata sui soli lavori scaduti. Gli studenti senza scadenze certe trascorse non generano promemoria. Aggiornare sempre il report prima di preparare email: non è un monitoraggio in tempo reale.

### Obbligo di allegati

| B13 | Comportamento |
|---|---|
| NO (predefinito) | Non classifica i lavori consegnati come mancanti solo perché privi di allegato. |
| SI | Richiede almeno un allegato per tutti i lavori di tipo ASSIGNMENT consegnati. |
| SOLO ELENCATI | Richiede allegati soltanto per gli ASSIGNMENT indicati in B14. |

B14 accetta un ID del compito o un titolo esatto per riga. I titoli duplicati selezionano tutti gli ASSIGNMENT con quel titolo; preferire gli ID per distinguere. I titoli/ID non riconosciuti tra i compiti pubblicati bloccano l'aggiornamento. Impostare B13/B14 e poi rigenerare il report.

### Anti-duplicati

Registro_Notifiche viene creato al primo nuovo promemoria. Un'attività già registrata per la stessa combinazione di ID corso, studente e compito non viene presentata di nuovo in una bozza né inviata automaticamente. L'indirizzo viene verificato sulla lista attuale di Classroom.

- Prima di Gmail: viene registrato IN_CORSO e scritto nel documento.
- Dopo una bozza creata: BOZZA_CREATA.
- Dopo una chiamata di invio riuscita: INVIATA (non prova l'avvenuta ricezione).
- In caso di errore Gmail: DA_VERIFICARE, senza retry automatico.

Il registro viene riletto sotto lock dopo l'eventuale conferma e conservato dalla funzione di pulizia. In caso di interruzione, IN_CORSO rimane bloccante. Verificare Gmail prima di qualunque intervento manuale su esiti incerti. I nuovi compiti scaduti e non registrati possono generare nuovi promemoria; il codice non prevede richiami automatici ripetuti per lo stesso compito.

## 2. Installazione e migrazione

1. Conservare una copia dei file e del foglio attuali secondo le regole dell'istituto.
2. Sostituire code.gs nel repository e nell'editor Google Apps Script: il push GitHub non sincronizza da solo Apps Script.
3. Salvare e ricaricare il foglio.
4. Aggiornare le statistiche per una classe di prova. B13/B14 vengono aggiunte senza cancellare B2:B12. Non è necessario ripristinare Config.
5. Selezionare B13 e, ove applicabile, B14. Rigenerare ogni classe con il comando 4 per migrare i report.
6. Verificare K:P, J nascosta, le nuove colonne Dettaglio_Mancanti e confrontare i lavori con Classroom.
7. Creare bozze usando dati dimostrativi e destinatari autorizzati. Richiamare la procedura e verificare che per le stesse attività non si creino duplicati.
8. Verificare e gestire le bozze o email delle versioni precedenti: il registro parte vuoto e **non ricostruisce le notifiche già avvenute**. Una bozza registrata dal nuovo codice va controllata e inviata da Gmail, senza richiedere un invio diretto duplicato.

I fogli storici di altri corsi vengono conservati quando il formato Dettaglio_Mancanti è riconosciuto; devono comunque essere rigenerati prima di usare le funzioni email. I report non riconosciuti richiedono un backup e una verifica manuale.

## 3. Test

Dalla radice del progetto, con Node.js:

```bash
node --check < code.gs
node tests/email-id.test.cjs
```

Inclusi 30 test con servizi Google simulati e dati fittizi, tra cui classificazione scadenze a mezzanotte, allegati, omonimi, deduplicazione tra modalità, errore Gmail, concorrenza, migrazione e conservazione del registro nella pulizia. È incluso anche .github/workflows/tests.yml: se GitHub Actions è abilitato, esegue questi controlli a ogni push, pull request o avvio manuale. Non sono necessari segreti o account Google; l’esecuzione remota è da verificare nel repository dopo il push.

## 4. Limiti e release

Non è stata scelta una nuova numerazione di release: le modifiche completano le attività del filone v1.1 e sono riportate nel changelog sotto Non pubblicato. Il resto della roadmap resta aperto. Non è stato eseguito il collaudo con Classroom e Gmail reali.

L'anti-duplicazione opera nel singolo documento e per le attività registrate dopo l'aggiornamento. Non è una garanzia esattamente-una-volta tra servizi diversi: il meccanismo evita retry automatici quando l'esito è incerto. Cancellare, alterare o copiare il registro può compromettere il controllo. Nessuna scadenza o stato viene verificato in tempo reale dopo la generazione del report; aggiornare immediatamente prima di creare notifiche.

Il pacchetto contiene versioni aggiornate di README, changelog, roadmap e docs basate su quelle prodotte in precedenza. Se sono state modificate nel proprio repository, integrare le differenze anziché sovrascrivere personalizzazioni. Licenze e manifest non richiedono modifiche per questo aggiornamento.
