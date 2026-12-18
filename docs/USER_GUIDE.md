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
| 7. Cancella report (mantiene Config e Registro) | Elimina i fogli confermati diversi da Config e Registro_Notifiche. |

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
| D | No Allegato | Compiti ASSIGNMENT consegnati, restituiti o modificati dopo la consegna, senza allegati rilevati e per cui è attivo il controllo in B13/B14. |
| E | Totale da Consegnare | Record in stato CREATED o NEW. |
| F | Totale Ritirati | Record in stato RECLAIMED_BY_STUDENT. |
| G | Perc.da Consegnare | E / B × 100, se B > 0. |
| H | Perc. Consegnato | C / B × 100, se B > 0. |
| I | Consegnati in Ritardo | Sottoinsieme delle consegne complete contrassegnate come late. |
| J (nascosta) | ID Studente | Identificativo univoco in formato testuale, utilizzato per associare report, lavori e destinatario. |

La colonna J è inclusa nel filtro A:P. Ordinare tramite questo filtro o l'intero intervallo, non solo A:I.

| Colonna | Indicatore |
|---|---|
| K | Scaduti da reg.: non consegnati, ritirati o senza allegato obbligatorio, con termine superato |
| L | Aperti da reg.: stessi stati, con scadenza futura |
| M | Senza scad. da reg.: stessi stati, senza una scadenza certa |
| N | Totale record relativi a lavori scaduti |
| O | Consegne riconosciute complete fra i lavori scaduti |
| P | O / N × 100; vuoto se N=0. È questo il valore usato dalla soglia email. |

Esempio: 5 compiti scaduti, di cui 4 consegnati, e 5 compiti ancora aperti non consegnati danno 40% di consegna complessiva, ma 80% sui soli scaduti. Le attività future non riducono la soglia dei promemoria.

Le percentuali per studente sono arrotondate a due decimali. Esempio: con 10 record, 6 consegne complete, 1 senza allegato, 2 da consegnare e 1 ritirato, i due indicatori sono rispettivamente 20% da consegnare e 60% consegnato. Gli altri stati non sono incorporati nella percentuale da consegnare.

La riga riepilogativa A:I mostra le medie per studente (non una percentuale globale ponderata) e il totale dei ritardi. K:O mostra i totali della classe e P la media delle percentuali scaduti (escludendo gli studenti che non hanno lavori scaduti). Il grafico a barre rappresenta i quattro stati principali; la colonna I non è una categoria aggiuntiva perché i ritardi sono già compresi nelle consegne complete.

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

Il foglio centralizzato mostra 14 colonne: classe, ID corso, studente, email, ID studente, stato, compito, argomento, scadenza, link, ID compito, stato scadenza, scadenza UTC, ID report. Filtrare lo Stato Scadenza per distinguere Scaduto, Non scaduto e Senza scadenza certa.

Usare il filtro del foglio per individuare una classe o uno studente e aprire i link per controllare il lavoro originale.

## 6. Preparare i promemoria

![Esempio di promemoria](../screenshots/email.png)

1. Aggiornare le statistiche e controllare il periodo.
2. Scegliere la soglia e il contenuto email in Config.
3. Aprire la scheda della classe corretta (il foglio attivo può avere precedenza rispetto a Config).
4. Eseguire **5. Crea bozze Gmail (sotto soglia)**.
5. Aprire la cartella Bozze in Gmail.
6. Verificare indirizzi, dati, compiti, scadenze e messaggio prima di qualsiasi invio.

L'invio diretto richiede conferma e verifica la quota. Il registro blocca attività già prenotate o registrate per lo stesso corso/studente/compito, anche se si passa da BOZZA a INVIO. Le notifiche successive contengono solo nuovi compiti scaduti eleggibili.

## 7. Limiti da considerare prima delle comunicazioni

- I lavori non scaduti e senza scadenza certa restano visibili nel report ma non entrano nella soglia dei promemoria.
- Il controllo degli allegati è configurabile in B13/B14. Verificare il requisito effettivo del compito.
- Le email sono associate tramite ID, non tramite nome, e l'indirizzo viene verificato nell'elenco studenti attuale di Classroom. Gli indirizzi assenti, non validi o condivisi da più ID vengono esclusi. Controllare comunque manualmente le bozze, i destinatari e i contenuti.
- Le schede precedenti senza la colonna J o senza dati coerenti vengono bloccate: aggiornare tutte le classi con la nuova versione prima di usare le funzioni email.
- I report non si aggiornano in tempo reale. Se non risultano lavori per i filtri scelti, il precedente report può restare presente: controllare sempre la data di aggiornamento.

## 8. Pulizia e protezione dei dati

Il comando 7, dopo conferma, elimina definitivamente i fogli confermati, compresi eventuali fogli creati manualmente, ma conserva Config e Registro_Notifiche. Non usarlo su un documento che contiene altri dati importanti.

Le bozze e le email già create in Gmail non vengono eliminate da questo comando. Consultare [Privacy](PRIVACY.md) per la gestione dei dati.

## 9. Registro delle notifiche

Il foglio Registro_Notifiche viene creato alla prima notifica. Per ciascuna attività viene conservata una chiave composta da ID corso, studente e compito, modalità, stato e data UTC. Non contiene il corpo dell'email o l'indirizzo destinatario.

| Stato | Significato |
|---|---|
| IN_CORSO | Prenotazione registrata prima di una chiamata Gmail; se permane, l'esito è da verificare. |
| BOZZA_CREATA | La creazione della bozza è terminata senza errori. |
| INVIATA | La chiamata di invio è terminata senza errori; non prova l'effettiva consegna. |
| DA_VERIFICARE | La chiamata Gmail ha generato un errore, il cui esito può essere incerto. |

Tutti questi stati impediscono una nuova notifica per la stessa attività. Se hai creato una bozza, apri e invia quella bozza in Gmail: il menu non creerà o invierà una seconda copia. Per esiti incerti verificare manualmente Gmail e il registro; non eliminare righe per forzare un reinvio senza accertamenti.

La protezione vale nel documento e per le attività registrate dalla nuova versione. Copie di altri documenti, registri alterati, azioni Gmail manuali e notifiche anteriori alla migrazione non sono automaticamente riconciliati.

## Diagnostica delle prestazioni

Al completamento della voce 4 compare un riepilogo con richieste Classroom (incluse ripetizioni), retry, pagine, consegne ricevute, strategia MIRATA o COMPLESSIVA e durata in secondi. Non occorre scegliere la strategia manualmente. Le statistiche e le notifiche mantengono le stesse regole.
