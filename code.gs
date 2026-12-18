/**
 * STATISTICHE GOOGLE CLASSROOM - VERSIONE COMPLETA MULTI-CLASSE
 * Richiede il servizio avanzato: Google Classroom API (v1)
 */

const CONFIG_SHEET_NAME = 'Config';
const MISSING_SHEET_NAME = 'Dettaglio_Mancanti';
const META_COURSE_ID_KEY = 'classroomCourseId';

const COL_LISTA_CLASSI = 25;    // Colonna Y (nascosta) sul foglio Config
const COL_LISTA_ARGOMENTI = 26; // Colonna Z (nascosta) sul foglio Config

const CONFIG_CELLS = {
  CLASSE: 'B2',
  ARGOMENTO_INCLUDI: 'B3',
  ARGOMENTI_ESCLUDI: 'B4',
  CAMPO_DATA: 'B5',
  DATA_INIZIO: 'B6',
  DATA_FINE: 'B7',
  INCLUDI_SENZA_SCADENZA: 'B8',
  SOGLIA_EMAIL: 'B9',
  INCLUDI_RITIRATI_NO_ALLEGATO: 'B10',
  OGGETTO_EMAIL: 'B11',
  FIRMA_EMAIL: 'B12'
};

const LABEL_TUTTI = 'TUTTI';
const LABEL_SENZA_ARGOMENTO = '[Senza argomento]';
const LABEL_CAMPO_SCADENZA = 'Scadenza (dueDate)';
const LABEL_CAMPO_CREAZIONE = 'Data creazione (creationTime)';

// ============================================================================# 🗺️ Project Roadmap

## ✅ v1.0.0 — Versione iniziale

- [x] Supporto multi-classe
- [x] Dashboard statistiche per classe
- [x] Filtri avanzati per argomento e periodo
- [x] Analisi delle consegne per studente
- [x] Analisi delle consegne per compito
- [x] Report delle consegne mancanti
- [x] Integrazione Gmail
- [x] Menu personalizzato

## 🔧 v1.1.0 — Affidabilità e ottimizzazione

- [ ] Identificazione degli studenti tramite ID univoco
- [ ] Distinzione tra compiti mancanti e non ancora scaduti
- [ ] Controllo configurabile delle consegne senza allegato
- [ ] Prevenzione degli invii email duplicati
- [ ] Ottimizzazione delle chiamate API
- [ ] Suddivisione del codice in moduli
- [ ] Introduzione di test automatici

## 📊 v1.2.0 — Advanced Analytics

- [ ] Dashboard generale multi-classe
- [ ] Aggiornamento programmato delle statistiche
- [ ] Storico delle consegne
- [ ] Grafici temporali
- [ ] Confronto delle prestazioni tra classi
- [ ] Registro delle notifiche inviate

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
// 1. MENU PERSONALIZZATO
// ============================================================================

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Classroom Statistiche')
    .addItem('1. Inizializza / Ripristina foglio Config', 'inizializzaConfig')
    .addItem('2. Aggiorna elenco classi attive', 'aggiornaElencoClassi')
    .addItem('3. Carica argomenti (Topics) della classe', 'caricaArgomentiClasse')
    .addSeparator()
    .addItem('4. Aggiorna statistiche classe', 'generaStatisticheClasse')
    .addSeparator()
    .addItem('5. Crea bozze Gmail (sotto soglia)', 'creaBozzeEmailSottoSoglia')
    .addItem('6. Invia email dirette (sotto soglia)', 'inviaEmailSottoSoglia')
    .addSeparator()
    .addItem('7. Cancella tutti i fogli (mantiene Config)', 'cancellaTuttiIFogli')
    .addToUi();
}

// ============================================================================
// 2. GESTIONE FOGLIO CONFIG, CLASSI E ARGOMENTI
// ============================================================================

function inizializzaConfig() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(CONFIG_SHEET_NAME, 0);
  } else {
    sheet.getDataRange().breakApart();
    sheet.clear();
    sheet.clearFormats();
  }

  const righe = [
    ['PARAMETRO', 'VALORE', 'DESCRIZIONE / NOTE'],
    ['Classe selezionata', '', 'Usa "2. Aggiorna elenco classi attive" per il menu a tendina (puoi anche incollare direttamente l\'ID numerico).'],
    ['Filtro Argomento (Includi)', LABEL_TUTTI, 'Usa "3. Carica argomenti (Topics)" dopo aver scelto la classe. "TUTTI" = nessun filtro.'],
    ['Argomenti da Escludere', '', 'Nomi esatti di argomenti separati da virgola (es. Facoltativi, Recupero).'],
    ['Campo Data per Filtro Periodo', LABEL_CAMPO_SCADENZA, 'Scegli su quale data applicare il filtro "dal / al" (dueDate o creationTime).'],
    ['Data Inizio (dal)', '', 'Formato gg/mm/aaaa. Lascia vuoto per nessun limite iniziale.'],
    ['Data Fine (al)', '', 'Formato gg/mm/aaaa. Lascia vuoto per nessun limite finale.'],
    ['Includi lavori senza scadenza', 'SI', 'Solo se filtri per "Scadenza (dueDate)" con almeno una data impostata.'],
    ['Soglia Email (%)', 50, 'Alert inviati/preparati agli studenti con Perc. Consegnato strettamente inferiore a questo valore.'],
    ['Includi in email: Ritirati / No Allegato', 'SI', 'Se SI, l\'elenco email include anche lavori ritirati o consegnati senza allegato.'],
    ['Oggetto Email', 'Promemoria consegne mancanti - {{CORSO}}', 'Segnaposto supportato: {{CORSO}}'],
    ['Firma Docente (Email)', '', 'Es. Prof. Mario Rossi (facoltativo).']
  ];

  sheet.getRange(1, 1, righe.length, 3).setValues(righe);

  sheet.getRange('A1:C1')
    .setFontWeight('bold')
    .setBackground('#1F4E78')
    .setFontColor('#FFFFFF');
  sheet.getRange('A2:A12').setFontWeight('bold').setBackground('#F3F6FA');
  sheet.getRange('B2:B12').setBackground('#FFFDF0').setBorder(true, true, true, true, true, true, '#CBD5E1', SpreadsheetApp.BorderStyle.SOLID);
  sheet.getRange('C2:C12').setFontColor('#475569').setWrap(true);

  impostaValidazioneLista_(sheet.getRange(CONFIG_CELLS.ARGOMENTO_INCLUDI), [LABEL_TUTTI, LABEL_SENZA_ARGOMENTO], true);
  impostaValidazioneLista_(sheet.getRange(CONFIG_CELLS.CAMPO_DATA), [LABEL_CAMPO_SCADENZA, LABEL_CAMPO_CREAZIONE], false);
  impostaValidazioneLista_(sheet.getRange(CONFIG_CELLS.INCLUDI_SENZA_SCADENZA), ['SI', 'NO'], false);
  impostaValidazioneLista_(sheet.getRange(CONFIG_CELLS.INCLUDI_RITIRATI_NO_ALLEGATO), ['SI', 'NO'], false);

  sheet.getRange(CONFIG_CELLS.DATA_INIZIO).setNumberFormat('dd/MM/yyyy');
  sheet.getRange(CONFIG_CELLS.DATA_FINE).setNumberFormat('dd/MM/yyyy');
  sheet.getRange(CONFIG_CELLS.SOGLIA_EMAIL).setNumberFormat('0.##');

  sheet.setColumnWidth(1, 270);
  sheet.setColumnWidth(2, 340);
  sheet.setColumnWidth(3, 470);
  sheet.setFrozenRows(1);

  ss.setActiveSheet(sheet);
  const foglio1Rimosso = rimuoviFoglio1SeVuoto_(ss);
  SpreadsheetApp.flush();

  notifica_(
    'Configurazione pronta',
    'Foglio "Config" inizializzato. Esegui ora "2. Aggiorna elenco classi attive".' +
      (foglio1Rimosso ? '\nRimosso automaticamente il foglio vuoto predefinito.' : '')
  );
}

function aggiornaElencoClassi() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateConfigSheet_();

  const corsi = fetchAllPages_(
    params => Classroom.Courses.list(params),
    'courses',
    {
      courseStates: ['ACTIVE'],
      pageSize: 100,
      fields: 'courses(id,name,section),nextPageToken'
    },
    'Elenco corsi attivi'
  );

  if (corsi.length === 0) {
    notifica_('Nessun corso', 'Non è stato trovato alcun corso attivo sul tuo account.');
    return;
  }

  corsi.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'it', { sensitivity: 'base' }));

  const opzioni = [...new Set(
    corsi.map(c => {
      const nome = pulisciEtichettaOpzione_(c.name);
      const sezione = pulisciEtichettaOpzione_(c.section);
      return `${nome}${sezione ? ' (' + sezione + ')' : ''} | ${String(c.id).trim()}`;
    }).filter(Boolean)
  )];

  const cellaClasse = sheet.getRange(CONFIG_CELLS.CLASSE);
  cellaClasse.setNumberFormat('@');
  const valoreCorrente = pulisciEtichettaOpzione_(cellaClasse.getDisplayValue());

  const rangeUsato = impostaValidazioneDaColonna_(
    sheet, cellaClasse, COL_LISTA_CLASSI, '_CLASSI_CACHE', opzioni, true
  );

  if (!valoreCorrente || !opzioni.includes(valoreCorrente)) {
    cellaClasse.setValue(opzioni[0]);
  } else {
    cellaClasse.setValue(valoreCorrente);
  }

  SpreadsheetApp.flush();
  ss.setActiveSheet(sheet);
  rimuoviFoglio1SeVuoto_(ss);
  sheet.setActiveSelection(CONFIG_CELLS.CLASSE);

  notifica_(
    'Classi aggiornate',
    `Trovate ${opzioni.length} classi attive (intervallo: ${sheet.getName()}!${rangeUsato}).\nUsa la freccia a destra in ${CONFIG_CELLS.CLASSE} del foglio "${CONFIG_SHEET_NAME}" per scegliere la classe.`
  );
}

function caricaArgomentiClasse() {
  const cfg = leggiConfig_();
  if (!cfg.courseId) {
    notifica_('Classe mancante', `Seleziona prima una classe nella cella ${CONFIG_CELLS.CLASSE} del foglio "${CONFIG_SHEET_NAME}".`);
    return;
  }

  const topics = fetchAllPages_(
    params => Classroom.Courses.Topics.list(cfg.courseId, params),
    'topic',
    {
      pageSize: 100,
      fields: 'topic(topicId,name),nextPageToken'
    },
    'Elenco argomenti (Topics)'
  );

  const nomiTopics = [...new Set(
    topics
      .map(t => pulisciEtichettaOpzione_(t.name))
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b, 'it', { sensitivity: 'base' }))
  )];

  const opzioni = [LABEL_TUTTI, LABEL_SENZA_ARGOMENTO].concat(nomiTopics);
  const cellaArg = cfg.sheet.getRange(CONFIG_CELLS.ARGOMENTO_INCLUDI);
  cellaArg.setNumberFormat('@');
  const corrente = pulisciEtichettaOpzione_(cellaArg.getDisplayValue());

  const rangeUsato = impostaValidazioneDaColonna_(
    cfg.sheet, cellaArg, COL_LISTA_ARGOMENTI, '_ARGOMENTI_CACHE', opzioni, true
  );

  if (!opzioni.includes(corrente)) {
    cellaArg.setValue(LABEL_TUTTI);
  } else {
    cellaArg.setValue(corrente);
  }

  SpreadsheetApp.flush();
  cfg.sheet.setActiveSelection(CONFIG_CELLS.ARGOMENTO_INCLUDI);

  notifica_(
    'Argomenti caricati',
    `Caricati ${nomiTopics.length} argomenti (intervallo: ${cfg.sheet.getName()}!${rangeUsato}).\nUsa la freccia a destra in ${CONFIG_CELLS.ARGOMENTO_INCLUDI} del foglio "${CONFIG_SHEET_NAME}".`
  );
}

// ============================================================================
// 3. ESTRAZIONE STATISTICHE (UNA SCHEDA PER CLASSE), GRAFICO E ANALISI COMPITI
// ============================================================================

function generaStatisticheClasse() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tz = ss.getSpreadsheetTimeZone() || 'Europe/Rome';
  const cfg = leggiConfig_();

  if (!cfg.courseId) {
    notifica_('Classe mancante', `Seleziona una classe nella cella ${CONFIG_CELLS.CLASSE} del foglio "Config".`);
    return;
  }

  if (cfg.dataInizioKey !== null && cfg.dataFineKey !== null && cfg.dataInizioKey > cfg.dataFineKey) {
    notifica_('Intervallo date non valido', 'La "Data Inizio (dal)" non può essere successiva alla "Data Fine (al)".');
    return;
  }

  const infoCorso = chiamataConRetry_(
    () => Classroom.Courses.get(cfg.courseId, { fields: 'id,name,section' }),
    'Dettagli corso'
  );
  const nomeCorsoCompleto = infoCorso.name + (infoCorso.section ? ` (${infoCorso.section})` : '');

  const rawStudenti = fetchAllPages_(
    params => Classroom.Courses.Students.list(cfg.courseId, params),
    'students',
    {
      pageSize: 100,
      fields: 'students(userId,profile(name(fullName,givenName,familyName),emailAddress)),nextPageToken'
    },
    'Elenco studenti'
  );

  if (rawStudenti.length === 0) {
    notifica_('Nessuno studente', `Nessuno studente trovato nel corso "${nomeCorsoCompleto}".`);
    return;
  }

  const mappaStudenti = {};
  const listaStudenti = [];

  rawStudenti.forEach(st => {
    const p = st.profile || {};
    const n = p.name || {};
    const cognome = String(n.familyName || '').trim();
    const nome = String(n.givenName || '').trim();
    const fullName = String(n.fullName || '').trim();

    const etichetta = (cognome && nome)
      ? `${cognome} ${nome}`.toUpperCase()
      : (fullName || `ID ${st.userId}`).toUpperCase();

    const record = {
      userId: String(st.userId),
      cognome: cognome || fullName || etichetta,
      nome: nome || '',
      etichetta: etichetta,
      email: String(p.emailAddress || '').trim(),
      totaleLavori: 0,
      consegnato: 0,
      noAllegato: 0,
      daConsegnare: 0,
      ritirati: 0,
      inRitardo: 0
    };

    mappaStudenti[record.userId] = record;
    listaStudenti.push(record);
  });

  listaStudenti.sort((a, b) => {
    const cmpCognome = a.cognome.localeCompare(b.cognome, 'it', { sensitivity: 'base' });
    if (cmpCognome !== 0) return cmpCognome;
    return a.nome.localeCompare(b.nome, 'it', { sensitivity: 'base' });
  });

  const rawTopics = fetchAllPages_(
    params => Classroom.Courses.Topics.list(cfg.courseId, params),
    'topic',
    {
      pageSize: 100,
      fields: 'topic(topicId,name),nextPageToken'
    },
    'Elenco argomenti'
  );
  const mappaTopicNome = {};
  rawTopics.forEach(t => {
    mappaTopicNome[t.topicId] = String(t.name || '').trim();
  });

  const rawCompiti = fetchAllPages_(
    params => Classroom.Courses.CourseWork.list(cfg.courseId, params),
    'courseWork',
    {
      courseWorkStates: ['PUBLISHED'],
      pageSize: 100,
      fields: 'courseWork(id,title,workType,topicId,dueDate,dueTime,creationTime,alternateLink),nextPageToken'
    },
    'Elenco lavori pubblicati'
  );

  const mappaCompiti = {};
  const compitiFiltrati = [];

  rawCompiti.forEach(cw => {
    const nomeArgomento = cw.topicId ? (mappaTopicNome[cw.topicId] || '') : '';
    const nomeArgNorm = nomeArgomento.toLowerCase();

    if (cfg.argomentoIncludi && cfg.argomentoIncludi !== LABEL_TUTTI) {
      if (cfg.argomentoIncludi === LABEL_SENZA_ARGOMENTO) {
        if (cw.topicId) return;
      } else {
        if (nomeArgNorm !== cfg.argomentoIncludi.toLowerCase()) return;
      }
    }

    if (cfg.argomentiEsclusi.length > 0 && nomeArgNorm && cfg.argomentiEsclusi.includes(nomeArgNorm)) {
      return;
    }

    if (cfg.dataInizioKey !== null || cfg.dataFineKey !== null) {
      let dataCompitoKey = null;

      if (cfg.campoData === LABEL_CAMPO_CREAZIONE) {
        if (cw.creationTime) {
          dataCompitoKey = dateToKey_(new Date(cw.creationTime), tz);
        }
      } else {
        if (cw.dueDate && cw.dueDate.year && cw.dueDate.month && cw.dueDate.day) {
          dataCompitoKey = cw.dueDate.year * 10000 + cw.dueDate.month * 100 + cw.dueDate.day;
        } else if (!cfg.includiSenzaScadenza) {
          return;
        }
      }

      if (dataCompitoKey !== null) {
        if (cfg.dataInizioKey !== null && dataCompitoKey < cfg.dataInizioKey) return;
        if (cfg.dataFineKey !== null && dataCompitoKey > cfg.dataFineKey) return;
      } else if (cfg.campoData === LABEL_CAMPO_CREAZIONE) {
        return;
      }
    }

    mappaCompiti[cw.id] = {
      id: cw.id,
      title: cw.title || 'Senza titolo',
      workType: cw.workType,
      topicName: nomeArgomento || 'Senza argomento',
      dueDateStr: formatDueDate_(cw.dueDate),
      dueTimestamp: getDeadlineTimestamp_(cw.dueDate, cw.dueTime),
      dueDateKey: (cw.dueDate && cw.dueDate.year && cw.dueDate.month && cw.dueDate.day)
        ? cw.dueDate.year * 10000 + cw.dueDate.month * 100 + cw.dueDate.day
        : 99999999,
      puntuali: 0,
      inRitardo: 0,
      daConsegnare: 0,
      ritirati: 0,
      noAllegato: 0,
      alternateLink: cw.alternateLink || ''
    };
    compitiFiltrati.push(mappaCompiti[cw.id]);
  });

  if (compitiFiltrati.length === 0) {
    notifica_('Nessun lavoro trovato', 'Con i filtri attuali non risulta alcun compito pubblicato. Verifica date e argomenti in "Config".');
    return;
  }

  const rawConsegne = fetchAllPages_(
    params => Classroom.Courses.CourseWork.StudentSubmissions.list(cfg.courseId, '-', params),
    'studentSubmissions',
    {
      pageSize: 100,
      fields: 'studentSubmissions(courseWorkId,userId,state,late,assignmentSubmission(attachments),alternateLink),nextPageToken'
    },
    'Consegne studenti'
  );

  const dettaglioMancantiClasse = [];

  rawConsegne.forEach(sub => {
    const cw = mappaCompiti[sub.courseWorkId];
    const st = mappaStudenti[String(sub.userId)];
    if (!cw || !st) return;

    st.totaleLavori++;
    const stato = sub.state;
    const link = sub.alternateLink || cw.alternateLink;

    if (stato === 'CREATED' || stato === 'NEW') {
      st.daConsegnare++;
      cw.daConsegnare++;
      dettaglioMancantiClasse.push([
        nomeCorsoCompleto, String(cfg.courseId), st.etichetta, st.email, st.userId,
        'Non consegnato', cw.title, cw.topicName, cw.dueDateStr, link
      ]);
    } else if (stato === 'RECLAIMED_BY_STUDENT') {
      st.ritirati++;
      cw.ritirati++;
      dettaglioMancantiClasse.push([
        nomeCorsoCompleto, String(cfg.courseId), st.etichetta, st.email, st.userId,
        'Ritirato', cw.title, cw.topicName, cw.dueDateStr, link
      ]);
    } else if (stato === 'TURNED_IN' || stato === 'RETURNED' || stato === 'STUDENT_EDITED_AFTER_TURN_IN') {
      let haAllegato = true;
      if (cw.workType === 'ASSIGNMENT') {
        const atts = sub.assignmentSubmission && sub.assignmentSubmission.attachments;
        haAllegato = Array.isArray(atts) && atts.length > 0;
      }

      if (haAllegato) {
        st.consegnato++;
        if (sub.late === true) {
          st.inRitardo++;
          cw.inRitardo++;
        } else {
          cw.puntuali++;
        }
      } else {
        st.noAllegato++;
        cw.noAllegato++;
        dettaglioMancantiClasse.push([
          nomeCorsoCompleto, String(cfg.courseId), st.etichetta, st.email, st.userId,
          'Consegnato senza allegato', cw.title, cw.topicName, cw.dueDateStr, link
        ]);
      }
    }
  });

  const { sheet: statsSheet, creata } = scriviFoglioStatistiche_(
    ss, tz, cfg.courseId, nomeCorsoCompleto, cfg, listaStudenti, compitiFiltrati
  );

  scriviFoglioMancanti_(ss, tz, cfg.courseId, dettaglioMancantiClasse);

  SpreadsheetApp.flush();
  ss.setActiveSheet(statsSheet);
  rimuoviFoglio1SeVuoto_(ss);

  const azione = creata ? 'Creata nuova scheda' : 'Aggiornata scheda esistente';
  notifica_(
    'Statistiche aggiornate',
    `${azione}: "${statsSheet.getName()}"\nCorso: ${nomeCorsoCompleto}\nStudenti: ${listaStudenti.length}\nLavori nel filtro: ${compitiFiltrati.length}\n\nAnche "${MISSING_SHEET_NAME}" è stato aggiornato senza cancellare le altre classi.`
  );
}

function scriviFoglioStatistiche_(ss, tz, courseId, nomeCorsoCompleto, cfg, listaStudenti, compitiFiltrati) {
  const numCompitiFiltrati = compitiFiltrati.length;
  const { sheet, creata } = getOrCreateFoglioClasse_(ss, courseId, nomeCorsoCompleto);

  const oldFilter = sheet.getFilter();
  if (oldFilter) oldFilter.remove();
  sheet.getCharts().forEach(ch => sheet.removeChart(ch));
  sheet.getDataRange().breakApart();
  sheet.clear();
  sheet.clearFormats();
  sheet.clearConditionalFormatRules();

  const ora = Utilities.formatDate(new Date(), tz, 'dd/MM/yyyy HH:mm');
  const descFiltri = costruisciDescrizioneFiltri_(cfg);
  const numStudenti = listaStudenti.length;
  const firstDataRow = 5;
  const lastDataRow = firstDataRow + numStudenti - 1;

  sheet.getRange('A1:I1').merge()
    .setValue(`CLASSE: ${nomeCorsoCompleto}   |   Aggiornato: ${ora}   |   Filtri: ${descFiltri}`)
    .setBackground('#1F4E78')
    .setFontColor('#FFFFFF')
    .setFontWeight('bold')
    .setVerticalAlignment('middle');
  sheet.setRowHeight(1, 28);

  const etichetteRiepilogo = [
    'Studenti',
    'Lavori Filtrati',
    'Media Consegnato',
    'Media No Allegato',
    'Media da Consegnare',
    'Media Ritirati',
    'Media % da Consegnare',
    'Media % Consegnato',
    'Totale in Ritardo'
  ];
  sheet.getRange(2, 1, 1, 9).setValues([etichetteRiepilogo])
    .setFontWeight('bold')
    .setFontSize(9)
    .setBackground('#E8EEF5')
    .setHorizontalAlignment('center')
    .setWrap(true);

  const formuleRiepilogo = [[
    `=COUNTA(A${firstDataRow}:A${lastDataRow})`,
    numCompitiFiltrati,
    `=IFERROR(ROUND(AVERAGE(C${firstDataRow}:C${lastDataRow}); 2); 0)`,
    `=IFERROR(ROUND(AVERAGE(D${firstDataRow}:D${lastDataRow}); 2); 0)`,
    `=IFERROR(ROUND(AVERAGE(E${firstDataRow}:E${lastDataRow}); 2); 0)`,
    `=IFERROR(ROUND(AVERAGE(F${firstDataRow}:F${lastDataRow}); 2); 0)`,
    `=IFERROR(ROUND(AVERAGE(G${firstDataRow}:G${lastDataRow}); 2); 0)`,
    `=IFERROR(ROUND(AVERAGE(H${firstDataRow}:H${lastDataRow}); 2); 0)`,
    `=SUM(I${firstDataRow}:I${lastDataRow})`
  ]];
  sheet.getRange(3, 1, 1, 9).setValues(formuleRiepilogo)
    .setFontWeight('bold')
    .setFontSize(11)
    .setBackground('#F8FAFC')
    .setHorizontalAlignment('center')
    .setBorder(null, null, true, null, null, null, '#1F4E78', SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
  sheet.getRange('A3:B3').setNumberFormat('0');
  sheet.getRange('C3:H3').setNumberFormat('0.00');
  sheet.getRange('I3').setNumberFormat('0');

  const intestazioni = [
    'Studente',
    'Totale Lavori',
    'Totale Consegnato',
    'No Allegato',
    'Totale da Consegnare',
    'Totale Ritirati',
    'Perc.da Consegnare',
    'Perc. Consegnato',
    'Consegnati in Ritardo'
  ];
  sheet.getRange(4, 1, 1, 9).setValues([intestazioni])
    .setFontWeight('bold')
    .setBackground('#F3F3F3')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle');
  sheet.setRowHeight(4, 26);

  const valoriAF = listaStudenti.map(s => [
    s.etichetta,
    s.totaleLavori,
    s.consegnato,
    s.noAllegato,
    s.daConsegnare,
    s.ritirati
  ]);
  const valoriI = listaStudenti.map(s => [s.inRitardo]);
  const formuleGH = listaStudenti.map((_, idx) => {
    const r = firstDataRow + idx;
    return [
      `=IF(B${r}>0; ROUND((E${r}/B${r})*100; 2); 0)`,
      `=IF(B${r}>0; ROUND((C${r}/B${r})*100; 2); 0)`
    ];
  });

  sheet.getRange(firstDataRow, 1, numStudenti, 6).setValues(valoriAF);
  sheet.getRange(firstDataRow, 7, numStudenti, 2).setFormulas(formuleGH);
  sheet.getRange(firstDataRow, 9, numStudenti, 1).setValues(valoriI);

  sheet.getRange(firstDataRow, 1, numStudenti, 1).setHorizontalAlignment('left');
  sheet.getRange(firstDataRow, 2, numStudenti, 5).setNumberFormat('0').setHorizontalAlignment('right');
  sheet.getRange(firstDataRow, 7, numStudenti, 2).setNumberFormat('0.00').setHorizontalAlignment('right');
  sheet.getRange(firstDataRow, 9, numStudenti, 1).setNumberFormat('0').setHorizontalAlignment('right');

  sheet.getRange(4, 1, numStudenti + 1, 9).createFilter();
  sheet.setFrozenRows(4);

  const regolaGradiente = SpreadsheetApp.newConditionalFormatRule()
    .setGradientMinpointWithValue('#E89040', SpreadsheetApp.InterpolationType.NUMBER, 0)
    .setGradientMidpointWithValue('#F1EA5A', SpreadsheetApp.InterpolationType.NUMBER, 60)
    .setGradientMaxpointWithValue('#7DCE56', SpreadsheetApp.InterpolationType.NUMBER, 100)
    .setRanges([sheet.getRange(firstDataRow, 8, numStudenti, 1)])
    .build();

  const regolaRitardi = SpreadsheetApp.newConditionalFormatRule()
    .whenNumberGreaterThan(0)
    .setBackground('#FFF3CD')
    .setFontColor('#856404')
    .setRanges([sheet.getRange(firstDataRow, 9, numStudenti, 1)])
    .build();

  sheet.setConditionalFormatRules([regolaGradiente, regolaRitardi]);

  // Totale larghezza colonne A:I = 1205 px
  sheet.setColumnWidth(1, 240);
  sheet.setColumnWidth(2, 105);
  sheet.setColumnWidth(3, 125);
  sheet.setColumnWidth(4, 95);
  sheet.setColumnWidth(5, 140);
  sheet.setColumnWidth(6, 105);
  sheet.setColumnWidth(7, 130);
  sheet.setColumnWidth(8, 125);
  sheet.setColumnWidth(9, 140);

  SpreadsheetApp.flush();

  // Grafico unico in COLONNA A (1), subito sotto la tabella (una riga vuota di margine)
  const barStartRow = lastDataRow + 2;
  const barChartHeight = Math.max(360, numStudenti * 22);

  const righeMinimeGrafico = barStartRow + Math.ceil(barChartHeight / 21) + 2;
  if (sheet.getMaxRows() < righeMinimeGrafico) {
    sheet.insertRowsAfter(sheet.getMaxRows(), righeMinimeGrafico - sheet.getMaxRows());
  }

  const barChart = sheet.newChart()
    .asBarChart()
    .setStacked()
    .setTitle('Stato lavori per studente')
    .setColors(['#57BB8A', '#9E9E9E', '#F4B400', '#4285F4'])
    .addRange(sheet.getRange(4, 1, numStudenti + 1, 1))
    .addRange(sheet.getRange(4, 3, numStudenti + 1, 4))
    .setMergeStrategy(Charts.ChartMergeStrategy.MERGE_COLUMNS)
    .setTransposeRowsAndColumns(false)
    .setNumHeaders(1)
    .setHiddenDimensionStrategy(Charts.ChartHiddenDimensionStrategy.IGNORE_BOTH)
    .setPosition(barStartRow, 1, 0, 0)
    .setOption('useFirstColumnAsDomain', true)
    .setOption('isStacked', 'absolute')
    .setOption('legend.position', 'top')
    .setOption('hAxis.title', 'N° Lavori')
    .setOption('hAxis.format', '0')
    .setOption('series', {
      0: { labelInLegend: 'Totale Consegnato' },
      1: { labelInLegend: 'No Allegato' },
      2: { labelInLegend: 'Totale da Consegnare' },
      3: { labelInLegend: 'Totale Ritirati' }
    })
    .setOption('width', 1205)
    .setOption('height', barChartHeight)
    .build();
  sheet.insertChart(barChart);

  // Tabella analisi consegne per singolo compito (sotto il grafico studenti)
  const oraMs = Date.now();
  const compitiOrdinati = compitiFiltrati
    .map(c => Object.assign({}, c, {
      scaduto: c.dueTimestamp !== null && c.dueTimestamp < oraMs,
      mancantiTot: c.daConsegnare + c.ritirati + c.noAllegato
    }))
    .sort((a, b) => {
      if (a.scaduto !== b.scaduto) return a.scaduto ? -1 : 1;
      if (a.dueDateKey !== b.dueDateKey) return a.dueDateKey - b.dueDateKey;
      return a.title.localeCompare(b.title, 'it', { sensitivity: 'base' });
    });

  const tasksTitleRow = barStartRow + Math.ceil(barChartHeight / 21) + 2;
  const tasksHeaderRow = tasksTitleRow + 1;
  const tasksFirstRow = tasksHeaderRow + 1;
  const tasksLastRow = tasksFirstRow + compitiOrdinati.length - 1;

  if (sheet.getMaxRows() < tasksLastRow + 2) {
    sheet.insertRowsAfter(sheet.getMaxRows(), (tasksLastRow + 2) - sheet.getMaxRows());
  }

  sheet.getRange(tasksTitleRow, 1, 1, 9).merge()
    .setValue('ANALISI CONSEGNE PER COMPITO   |   Barra: verde = Puntuali, giallo = In ritardo, rosso = Ancora da consegnare')
    .setBackground('#1F4E78')
    .setFontColor('#FFFFFF')
    .setFontWeight('bold')
    .setVerticalAlignment('middle');
  sheet.setRowHeight(tasksTitleRow, 26);

  const headerCompiti = [
    'Compito',
    'Scadenza',
    'Puntuali',
    'In ritardo',
    'Ancora da cons.',
    'Consegnati tot.',
    '% alla scad.',
    'Diagnosi',
    'Barra'
  ];
  sheet.getRange(tasksHeaderRow, 1, 1, 9).setValues([headerCompiti])
    .setFontWeight('bold')
    .setBackground('#F3F3F3')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle');
  sheet.setRowHeight(tasksHeaderRow, 24);

  const valoriAE = compitiOrdinati.map(c => [
    c.title,
    c.dueDateStr,
    c.puntuali,
    c.inRitardo,
    c.mancantiTot
  ]);

  const formuleFI = compitiOrdinati.map((c, idx) => {
    const r = tasksFirstRow + idx;
    const percScadFormula = c.scaduto
      ? `=IF(C${r}+D${r}+E${r}>0; ROUND((C${r}/(C${r}+D${r}+E${r}))*100; 1); 0)`
      : '';
    const diagnosi = c.dueTimestamp === null
      ? 'Senza scad.'
      : (!c.scaduto
        ? 'Aperto'
        : `=IF(G${r}<AVERAGE($G$${tasksFirstRow}:$G$${tasksLastRow})-20; "Anomalia compito"; IF(G${r}>=80; "Regolare"; "In linea"))`);
    const barra = `=IF(C${r}+D${r}+E${r}>0; SPARKLINE(C${r}:E${r}; {"charttype"\\"bar"; "color1"\\"#57BB8A"; "color2"\\"#F4B400"; "color3"\\"#E06666"}); "")`;

    return [`=C${r}+D${r}`, percScadFormula, diagnosi, barra];
  });

  sheet.getRange(tasksFirstRow, 1, compitiOrdinati.length, 5).setValues(valoriAE);
  sheet.getRange(tasksFirstRow, 6, compitiOrdinati.length, 4).setValues(formuleFI);

  sheet.getRange(tasksFirstRow, 1, compitiOrdinati.length, 1).setHorizontalAlignment('left');
  sheet.getRange(tasksFirstRow, 2, compitiOrdinati.length, 1).setHorizontalAlignment('center');
  sheet.getRange(tasksFirstRow, 3, compitiOrdinati.length, 4).setNumberFormat('0').setHorizontalAlignment('center');
  sheet.getRange(tasksFirstRow, 7, compitiOrdinati.length, 1).setNumberFormat('0.0"%"').setHorizontalAlignment('right');
  sheet.getRange(tasksFirstRow, 8, compitiOrdinati.length, 1).setHorizontalAlignment('center');
  sheet.getRange(tasksFirstRow, 1, compitiOrdinati.length, 9)
    .setBorder(true, true, true, true, true, true, '#CBD5E1', SpreadsheetApp.BorderStyle.SOLID);
  sheet.setRowHeights(tasksFirstRow, compitiOrdinati.length, 24);

  const rangeDiagnosi = sheet.getRange(tasksFirstRow, 8, compitiOrdinati.length, 1);
  const regoleExtra = [
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo('Anomalia compito')
      .setBackground('#FCE8E6')
      .setFontColor('#C5221F')
      .setBold(true)
      .setRanges([rangeDiagnosi])
      .build(),
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo('Regolare')
      .setBackground('#E6F4EA')
      .setFontColor('#137333')
      .setRanges([rangeDiagnosi])
      .build(),
    SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo('Aperto')
      .setBackground('#E8F0FE')
      .setFontColor('#1967D2')
      .setRanges([rangeDiagnosi])
      .build()
  ];
  sheet.setConditionalFormatRules(sheet.getConditionalFormatRules().concat(regoleExtra));

  return { sheet, creata };
}

function scriviFoglioMancanti_(ss, tz, courseId, dettaglioMancantiClasse) {
  const courseIdStr = String(courseId).trim();
  const headers = [
    'Classe', 'ID Corso', 'Studente', 'Email', 'ID Studente',
    'Stato', 'Compito', 'Argomento', 'Scadenza', 'Link Classroom'
  ];

  let sheet = ss.getSheetByName(MISSING_SHEET_NAME);
  const righeAltreClassi = [];

  if (!sheet) {
    sheet = ss.insertSheet(MISSING_SHEET_NAME, 1);
  } else {
    if (sheet.getLastRow() >= 2 && sheet.getLastColumn() >= headers.length) {
      const primeIntestazioni = sheet.getRange(1, 1, 1, 2).getValues()[0];
      if (String(primeIntestazioni[0] || '').trim() === 'Classe' &&
          String(primeIntestazioni[1] || '').trim() === 'ID Corso') {
        const esistenti = sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).getValues();
        esistenti.forEach(r => {
          if (String(r[1] || '').trim() !== courseIdStr && String(r[0] || '').trim() !== '') {
            const scadenzaStr = (r[8] instanceof Date && !isNaN(r[8].getTime()))
              ? Utilities.formatDate(r[8], tz, 'dd/MM/yyyy')
              : String(r[8] || '').trim();
            righeAltreClassi.push([
              String(r[0] || ''),
              String(r[1] || '').trim(),
              String(r[2] || ''),
              String(r[3] || ''),
              String(r[4] || '').trim(),
              String(r[5] || ''),
              String(r[6] || ''),
              String(r[7] || ''),
              scadenzaStr,
              String(r[9] || '')
            ]);
          }
        });
      }
    }

    const oldFilter = sheet.getFilter();
    if (oldFilter) oldFilter.remove();
    sheet.clear();
    sheet.clearFormats();
  }

  const tutteLeRighe = righeAltreClassi.concat(dettaglioMancantiClasse);
  tutteLeRighe.sort((a, b) => {
    const cmpClasse = String(a[0]).localeCompare(String(b[0]), 'it', { sensitivity: 'base' });
    if (cmpClasse !== 0) return cmpClasse;
    const cmpSt = String(a[2]).localeCompare(String(b[2]), 'it', { sensitivity: 'base' });
    if (cmpSt !== 0) return cmpSt;
    return parseDueDateStrToKey_(a[8], tz) - parseDueDateStrToKey_(b[8], tz);
  });

  sheet.getRange(1, 1, 1, headers.length).setValues([headers])
    .setFontWeight('bold')
    .setBackground('#1F4E78')
    .setFontColor('#FFFFFF');

  if (tutteLeRighe.length > 0) {
    sheet.getRange(2, 2, tutteLeRighe.length, 1).setNumberFormat('@');
    sheet.getRange(2, 5, tutteLeRighe.length, 1).setNumberFormat('@');
    sheet.getRange(2, 9, tutteLeRighe.length, 1).setNumberFormat('@');

    sheet.getRange(2, 1, tutteLeRighe.length, headers.length).setValues(tutteLeRighe);
    sheet.getRange(1, 1, tutteLeRighe.length + 1, headers.length).createFilter();
  }

  sheet.setFrozenRows(1);
  sheet.setColumnWidth(1, 200);
  sheet.setColumnWidth(2, 130);
  sheet.setColumnWidth(3, 220);
  sheet.setColumnWidth(4, 230);
  sheet.setColumnWidth(5, 160);
  sheet.setColumnWidth(6, 175);
  sheet.setColumnWidth(7, 290);
  sheet.setColumnWidth(8, 170);
  sheet.setColumnWidth(9, 100);
  sheet.setColumnWidth(10, 260);
}

// ============================================================================
// 4. BOZZE GMAIL E INVIO EMAIL AGLI STUDENTI SOTTO SOGLIA
// ============================================================================

function creaBozzeEmailSottoSoglia() {
  processaEmailSottoSoglia_('BOZZA');
}

function inviaEmailSottoSoglia() {
  processaEmailSottoSoglia_('INVIO');
}

function processaEmailSottoSoglia_(modalita) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tz = ss.getSpreadsheetTimeZone() || 'Europe/Rome';
  const cfg = leggiConfig_();
  const missingSheet = ss.getSheetByName(MISSING_SHEET_NAME);

  let statsSheet = null;
  let targetCourseId = '';
  const activeSheet = ss.getActiveSheet();

  if (!isSheetRiservato_(activeSheet)) {
    const metaId = getMetaCourseId_(activeSheet);
    const a1Active = String(activeSheet.getRange('A1').getValue() || '');
    if (metaId || a1Active.startsWith('CLASSE:')) {
      statsSheet = activeSheet;
      targetCourseId = metaId;
    }
  }

  if (!statsSheet && cfg.courseId) {
    statsSheet = trovaFoglioPerCourseId_(ss, cfg.courseId);
    if (statsSheet) {
      targetCourseId = String(cfg.courseId).trim();
    } else if (cfg.nomeCorsoFallback) {
      const possibile = ss.getSheetByName(pulisciNomeFoglio_(cfg.nomeCorsoFallback, cfg.courseId));
      if (possibile && !isSheetRiservato_(possibile)) {
        statsSheet = possibile;
        targetCourseId = getMetaCourseId_(possibile) || String(cfg.courseId).trim();
      }
    }
  }

  if (!statsSheet || statsSheet.getLastRow() < 5) {
    notifica_(
      'Scheda classe non trovata',
      'Apri la scheda della classe (es. "3A Informatica") oppure seleziona la classe in Config!B2 ed esegui prima "4. Aggiorna statistiche classe".'
    );
    return;
  }

  if (isNaN(cfg.sogliaEmail) || cfg.sogliaEmail < 0 || cfg.sogliaEmail > 100) {
    notifica_('Soglia non valida', `Inserisci un numero tra 0 e 100 nella cella ${CONFIG_CELLS.SOGLIA_EMAIL} del foglio "Config".`);
    return;
  }

  SpreadsheetApp.flush();

  const banner = String(statsSheet.getRange('A1').getValue() || '');
  const matchCorso = banner.match(/^CLASSE:\s*(.*?)\s+\|\s+Aggiornato:/);
  const nomeCorso = matchCorso ? matchCorso[1].trim() : statsSheet.getName();

  // Legge il numero esatto di studenti dalla cella A3 (evita di leggere la tabella compiti sotto)
  const numRows = Number(statsSheet.getRange('A3').getValue()) || 0;
  if (numRows <= 0) {
    notifica_('Nessuno studente', `La scheda "${statsSheet.getName()}" non contiene dati studenti validi.`);
    return;
  }
  const righeStats = statsSheet.getRange(5, 1, numRows, 9).getValues();

  const mancantiPerNome = {};
  const emailPerNome = {};

  if (missingSheet && missingSheet.getLastRow() >= 2) {
    const primeIntestazioni = missingSheet.getRange(1, 1, 1, 2).getValues()[0];
    if (String(primeIntestazioni[0] || '').trim() !== 'Classe' ||
        String(primeIntestazioni[1] || '').trim() !== 'ID Corso') {
      notifica_(
        'Aggiorna prima la classe',
        `Il foglio "${MISSING_SHEET_NAME}" è nel vecchio formato a 8 colonne. Riesegui "4. Aggiorna statistiche classe" per "${nomeCorso}" prima di preparare o inviare email.`
      );
      return;
    }

    const righeManc = missingSheet.getRange(2, 1, missingSheet.getLastRow() - 1, 10).getValues();
    righeManc.forEach(r => {
      const classeRow = String(r[0] || '').trim();
      const courseIdRow = String(r[1] || '').trim();
      const corrisponde = targetCourseId
        ? (courseIdRow === targetCourseId)
        : (classeRow === nomeCorso);
      if (!corrisponde) return;

      const studente = String(r[2] || '').trim();
      const email = String(r[3] || '').trim();
      const stato = String(r[5] || '').trim();
      const titolo = String(r[6] || '').trim();
      const argomento = String(r[7] || '').trim();
      const scadenza = (r[8] instanceof Date && !isNaN(r[8].getTime()))
        ? Utilities.formatDate(r[8], tz, 'dd/MM/yyyy')
        : String(r[8] || '').trim();
      const link = String(r[9] || '').trim();

      if (email && !emailPerNome[studente]) {
        emailPerNome[studente] = email;
      }

      if (!cfg.includiRitiratiNoAllegato && stato !== 'Non consegnato') {
        return;
      }

      if (!mancantiPerNome[studente]) mancantiPerNome[studente] = [];
      mancantiPerNome[studente].push({ stato, titolo, argomento, scadenza, link });
    });
  }

  const studentiSottoSoglia = [];
  righeStats.forEach(r => {
    const nome = String(r[0] || '').trim();
    const totaleLavori = Number(r[1]);
    const percConsegnato = Number(r[7]);
    if (!nome || totaleLavori <= 0 || isNaN(percConsegnato)) return;

    if (percConsegnato < cfg.sogliaEmail) {
      studentiSottoSoglia.push({
        nome: nome,
        email: emailPerNome[nome] || '',
        totaleLavori: totaleLavori,
        consegnato: Number(r[2]),
        noAllegato: Number(r[3]),
        daConsegnare: Number(r[4]),
        ritirati: Number(r[5]),
        percConsegnato: percConsegnato,
        lavori: mancantiPerNome[nome] || []
      });
    }
  });

  if (studentiSottoSoglia.length === 0) {
    notifica_('Nessuno studente sotto soglia', `Nel corso "${nomeCorso}" tutti gli studenti hanno Perc. Consegnato >= ${cfg.sogliaEmail}%.`);
    return;
  }

  const destinatari = studentiSottoSoglia.filter(s => s.email && s.email.includes('@'));
  const senzaEmail = studentiSottoSoglia.filter(s => !s.email || !s.email.includes('@'));

  if (destinatari.length === 0) {
    notifica_(
      'Email non disponibili',
      `Trovati studenti sotto soglia in "${nomeCorso}", ma nessuno ha un indirizzo email visibile (verifica di aver aggiornato la classe con questa versione e i permessi Google Workspace).`
    );
    return;
  }

  const oggetto = (cfg.oggettoEmail || 'Promemoria consegne mancanti - {{CORSO}}')
    .replace(/\{\{CORSO\}\}/g, nomeCorso);

  if (modalita === 'INVIO') {
    const quotaResidua = MailApp.getRemainingDailyQuota();
    if (destinatari.length > quotaResidua) {
      notifica_(
        'Quota email insufficiente',
        `Devi inviare ${destinatari.length} email, ma la quota giornaliera residua è di ${quotaResidua}. Usa "Crea bozze Gmail" oppure riprova domani.`
      );
      return;
    }

    const ui = SpreadsheetApp.getUi();
    const anteprimaNomi = destinatari.slice(0, 8).map(d => `- ${d.nome} (${d.percConsegnato}%)`).join('\n');
    const extra = destinatari.length > 8 ? `\n... e altri ${destinatari.length - 8}` : '';
    const risposta = ui.alert(
      'Conferma invio email dirette',
      `Classe: ${nomeCorso} (scheda "${statsSheet.getName()}")\nStai per INVIARE ${destinatari.length} email (soglia < ${cfg.sogliaEmail}%).\nOggetto: ${oggetto}\n\nDestinatari:\n${anteprimaNomi}${extra}\n\nVuoi procedere?`,
      ui.ButtonSet.YES_NO
    );
    if (risposta !== ui.Button.YES) return;
  }

  let creati = 0;
  const errori = [];

  destinatari.forEach(s => {
    const { textBody, htmlBody } = costruisciCorpoEmail_(s, nomeCorso, cfg.firmaEmail);
    try {
      if (modalita === 'BOZZA') {
        GmailApp.createDraft(s.email, oggetto, textBody, { htmlBody: htmlBody });
      } else {
        GmailApp.sendEmail(s.email, oggetto, textBody, { htmlBody: htmlBody });
      }
      creati++;
    } catch (err) {
      errori.push(`${s.nome} (${s.email}): ${err.message}`);
    }
  });

  let riepilogo = `Classe: ${nomeCorso}\n${modalita === 'BOZZA' ? 'Bozze create in Gmail' : 'Email inviate'}: ${creati} su ${destinatari.length}.`;
  if (senzaEmail.length > 0) {
    riepilogo += `\n\nSaltati (email mancante): ${senzaEmail.map(s => s.nome).join(', ')}`;
  }
  if (errori.length > 0) {
    riepilogo += `\n\nErrori:\n${errori.join('\n')}`;
  }
  notifica_('Operazione completata', riepilogo);
}

function costruisciCorpoEmail_(studente, nomeCorso, firma) {
  const rigaFirma = firma ? `\n\n${firma}` : '';
  const rigaFirmaHtml = firma ? `<p style="margin-top:16px;">${escapeHtml_(firma).replace(/\n/g, '<br>')}</p>` : '';

  let elencoTesto = '';
  let elencoHtml = '';

  if (studente.lavori.length > 0) {
    elencoTesto = studente.lavori.map(l => {
      const linkPart = l.link ? ` - ${l.link}` : '';
      return `• [${l.stato}] ${l.titolo} (Scadenza: ${l.scadenza})${linkPart}`;
    }).join('\n');

    elencoHtml = '<ul style="padding-left:18px;">' + studente.lavori.map(l => {
      const titoloHtml = l.link
        ? `<a href="${escapeHtml_(l.link)}">${escapeHtml_(l.titolo)}</a>`
        : escapeHtml_(l.titolo);
      return `<li style="margin-bottom:6px;"><strong>[${escapeHtml_(l.stato)}]</strong> ${titoloHtml} <em>(Scadenza: ${escapeHtml_(l.scadenza)})</em></li>`;
    }).join('') + '</ul>';
  } else {
    elencoTesto = '(Nessun dettaglio specifico disponibile nel foglio Dettaglio_Mancanti.)';
    elencoHtml = '<p><em>Nessun dettaglio specifico disponibile.</em></p>';
  }

  const percStr = studente.percConsegnato.toFixed(2).replace('.', ',');

  const textBody =
    `Ciao ${studente.nome},\n\n` +
    `ti scrivo un promemoria per il corso "${nomeCorso}".\n` +
    `Al momento risultano consegnati ${studente.consegnato} lavori su ${studente.totaleLavori} (${percStr}%).\n\n` +
    `Elenco dei lavori da regolarizzare:\n${elencoTesto}\n\n` +
    `Ti invito a completare o verificare le consegne su Google Classroom appena possibile.` +
    rigaFirma;

  const htmlBody =
    `<div style="font-family:Arial,sans-serif;font-size:14px;color:#1e293b;line-height:1.5;">` +
    `<p>Ciao <strong>${escapeHtml_(studente.nome)}</strong>,</p>` +
    `<p>ti scrivo un promemoria per il corso <strong>${escapeHtml_(nomeCorso)}</strong>.<br>` +
    `Al momento risultano consegnati <strong>${studente.consegnato} lavori su ${studente.totaleLavori} (${percStr}%)</strong> ` +
    `(da consegnare: ${studente.daConsegnare}, ritirati: ${studente.ritirati}, senza allegato: ${studente.noAllegato}).</p>` +
    `<p><strong>Elenco dei lavori da regolarizzare:</strong></p>` +
    elencoHtml +
    `<p>Ti invito a completare o verificare le consegne su Google Classroom appena possibile.</p>` +
    rigaFirmaHtml +
    `</div>`;

  return { textBody, htmlBody };
}

// ============================================================================
// 5. GESTIONE SCHEDE CLASSE, PULIZIA E METADATI
// ============================================================================

function cancellaTuttiIFogli() {
  const MANTIENI_CONFIG = true; // Metti false per eliminare anche "Config" lasciando solo un "Foglio1" vuoto

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const ui = SpreadsheetApp.getUi();
  const fogli = ss.getSheets();

  const foglioConfig = MANTIENI_CONFIG ? ss.getSheetByName(CONFIG_SHEET_NAME) : null;
  const daEliminare = foglioConfig
    ? fogli.filter(s => s.getSheetId() !== foglioConfig.getSheetId())
    : fogli;

  if (foglioConfig && daEliminare.length === 0) {
    notifica_('Nessun foglio da eliminare', `È presente solo il foglio "${CONFIG_SHEET_NAME}".`);
    return;
  }

  const labelConteggio = daEliminare.length === 1 ? '1 foglio' : `${daEliminare.length} fogli`;
  const anteprima = daEliminare.slice(0, 12).map(s => `- ${s.getName()}`).join('\n');
  const extra = daEliminare.length > 12 ? `\n... e altri ${daEliminare.length - 12}` : '';
  const notaFinale = foglioConfig
    ? `\n\nIl foglio "${CONFIG_SHEET_NAME}" verrà mantenuto (Fogli Google richiede almeno un foglio).`
    : `\n\nVerrà creato un foglio vuoto "Foglio1" (Fogli Google richiede almeno un foglio).`;

  const risposta = ui.alert(
    'Conferma eliminazione fogli',
    `Stai per ELIMINARE definitivamente ${labelConteggio}:\n${anteprima}${extra}${notaFinale}\n\nVuoi procedere?`,
    ui.ButtonSet.YES_NO
  );
  if (risposta !== ui.Button.YES) return;

  let superstite = foglioConfig;
  if (!superstite) {
    superstite = ss.insertSheet(generaNomeFoglioUnico_(ss, 'Foglio1', null), 0);
  } else if (superstite.isSheetHidden()) {
    superstite.showSheet();
  }

  ss.setActiveSheet(superstite);
  SpreadsheetApp.flush();

  let eliminati = 0;
  const errori = [];

  ss.getSheets().forEach(s => {
    if (s.getSheetId() === superstite.getSheetId()) return;
    const nome = s.getName();
    try {
      ss.deleteSheet(s);
      eliminati++;
    } catch (err) {
      errori.push(`${nome}: ${err.message}`);
    }
  });

  if (!foglioConfig && superstite.getName() !== 'Foglio1' && !ss.getSheetByName('Foglio1')) {
    superstite.setName('Foglio1');
  }

  SpreadsheetApp.flush();

  const labelEliminati = eliminati === 1 ? 'Eliminato 1 foglio.' : `Eliminati ${eliminati} fogli.`;
  let msg = `${labelEliminati}\nRimasto attivo: "${superstite.getName()}".`;
  if (errori.length > 0) {
    msg += `\n\nErrori:\n${errori.join('\n')}`;
  }
  notifica_('Pulizia completata', msg);
}

function getOrCreateFoglioClasse_(ss, courseId, nomeCorsoCompleto) {
  const courseIdStr = String(courseId).trim();
  const nomeBase = pulisciNomeFoglio_(nomeCorsoCompleto, courseIdStr);

  let sheet = trovaFoglioPerCourseId_(ss, courseIdStr);
  if (sheet) {
    const nomeUnico = generaNomeFoglioUnico_(ss, nomeBase, sheet.getSheetId());
    if (sheet.getName() !== nomeUnico) {
      sheet.setName(nomeUnico);
    }
    return { sheet, creata: false };
  }

  const candidato = ss.getSheetByName(nomeBase);
  if (candidato && !isSheetRiservato_(candidato)) {
    const metaEsistente = getMetaCourseId_(candidato);
    const a1 = String(candidato.getRange('A1').getValue() || '');
    const foglioVuoto = candidato.getLastRow() === 0 && candidato.getLastColumn() === 0;
    if (!metaEsistente && (foglioVuoto || a1.startsWith('CLASSE:'))) {
      candidato.addDeveloperMetadata(
        META_COURSE_ID_KEY,
        courseIdStr,
        SpreadsheetApp.DeveloperMetadataVisibility.DOCUMENT
      );
      return { sheet: candidato, creata: false };
    }
  }

  const nomeUnico = generaNomeFoglioUnico_(ss, nomeBase, null);
  sheet = ss.insertSheet(nomeUnico, ss.getNumSheets());
  sheet.addDeveloperMetadata(
    META_COURSE_ID_KEY,
    courseIdStr,
    SpreadsheetApp.DeveloperMetadataVisibility.DOCUMENT
  );
  return { sheet, creata: true };
}

function trovaFoglioPerCourseId_(ss, courseId) {
  const courseIdStr = String(courseId).trim();
  const fogli = ss.getSheets();
  for (let i = 0; i < fogli.length; i++) {
    const s = fogli[i];
    if (isSheetRiservato_(s)) continue;
    if (getMetaCourseId_(s) === courseIdStr) {
      return s;
    }
  }
  return null;
}

function getMetaCourseId_(sheet) {
  const metas = sheet.getDeveloperMetadata();
  for (let i = 0; i < metas.length; i++) {
    if (metas[i].getKey() === META_COURSE_ID_KEY) {
      return String(metas[i].getValue() || '').trim();
    }
  }
  return '';
}

function isSheetRiservato_(sheet) {
  const nome = sheet.getName();
  return nome === CONFIG_SHEET_NAME || nome === MISSING_SHEET_NAME;
}

function pulisciNomeFoglio_(nome, courseId) {
  let pulito = String(nome || '')
    .replace(/[\\/*?:\[\]]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/^'+|'+$/g, '')
    .trim();
  if (!pulito) {
    pulito = `Classe ${courseId}`;
  }
  if (pulito.length > 90) {
    pulito = pulito.substring(0, 90).trim();
  }
  return pulito;
}

function generaNomeFoglioUnico_(ss, nomeBase, sheetIdEscludere) {
  const nomiEsistenti = new Set(
    ss.getSheets()
      .filter(s => s.getSheetId() !== sheetIdEscludere)
      .map(s => s.getName().toLowerCase())
  );

  if (!nomiEsistenti.has(nomeBase.toLowerCase())) {
    return nomeBase;
  }

  let contatore = 2;
  while (contatore < 1000) {
    const suffisso = ` (${contatore})`;
    const maxBase = Math.max(1, 95 - suffisso.length);
    const candidato = nomeBase.substring(0, maxBase).trim() + suffisso;
    if (!nomiEsistenti.has(candidato.toLowerCase())) {
      return candidato;
    }
    contatore++;
  }
  return nomeBase.substring(0, 80).trim() + ` (${Date.now().toString().slice(-5)})`;
}

// ============================================================================
// 6. FUNZIONI DI UTILITÀ (PAGINAZIONE, RETRY, CONFIG, DATE, VALIDAZIONI, PULIZIA)
// ============================================================================

function getOrCreateConfigSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG_SHEET_NAME);
  if (!sheet) {
    inizializzaConfig();
    sheet = ss.getSheetByName(CONFIG_SHEET_NAME);
  }
  return sheet;
}

function rimuoviFoglio1SeVuoto_(ss) {
  if (ss.getNumSheets() <= 1) return false;

  const fogli = ss.getSheets();
  for (let i = 0; i < fogli.length; i++) {
    const s = fogli[i];
    const nome = s.getName().trim();

    if (!/^(foglio\s*1|sheet\s*1)$/i.test(nome)) continue;
    if (isSheetRiservato_(s) || getMetaCourseId_(s)) continue;

    const vuoto = s.getLastRow() === 0 &&
      s.getLastColumn() === 0 &&
      s.getCharts().length === 0 &&
      s.getDrawings().length === 0;

    if (!vuoto || ss.getNumSheets() <= 1) continue;

    try {
      ss.deleteSheet(s);
      return true;
    } catch (e) {
      Logger.log(`Impossibile eliminare "${nome}": ${e.message}`);
      return false;
    }
  }
  return false;
}

function pulisciEtichettaOpzione_(testo) {
  return String(testo || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function leggiConfig_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tz = ss.getSpreadsheetTimeZone() || 'Europe/Rome';
  const sheet = getOrCreateConfigSheet_();

  const rawClasse = String(sheet.getRange(CONFIG_CELLS.CLASSE).getValue() || '').trim();
  const idxPipe = rawClasse.lastIndexOf('|');
  const courseId = idxPipe !== -1 ? rawClasse.substring(idxPipe + 1).trim() : rawClasse;
  const nomeCorsoFallback = idxPipe !== -1 ? rawClasse.substring(0, idxPipe).trim() : '';

  const argomentoIncludi = String(sheet.getRange(CONFIG_CELLS.ARGOMENTO_INCLUDI).getValue() || LABEL_TUTTI).trim();
  const rawEscludi = String(sheet.getRange(CONFIG_CELLS.ARGOMENTI_ESCLUDI).getValue() || '');
  const argomentiEsclusi = rawEscludi
    .split(',')
    .map(s => s.trim().toLowerCase())
    .filter(Boolean);

  const campoData = String(sheet.getRange(CONFIG_CELLS.CAMPO_DATA).getValue() || LABEL_CAMPO_SCADENZA).trim();
  const dataInizioVal = sheet.getRange(CONFIG_CELLS.DATA_INIZIO).getValue();
  const dataFineVal = sheet.getRange(CONFIG_CELLS.DATA_FINE).getValue();
  const includiSenzaScadenza = String(sheet.getRange(CONFIG_CELLS.INCLUDI_SENZA_SCADENZA).getValue() || 'SI').trim().toUpperCase() === 'SI';

  const sogliaRaw = sheet.getRange(CONFIG_CELLS.SOGLIA_EMAIL).getValue();
  const sogliaEmail = (sogliaRaw === '' || sogliaRaw === null) ? 50 : Number(String(sogliaRaw).replace(',', '.'));
  const includiRitiratiNoAllegato = String(sheet.getRange(CONFIG_CELLS.INCLUDI_RITIRATI_NO_ALLEGATO).getValue() || 'SI').trim().toUpperCase() === 'SI';

  const oggettoEmail = String(sheet.getRange(CONFIG_CELLS.OGGETTO_EMAIL).getValue() || '').trim();
  const firmaEmail = String(sheet.getRange(CONFIG_CELLS.FIRMA_EMAIL).getValue() || '').trim();

  return {
    sheet,
    courseId,
    nomeCorsoFallback,
    argomentoIncludi,
    argomentiEsclusi,
    campoData,
    dataInizioVal,
    dataFineVal,
    dataInizioKey: parseConfigDateKey_(dataInizioVal, tz, 'Data Inizio'),
    dataFineKey: parseConfigDateKey_(dataFineVal, tz, 'Data Fine'),
    includiSenzaScadenza,
    sogliaEmail,
    includiRitiratiNoAllegato,
    oggettoEmail,
    firmaEmail
  };
}

function fetchAllPages_(apiFn, listKey, baseParams, descrizione) {
  const risultati = [];
  let pageToken = null;
  do {
    const params = Object.assign({}, baseParams || {});
    if (pageToken) {
      params.pageToken = pageToken;
    }
    const risposta = chiamataConRetry_(() => apiFn(params), descrizione);
    if (risposta && Array.isArray(risposta[listKey])) {
      Array.prototype.push.apply(risultati, risposta[listKey]);
    }
    pageToken = (risposta && risposta.nextPageToken) ? risposta.nextPageToken : null;
  } while (pageToken);
  return risultati;
}

function chiamataConRetry_(fn, descrizione, maxTentativi = 4) {
  for (let tentativo = 0; tentativo < maxTentativi; tentativo++) {
    try {
      return fn();
    } catch (err) {
      const msg = String(err && err.message ? err.message : err);
      const transitorio = /(429|500|502|503|504|rate\s*limit|quota|backend\s*error|service\s*unavailable|internal\s*error|timed?\s*out|empty\s*response)/i.test(msg);
      if (!transitorio || tentativo === maxTentativi - 1) {
        throw new Error(`Errore API durante "${descrizione}": ${msg}`);
      }
      const attesaMs = Math.pow(2, tentativo) * 1000 + Math.floor(Math.random() * 500);
      Logger.log(`Retry ${tentativo + 1}/${maxTentativi} per "${descrizione}" fra ${attesaMs} ms (${msg})`);
      Utilities.sleep(attesaMs);
    }
  }
}

function dateToKey_(dateObj, tz) {
  return Number(Utilities.formatDate(dateObj, tz, 'yyyyMMdd'));
}

function getDeadlineTimestamp_(dueDate, dueTime) {
  if (!dueDate || !dueDate.year || !dueDate.month || !dueDate.day) return null;
  const h = (dueTime && typeof dueTime.hours === 'number') ? dueTime.hours : 23;
  const m = (dueTime && typeof dueTime.minutes === 'number') ? dueTime.minutes : 59;
  const s = (dueTime && typeof dueTime.seconds === 'number') ? dueTime.seconds : 59;
  return Date.UTC(dueDate.year, dueDate.month - 1, dueDate.day, h, m, s);
}

function parseConfigDateKey_(val, tz, nomeCampo) {
  if (val === '' || val === null || val === undefined) return null;
  if (val instanceof Date && !isNaN(val.getTime())) {
    return dateToKey_(val, tz);
  }
  const s = String(val).trim();
  const matchIt = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (matchIt) {
    return Number(matchIt[3]) * 10000 + Number(matchIt[2]) * 100 + Number(matchIt[1]);
  }
  const matchIso = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (matchIso) {
    return Number(matchIso[1]) * 10000 + Number(matchIso[2]) * 100 + Number(matchIso[3]);
  }
  const parsed = new Date(s);
  if (!isNaN(parsed.getTime())) {
    return dateToKey_(parsed, tz);
  }
  throw new Error(`Formato non valido in "${nomeCampo}": "${s}". Usa gg/mm/aaaa.`);
}

function formatDueDate_(dueDate) {
  if (!dueDate || !dueDate.year || !dueDate.month || !dueDate.day) return 'Nessuna';
  const dd = String(dueDate.day).padStart(2, '0');
  const mm = String(dueDate.month).padStart(2, '0');
  return `${dd}/${mm}/${dueDate.year}`;
}

function parseDueDateStrToKey_(val, tz) {
  if (val instanceof Date && !isNaN(val.getTime())) {
    return dateToKey_(val, tz);
  }
  const s = String(val || '').trim();
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (m) {
    return Number(m[3]) * 10000 + Number(m[2]) * 100 + Number(m[1]);
  }
  return 99999999;
}

function costruisciDescrizioneFiltri_(cfg) {
  const parti = [];
  if (cfg.argomentoIncludi && cfg.argomentoIncludi !== LABEL_TUTTI) {
    parti.push(`Argomento=${cfg.argomentoIncludi}`);
  }
  if (cfg.argomentiEsclusi.length > 0) {
    parti.push(`Esclusi=[${cfg.argomentiEsclusi.join(', ')}]`);
  }
  if (cfg.dataInizioKey !== null || cfg.dataFineKey !== null) {
    const tipo = cfg.campoData === LABEL_CAMPO_CREAZIONE ? 'Creazione' : 'Scadenza';
    const da = cfg.dataInizioKey ? formatKeyDate_(cfg.dataInizioKey) : '...';
    const a = cfg.dataFineKey ? formatKeyDate_(cfg.dataFineKey) : '...';
    parti.push(`${tipo}: ${da} - ${a}`);
  }
  return parti.length > 0 ? parti.join(' ; ') : 'Nessun filtro (tutti i lavori pubblicati)';
}

function formatKeyDate_(key) {
  const s = String(key);
  return `${s.substring(6, 8)}/${s.substring(4, 6)}/${s.substring(0, 4)}`;
}

function impostaValidazioneLista_(range, valori, allowInvalid) {
  const regola = SpreadsheetApp.newDataValidation()
    .requireValueInList(valori, true)
    .setAllowInvalid(Boolean(allowInvalid))
    .build();
  range.setDataValidation(regola);
}

function impostaValidazioneDaColonna_(sheet, targetCell, colIndex, header, opzioni, allowInvalid) {
  if (sheet.getMaxColumns() < colIndex) {
    sheet.insertColumnsAfter(sheet.getMaxColumns(), colIndex - sheet.getMaxColumns());
  }
  const righeNecessarie = opzioni.length + 1;
  if (sheet.getMaxRows() < righeNecessarie) {
    sheet.insertRowsAfter(sheet.getMaxRows(), righeNecessarie - sheet.getMaxRows());
  }

  sheet.showColumns(colIndex);
  sheet.getRange(1, colIndex, sheet.getMaxRows(), 1).clear();

  sheet.getRange(1, colIndex).setNumberFormat('@').setValue(header);
  const rangeLista = sheet.getRange(2, colIndex, opzioni.length, 1);
  rangeLista.setNumberFormat('@');
  rangeLista.setValues(opzioni.map(v => [String(v)]));

  SpreadsheetApp.flush();

  targetCell.clearDataValidations();
  targetCell.setNumberFormat('@');
  const regola = SpreadsheetApp.newDataValidation()
    .requireValueInRange(rangeLista, true)
    .setAllowInvalid(Boolean(allowInvalid))
    .build();
  targetCell.setDataValidation(regola);

  SpreadsheetApp.flush();
  sheet.hideColumns(colIndex);

  return rangeLista.getA1Notation();
}

function escapeHtml_(testo) {
  return String(testo || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function notifica_(titolo, messaggio) {
  try {
    SpreadsheetApp.getUi().alert(titolo, messaggio, SpreadsheetApp.getUi().ButtonSet.OK);
  } catch (e) {
    Logger.log(`[${titolo}] ${messaggio}`);
  }
}