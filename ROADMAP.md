# 🗺️ Project Roadmap

[← Torna al README](README.md) · [Changelog](CHANGELOG.md)

## ✅ v1.0.0 — Versione iniziale

- [x] Supporto multi-classe
- [x] Dashboard statistiche per classe
- [x] Filtri avanzati per argomento e periodo
- [x] Analisi delle consegne per studente
- [x] Analisi delle consegne per compito
- [x] Report delle consegne mancanti
- [x] Integrazione Gmail
- [x] Menu personalizzato

## 🔧 v1.1.0 — Affidabilità

- [x] Identificazione degli studenti tramite ID univoco
  - Associazione dei report, delle consegne e delle email tramite ID.
  - Verifica degli indirizzi tramite l'elenco attuale di Classroom.
  - Blocco dei report privi di ID validi o incoerenti.
- [x] Distinzione tra compiti mancanti e non ancora scaduti
  - Separazione dei lavori aperti, scaduti e senza scadenza certa; soglia sui soli scaduti.
- [x] Controllo configurabile delle consegne senza allegato
  - Config!B13/B14: NO, SI e SOLO ELENCATI.
- [x] Prevenzione degli invii email duplicati
  - Registro persistente per compito, lock e gestione degli esiti incerti.
- [x] Introduzione di test automatici
  - [x] 30 test locali su associazione ID, classificazione scadenze, allegati, anti-duplicati, migrazione, scrittura report e flusso email.
  - [x] Configurazione del workflow GitHub Actions (esecuzione remota da verificare dopo il push).
  - [ ] Estensione della copertura alle restanti funzionalità e casi di integrazione.
  - [ ] Collaudo nell'ambiente Classroom reale.

## ⚡ v1.2.0 — Performance (versione proposta)

- [x] Ottimizzazione delle chiamate API
  - [x] Scelta automatica tra recupero complessivo e mirato dei soli compiti filtrati.
  - [x] Proiezione dei campi in base alle regole sugli allegati.
  - [x] Nessuna nuova richiesta per i destinatari quando non ci sono promemoria nuovi.
  - [x] Lettura in blocco di Config ed eliminazione delle riscritture inutili.
  - [x] Diagnostica: richieste, pagine, retry, record ricevuti e durata.
  - [x] Suite estesa a 40 test locali; confronto simulato fra le strategie.
  - [ ] Benchmark su classi reali e verifica di GitHub Actions dopo il push.

## 🩹 Correzione Config — v1.2.1 proposta (oppure inclusa nella v1.2.0)

- [x] Ricostruzione sicura dei menu a tendina dopo il ripristino di Config
- [x] Convalida diretta per elenchi fino a 100 opzioni e fallback a intervallo per liste più lunghe
- [x] Test automatici di ripristino, selezioni e cache (5 nuovi; totale 45)
- [ ] Verifica del comportamento nell'interfaccia Google Sheets reale

## 🛠️ Evoluzioni tecniche (versione da definire)

- [ ] Suddivisione del codice in moduli
  - [ ] Generazione automatica di un file code.gs unico per l'utente finale.
  - [ ] Build verificabile in Visual Studio Code e GitHub Actions.

## 📊 Advanced Analytics (versione da definire)

- [ ] Dashboard generale multi-classe
- [ ] Aggiornamento programmato delle statistiche
- [ ] Storico delle consegne
- [ ] Grafici temporali
- [ ] Confronto delle prestazioni tra classi
- [x] Registro tecnico delle notifiche (realizzato in v1.1; base per analisi future)

## 🚀 v2.0.0 — Evolution

- [ ] Interfaccia web dedicata
- [ ] Dashboard individuale per studente
- [ ] Esportazione automatica dei report in PDF
- [ ] Sistema avanzato di rilevamento delle criticità
- [ ] Report periodici personalizzati
- [ ] Supporto multilingua

---

> La roadmap rappresenta la direzione futura del progetto.
> Le funzionalità e le priorità potranno variare nel tempo.
> Le voci spuntate indicano funzionalità implementate; la pubblicazione
> di ciascuna nuova versione resta subordinata al collaudo nel proprio ambiente.
