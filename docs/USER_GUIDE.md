# 👩‍🏫 Manuale utente

[← Torna al README](../README.md) · [Configurazione](CONFIGURATION.md) · [Risoluzione dei problemi](TROUBLESHOOTING.md)

## 1. Il menu Classroom Statistiche

Aprendo il foglio collegato allo script, il menu personalizzato consente di gestire la procedura.

![Menu Classroom Statistiche](../screenshots/menu.png)

| Voce del menu | Che cosa fa |
|---|---|
| 1. Inizializza / Ripristina foglio Config | Crea o ripristina la configurazione iniziale. |
| 2. Aggiorna elenco classi attive | Recupera i corsi attivi visibili all'account. |
| 3. Carica argomenti (Topics) della classe | Aggiorna i topic relativi alla classe selezionata. |
| 4. Aggiorna statistiche classe | Ricrea il report e aggiorna le consegne da regolarizzare della classe scelta. |
| 5. Crea bozze Gmail (sotto soglia) | Prepara email individuali senza inviarle. |
| 6. Invia email dirette (sotto soglia) | Verifica la quota e richiede conferma prima di inviare. |
| 7. Cancella tutti i fogli (mantiene Config) | Elimina i fogli diversi da Config dopo conferma. |

## 2. Generare le statistiche

1. Scegliere la classe in Config!B2.
2. Caricare gli argomenti della classe.
3. Impostare filtri e date, se necessari (vedere [Configurazione](CONFIGURATION.md)).
4. Selezionare **4. Aggiorna statistiche classe**.
5. Verificare il nome della classe, l'ora di aggiornamento e i filtri indicati nella prima riga del report.

Ripetere per ogni classe. Lo script aggiorna una classe per volta e conserva i report delle altre classi. L'aggiornamento della stessa classe sostituisce il suo report precedente; non viene mantenuto uno storico automatico.

## 3. Leggere la dashboard

![Dashboard](../screenshots/dashboard.png)

| Colonna | Indicatore | Significato nel codice |
|---|---|---|
| A | Studente | Nome visualizzato, normalmente cognome e nome. |
| B | Totale Lavori | Numero di record di consegna restituiti dall'API per lo studente, relativi ai lavori filtrati. |
| C | Totale Consegnato | Consegne riconosciute come complete secondo le regole dello script, incluse quelle in ritardo. |
| D | No Allegato | Compiti ASSIGNMENT consegnati, restituiti o modificati dopo la consegna, senza allegati rilevati. |
| E | Totale da Consegnare | Record in stato CREATED o NEW. |
| F | Totale Ritirati | Record in stato RECLAIMED_BY_STUDENT. |
| G | Perc.da Consegnare | E / B × 100, se B > 0. |
| H | Perc. Consegnato | C / B × 100, se B > 0. |
| I | Consegnati in Ritardo | Sottoinsieme delle consegne complete contrassegnate come late. |

Le percentuali per studente sono arrotondate a due decimali. Esempio: con 10 record, 6 consegne complete, 1 senza allegato, 2 da consegnare e 1 ritirato, i due indicatori sono rispettivamente 20% da consegnare e 60% consegnato. Gli altri stati non sono incorporati nella percentuale da consegnare.

La riga riepilogativa mostra le medie per studente (non una percentuale globale ponderata) e il totale dei ritardi. Il grafico a barre rappresenta i quattro stati principali; la colonna I non è una categoria aggiuntiva perché i ritardi sono già compresi nelle consegne complete.

## 4. Analisi per compito

![Analisi consegne](../screenshots/analisi-compiti.png)

La tabella, sotto il grafico, contiene:

- Puntuali: consegne complete non contrassegnate come tardive.
- In ritardo: consegne complete contrassegnate come tardive.
- Ancora da cons.: somma dei record non consegnati, ritirati e senza allegato.
- Consegnati tot.: somma delle consegne puntuali e tardive.
- % alla scad.: per attività con scadenza superata, puntuali / (puntuali + tardivi + ancora da cons.) × 100.

La diagnosi segue regole semplici: attività senza scadenza, aperta, regolare (almeno 80% puntuali), in linea oppure anomalia se la percentuale è oltre 20 punti percentuali sotto la media delle attività scadute. Il confronto con la media ha precedenza sul criterio dell'80%.

> [!NOTE]
> Gli indicatori descrivono lo stato dei dati, non il rendimento scolastico complessivo. Non sono voti. La diagnosi è un segnale descrittivo, non una valutazione automatica della qualità della didattica.

## 5. Consultare Dettaglio_Mancanti

Il foglio centralizzato mostra le attività da regolarizzare delle classi già elaborate: classe, ID del corso, studente, email, ID studente, stato, compito, argomento, scadenza e link a Classroom.

Usare il filtro del foglio per individuare una classe o uno studente e aprire i link per controllare il lavoro originale.

## 6. Preparare i promemoria

![Esempio di promemoria](../screenshots/email.png)

1. Aggiornare le statistiche e controllare il periodo.
2. Scegliere la soglia e il contenuto email in Config.
3. Aprire la scheda della classe corretta (il foglio attivo può avere precedenza rispetto a Config).
4. Eseguire **5. Crea bozze Gmail (sotto soglia)**.
5. Aprire la cartella Bozze in Gmail.
6. Verificare indirizzi, dati, compiti, scadenze e messaggio prima di qualsiasi invio.

L'invio diretto richiede conferma e verifica la quota residua. Un errore su un destinatario viene segnalato nel riepilogo. La ripetizione del comando può produrre bozze o invii duplicati.

## 7. Limiti da considerare prima delle comunicazioni

- Un lavoro non consegnato può non essere ancora scaduto.
- Un ASSIGNMENT senza allegati può essere legittimamente completo se non prevedeva allegati.
- Il codice email aggrega le righe per nome visualizzato e non per ID; in presenza di omonimie non usare l'invio diretto. Verificare manualmente ogni destinatario.
- Le email non sono sempre accessibili all'account. Gli studenti per i quali l'indirizzo non è disponibile vengono saltati.
- I report non si aggiornano in tempo reale. Se non risultano lavori per i filtri scelti, il precedente report può restare presente: controllare sempre la data di aggiornamento.

## 8. Pulizia e protezione dei dati

Il comando 7, dopo conferma, elimina definitivamente tutti gli altri fogli, compresi eventuali fogli creati manualmente. Non usarlo su un documento che contiene altri dati importanti. Il foglio Config viene mantenuto; se manca, viene conservato un nuovo foglio vuoto.

Le bozze e le email già create in Gmail non vengono eliminate da questo comando. Consultare [Privacy](PRIVACY.md) per la gestione dei dati.
