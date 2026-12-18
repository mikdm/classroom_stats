# 🔒 Privacy e protezione dei dati

[← Torna al README](../README.md) · [Manuale utente](USER_GUIDE.md) · [Risoluzione dei problemi](TROUBLESHOOTING.md)

Google Classroom Statistics elabora dati di contesto scolastico. Questa pagina descrive ciò che il codice documentato fa e le misure operative consigliate. Non costituisce un'informativa legale completa né una certificazione di conformità al GDPR.

## 1. Dati trattati e finalità

| Dato | Finalità nel progetto |
|---|---|
| Nomi di classi e ID dei corsi | Identificare i report e collegare le informazioni al corso corretto |
| Nome, cognome, ID identificativi ed email degli studenti | Elaborare statistiche individuali e predisporre promemoria |
| Titoli, argomenti, scadenze e date di creazione dei lavori | Applicare filtri e presentare le attività nei report |
| Stati di consegna e flag late | Calcolare metriche di avanzamento e puntualità |
| Informazioni sugli allegati | Verificare la presenza di allegati nelle consegne di tipo ASSIGNMENT |
| Collegamenti alle attività e alle consegne | Permettere la verifica dei lavori su Classroom |
| Contenuto dei promemoria | Inviare o preparare comunicazioni didattiche individuali |

Il codice richiede attraverso le API le informazioni sugli allegati solo se almeno un compito nella richiesta ne richiede la verifica; utilizza la presenza o assenza di elementi nell'array; non esegue esplicitamente download dei file allegati. Non richiede campi relativi ai voti e non modifica i voti o gli stati di consegna.

## 2. Flusso e conservazione

I dati vengono acquisiti da Classroom e aggregati in memoria nello script. I report vengono scritti nel foglio Google Sheets. La scheda classe contiene i nomi, le statistiche e gli ID studente nella colonna tecnica J nascosta; Dettaglio_Mancanti contiene anche indirizzi email e identificativi. Nascondere una colonna non costituisce un controllo di accesso; continuare a limitare la condivisione del foglio.

Le comunicazioni rimangono in Gmail come bozze o email inviate. Registro_Notifiche conserva la chiave composta dagli ID di corso, studente e compito, la modalità, lo stato e un timestamp UTC: non registra il corpo dell'email né l'indirizzo. Gli identificativi sono comunque dati da proteggere. I log di esecuzione e i riepiloghi possono contenere dati relativi agli errori di elaborazione o invio.

Il codice originale non contiene un invio intenzionale dei dati verso un server esterno personalizzato o un database di terze parti. Ciò non elimina il trattamento dei dati nei servizi Google, i backup, la cronologia delle versioni o i trattamenti connessi all'account Workspace.

Non è implementata una cancellazione automatica dopo un periodo prestabilito. La rigenerazione di un report sostituisce i risultati della classe, ma non equivale a una cancellazione garantita di ogni copia o versione storica.

## 3. Responsabilità e autorizzazioni

L'istituto e chi utilizza il software devono verificare, nell'ambito delle rispettive responsabilità, le autorizzazioni, le istruzioni interne, le finalità e la base giuridica del trattamento, l'adeguatezza delle misure di sicurezza e l'informazione agli interessati.

Coordinarsi con il referente privacy o il responsabile della protezione dei dati (RPD/DPO), ove previsto. L'uso di un account docente e il consenso tecnico agli scope Google non sono da soli una base giuridica per ogni trattamento.

Rispettare i principi di limitazione delle finalità, minimizzazione, accuratezza, conservazione limitata e integrità/riservatezza. I tempi di conservazione devono essere stabiliti e applicati secondo le regole dell'istituto.

## 4. Misure operative consigliate

- Usare un documento dedicato e account autorizzati dall'istituto.
- Condividere il foglio soltanto con utenti legittimati; controllare periodicamente gli accessi.
- Non attivare condivisione pubblica o pubblicazione sul web del file che contiene dati degli studenti.
- Non inserire dati reali in un repository GitHub pubblico, issue, pull request, screenshot o log.
- Preferire dati fittizi per i test e per le immagini del progetto.
- Se si pubblicano esempi, rimuovere tutti gli elementi che consentono l'identificazione, non soltanto il nome. Controllare anche link, note e metadati.
- Limitare classi e periodi analizzati a quanto necessario per la finalità didattica.
- Non includere dati personali non necessari nelle email.

## 5. Comunicazioni agli studenti

Le email sono individuali. Dalla v1.1.0 il dettaglio dei lavori è collegato usando gli ID del corso e dello studente e gli indirizzi sono verificati nella lista corrente di Classroom. Il codice blocca report senza ID validi o incoerenti e salta destinatari non verificabili o associati a indirizzi condivisi. Ciò riduce il rischio di collisioni per omonimia, senza sostituire i controlli manuali prima dell'invio.

Prima di comunicazioni reali:

1. Aggiornare il report e verificare il corso, il periodo e la soglia.
2. Verificare gli ID e confrontare i dati con Classroom.
3. Creare le bozze e controllare manualmente tutti i destinatari e i contenuti.
4. Non inviare se l'identificazione è incerta, se i dati sono obsoleti o se la comunicazione non è autorizzata.
5. Se si verifica un invio errato, seguire subito le procedure di segnalazione interne dell'istituto.

Le statistiche non sono voti. Valutarle con giudizio professionale; non utilizzarle come unica base di decisioni rilevanti sugli studenti.

## 6. Rimozione dei dati e gestione del repository

La voce di menu di pulizia elimina i fogli del report dopo conferma ma conserva Config e Registro_Notifiche per impedire duplicati. Non cancella automaticamente email, bozze, copie esportate, cronologia o altre copie. Definire con l'istituto una politica di conservazione e rimozione anche per il registro: una rimozione può ridurre la protezione dai duplicati. Per la rimozione effettiva seguire le procedure dell'istituto e dei servizi Google.

### Prima di un commit pubblico

- [ ] Screenshot anonimi o fittizi.
- [ ] Nessun file con elenchi studenti, indirizzi o link riservati.
- [ ] Nessuna credenziale, token OAuth o configurazione locale riservata.
- [ ] Nessuna esportazione, PDF o CSV con dati reali.
- [ ] Controllo di `git status` e diff prima del commit.

Il file .gitignore aiuta a prevenire il caricamento accidentale di percorsi esclusi, ma non è una misura di sicurezza per dati già tracciati da Git o già pubblicati.

## 7. Riferimenti

- [Regolamento (UE) 2016/679, art. 5 e altri articoli pertinenti](https://eur-lex.europa.eu/legal-content/IT/TXT/?uri=CELEX%3A32016R0679)
- [Garante per la protezione dei dati personali — Scuola](https://www.garanteprivacy.it/temi/scuola)
- [Autorizzazioni Apps Script](https://developers.google.com/apps-script/guides/services/authorization)

Valutare insieme all'istituto le ulteriori misure necessarie prima dell'utilizzo con dati reali.

L'aggiornamento delle prestazioni non introduce cache persistenti dei dati Classroom o nuovi permessi. I contatori diagnostici aggiunti sono aggregati e non contengono nomi, ID o indirizzi degli studenti. I log di errore preesistenti restano soggetti alle cautele sopra indicate.
