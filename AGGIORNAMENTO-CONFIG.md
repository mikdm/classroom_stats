# Correzione del menu a tendina Config

Il comportamento segnalato è compatibile con una convalida che conserva il riferimento al vecchio intervallo Y/Z quando viene inizializzato il foglio esistente. Non è stato possibile riprodurre il comportamento nell'interfaccia di Google Sheets reale.

Il codice aggiornato rimuove esplicitamente le convalide prima di ripristinare i dati. Durante l'aggiornamento delle liste elimina la vecchia regola prima di modificare la cache, imposta e verifica la selezione e ricrea la convalida. Per elenchi fino a 100 opzioni usa una lista diretta, senza dipendenza dal vecchio intervallo; conserva la modalità da intervallo per le liste più lunghe.

## Installazione e collaudo

- Copiare code.gs nel progetto Apps Script, salvare e riaprire il foglio. Provare prima la sola voce 2.
- Per provare il vero ripristino, annotare o copiare le impostazioni personali di Config (la voce 1 le azzera) oppure usare una copia del foglio di lavoro.
- Eseguire la voce 1, poi 2, selezionare un corso, eseguire 3. Ripetere sullo stesso foglio Config, senza eliminarlo.
- Non cancellare Registro_Notifiche o i report.

## Repository

Questo pacchetto contiene la versione Performance con la correzione Config, basata sull'ultima copia consegnata, non sulla cronologia GitHub effettiva. Confrontare eventuali modifiche locali a README, roadmap e changelog prima di sostituirli. Non sostituire .git, manifest, screenshot o licenze. Eseguire:

```powershell
node tests/email-id.test.cjs
node tests/config-dropdown.test.cjs
git status
git add .
git commit -m "fix: rebuild Config dropdown validation safely"
git push
```

45 test locali con servizi simulati. Se v1.2.0 è già pubblicata, questa è una proposta di v1.2.1. Se non è pubblicata, includere il fix nella v1.2.0 anziché creare due release. Prima del tag, aggiornare il changelog e verificare GitHub Actions e il comportamento reale.
