# Aggiornamento Performance — proposta v1.2.0

## Installazione

Questo archivio contiene i file aggiornati del repository, basati sull'ultima versione affidabilità consegnata (v1.1). Non è un repository Git completo. Conservare LICENSE, LICENSE-EN.txt, appsscript.json, .gitignore, screenshots e la cartella .git esistenti: non devono essere cancellati o sostituiti.

1. Estrarre in una cartella temporanea e confrontare eventuali personalizzazioni locali (in particolare README, roadmap, changelog e workflow).
2. Copiare i file aggiornati nella cartella del repository classroom_stats. Non modificare la cronologia o i tag esistenti.
3. Da VS Code eseguire `node tests/email-id.test.cjs`. Atteso: 40 test superati.
4. Copiare code.gs anche in Google Apps Script, salvare e aggiornare una classe di prova con la voce 4. Verificare i report. Non ripristinare Config e non cancellare Registro_Notifiche.
5. Se tutto funziona, eseguire i comandi Git indicati sotto e controllare la sezione Actions.
6. Dopo il collaudo, finalizzare il changelog con la data effettiva, eventualmente committare e fare push, quindi creare il tag della nuova versione. Il codice non crea tag automaticamente.

```powershell
cd "D:\GoogleDrive\Github\classroom_stats"
git status
node tests/email-id.test.cjs
git add .
git commit -m "perf: optimize Classroom API requests and add performance diagnostics"
git push
```

Pubblicazione solo dopo il collaudo e verifica che v1.2.0 non esista già:

```powershell
git tag -a v1.2.0 -m "API Performance Update"
git push origin v1.2.0
```

## Misure e compatibilità

Il benchmark simulato confronta 10 e 2 richieste di consegna, 1.000 e 50 record ricevuti, con gli stessi risultati delle statistiche e del dettaglio. Nessun vantaggio temporale reale viene garantito: la modalità mirata si attiva quando una stima delle pagine indica un vantaggio. Non vengono utilizzate cache persistenti di dati Classroom. I controlli delle notifiche restano attivi.

L'aggiornamento mantiene un solo file Apps Script, lo stesso manifest, il menu, Config e Registro_Notifiche. La modularizzazione resta in roadmap. Il numero della versione v1.2.0 è proposto per questo intervento; le future analisi avanzate rimangono pianificate senza un numero fissato.
