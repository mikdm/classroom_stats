/**
 * STATISTICHE GOOGLE CLASSROOM - VERSIONE COMPLETA MULTI-CLASSE
 * Aggiornamento prestazioni API - Mantiene scadenze, allegati e registro notifiche anti-duplicato
 * Richiede il servizio avanzato: Google Classroom API (v1)
 */

const CONFIG_SHEET_NAME = 'Config';
const MISSING_SHEET_NAME = 'Dettaglio_Mancanti';
const META_COURSE_ID_KEY = 'classroomCourseId';
const STATS_STUDENT_ID_COLUMN = 10; // J: id testuale, nascosto ma incluso nel filtro
const STATS_STUDENT_ID_HEADER = 'ID Studente';
const STATS_COLUMNS = 16; // A:P, con J nascosta
const STATS_REPORT_ID_CELL = 'J1';
const STATS_SNAPSHOT_CELL = 'J2';
const REGISTRO_NOTIFICHE = 'Registro_Notifiche';
const REGISTRO_HEADERS = ['Chiave', 'ID Corso', 'ID Studente', 'ID Compito', 'Modalita', 'Stato', 'Aggiornato UTC'];
const STATI_REGISTRO = new Set(['IN_CORSO', 'BOZZA_CREATA', 'INVIATA', 'DA_VERIFICARE']);
const SCADUTO = 'Scaduto';
const APERTO = 'Non scaduto';
const SENZA_SCADENZA = 'Senza scadenza certa';
const MISSING_HEADERS = [
  'Classe', 'ID Corso', 'Studente', 'Email', 'ID Studente',
  'Stato', 'Compito', 'Argomento', 'Scadenza', 'Link Classroom',
  'ID Compito', 'Stato Scadenza', 'Scadenza UTC', 'ID Report'
];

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
  FIRMA_EMAIL: 'B12',
  CONTROLLO_ALLEGATI: 'B13',
  COMPITI_ALLEGATI: 'B14'
};

const LABEL_TUTTI = 'TUTTI';
const LABEL_SENZA_ARGOMENTO = '[Senza argomento]';
const LABEL_CAMPO_SCADENZA = 'Scadenza (dueDate)';
const LABEL_CAMPO_CREAZIONE = 'Data creazione (creationTime)';

// ============================================================================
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
    .addItem('7. Cancella report (mantiene Config e Registro)', 'cancellaTuttiIFogli')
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
    // Config può conservare regole che puntano alle vecchie liste Y/Z.
    // Scollegarle PRIMA di cancellare i dati e ricreare i menu.
    sheet.getRange(1, 1, sheet.getMaxRows(), sheet.getMaxColumns()).clearDataValidations();
    SpreadsheetApp.flush();
    sheet.getDataRange().breakApart();
    sheet.clear();
    sheet.clearFormats();
    SpreadsheetApp.flush();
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
    ['Soglia Email (%)', 50, 'Percentuale consegnata sui soli lavori scaduti, strettamente inferiore a questo valore.'],
    ['Includi in email: Ritirati / No Allegato', 'SI', 'Se SI, l\'elenco email include anche lavori ritirati o consegnati senza allegato.'],
    ['Oggetto Email', 'Promemoria consegne mancanti - {{CORSO}}', 'Segnaposto supportato: {{CORSO}}'],
    ['Firma Docente (Email)', '', 'Es. Prof. Mario Rossi (facoltativo).'],
    ...righeConfigAllegati_()
  ];

  // Ripristina anche un Config esistente ridimensionato manualmente.
  const maxRows = sheet.getMaxRows();
  const maxCols = sheet.getMaxColumns();
  if (maxRows < righe.length) sheet.insertRowsAfter(maxRows, righe.length - maxRows);
  if (maxCols < 3) sheet.insertColumnsAfter(maxCols, 3 - maxCols);
  sheet.getRange(CONFIG_CELLS.CLASSE).setNumberFormat('@');
  sheet.getRange(CONFIG_CELLS.ARGOMENTO_INCLUDI).setNumberFormat('@');
  sheet.getRange(1, 1, righe.length, 3).setValues(righe);

  sheet.getRange('A1:C1')
    .setFontWeight('bold')
    .setBackground('#1F4E78')
    .setFontColor('#FFFFFF');
  sheet.getRange('A2:A14').setFontWeight('bold').setBackground('#F3F6FA');
  sheet.getRange('B2:B14').setBackground('#FFFDF0').setBorder(true, true, true, true, true, true, '#CBD5E1', SpreadsheetApp.BorderStyle.SOLID);
  sheet.getRange('C2:C14').setFontColor('#475569').setWrap(true);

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
  assicuraConfigAvanzata_(sheet, true);

  ss.setActiveSheet(sheet);
  const foglio1Rimosso = rimuoviFoglio1SeVuoto_(ss);
  SpreadsheetApp.flush();

  notifica_(
    'Configurazione pronta',
    'Foglio "Config" inizializzato. Esegui ora "2. Aggiorna elenco classi attive".' +
      (foglio1Rimosso ? '\nRimosso automaticamente il foglio vuoto predefinito.' : '')
  );
}

function righeConfigAllegati_() {
  return [
    ['Verifica allegati obbligatori', 'NO', 'NO = nessun obbligo; SI = tutti gli ASSIGNMENT; SOLO ELENCATI = soltanto gli ASSIGNMENT indicati in B14.'],
    ['Compiti con allegato obbligatorio', '', 'Per SOLO ELENCATI: un ID compito o titolo esatto per riga. Attenzione ai titoli duplicati.']
  ];
}

function assicuraConfigAvanzata_(sheet, forzaFormattazione = false) {
  const maxRows = sheet.getMaxRows();
  if (maxRows < 14) sheet.insertRowsAfter(maxRows, 14 - maxRows);
  const righe = righeConfigAllegati_();
  // Una lettura in blocco: nessuna riscrittura di impostazioni già migrate.
  const esistenti = sheet.getRange(9, 1, 6, 3).getValues();
  let formatta = forzaFormattazione;
  righe.forEach((r, i) => {
    const n = 13 + i;
    const attuale = esistenti[4 + i];
    if (String(attuale[0] || '') !== r[0]) {
      sheet.getRange(n, 1, 1, 3).setValues([r]);
      formatta = true;
    } else {
      if (i === 0 && !String(attuale[1] || '').trim()) sheet.getRange(n, 2).setValue('NO');
      if (attuale[2] !== r[2]) sheet.getRange(n, 3).setValue(r[2]).setWrap(true);
    }
  });
  const note = [
    'Percentuale consegnata sui soli lavori scaduti, strettamente inferiore a questa soglia.',
    'Se SI, il dettaglio email include anche ritirati e senza allegato, soltanto se scaduti.'
  ];
  if (esistenti[0][2] !== note[0] || esistenti[1][2] !== note[1]) {
    sheet.getRange(9, 3, 2, 1).setValues(note.map(n => [n]));
  }
  if (formatta) {
    sheet.getRange('A13:A14').setFontWeight('bold').setBackground('#F3F6FA');
    sheet.getRange('B13:B14').setBackground('#FFFDF0').setNumberFormat('@').setWrap(true);
    sheet.getRange('C13:C14').setWrap(true);
    impostaValidazioneLista_(sheet.getRange(CONFIG_CELLS.CONTROLLO_ALLEGATI), ['NO', 'SI', 'SOLO ELENCATI'], false);
  }
}

function leggiRegoleAllegati_(modalita, elenco) {
  const modo = String(modalita || 'NO').trim().toUpperCase();
  if (!['NO', 'SI', 'SOLO ELENCATI'].includes(modo)) throw new Error('Config!B13: usare NO, SI o SOLO ELENCATI.');
  const voci = String(elenco || '').split(/\r?\n/).map(x => x.trim().toLowerCase()).filter(Boolean);
  if (modo === 'SOLO ELENCATI' && !voci.length) throw new Error('Config!B14: indicare almeno un ID o titolo esatto.');
  return { modo, voci };
}

function richiedeAllegato_(compito, regole) {
  if (compito.workType !== 'ASSIGNMENT') return false;
  if (regole.modo === 'SI') return true;
  if (regole.modo === 'NO') return false;
  return regole.voci.includes(String(compito.id || '').trim().toLowerCase()) ||
    regole.voci.includes(String(compito.title || '').trim().toLowerCase());
}

function compitiAllegatiNonTrovati_(compiti, regole) {
  if (regole.modo !== 'SOLO ELENCATI') return [];
  const assegnazioni = compiti.filter(c => c.workType === 'ASSIGNMENT');
  return regole.voci.filter(v => !assegnazioni.some(c =>
    String(c.id || '').trim().toLowerCase() === v || String(c.title || '').trim().toLowerCase() === v));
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
  const rangeUsato = impostaValidazioneDaColonna_(
    sheet, cellaClasse, COL_LISTA_CLASSI, '_CLASSI_CACHE', opzioni, true
  );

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
  const rangeUsato = impostaValidazioneDaColonna_(
    cfg.sheet, cellaArg, COL_LISTA_ARGOMENTI, '_ARGOMENTI_CACHE', opzioni, true
  );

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
  const inizioMs = Date.now();
  const metriche = { richieste: 0, retry: 0, pagine: 0 };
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
    'Dettagli corso', 4, metriche
  );
  const nomeCorsoCompleto = infoCorso.name + (infoCorso.section ? ` (${infoCorso.section})` : '');

  const oraRiferimento = Date.now();
  const reportId = Utilities.getUuid();

  const rawCompiti = fetchAllPages_(
    params => Classroom.Courses.CourseWork.list(cfg.courseId, params),
    'courseWork',
    {
      courseWorkStates: ['PUBLISHED'],
      pageSize: 100,
      fields: 'courseWork(id,title,workType,topicId,dueDate,dueTime,creationTime,alternateLink),nextPageToken'
    },
    'Elenco lavori pubblicati', metriche
  );

  const selezioniNonTrovate = compitiAllegatiNonTrovati_(rawCompiti, cfg.regoleAllegati);
  if (selezioniNonTrovate.length) {
    notifica_('Compiti non riconosciuti', 'Verifica Config!B14: ' + selezioniNonTrovate.join(', ') + '. Nessun report aggiornato.');
    return;
  }
  const rawTopics = cfg.argomentoIncludi !== LABEL_SENZA_ARGOMENTO && rawCompiti.some(cw => cw.topicId) ? fetchAllPages_(
    params => Classroom.Courses.Topics.list(cfg.courseId, params),
    'topic',
    {
      pageSize: 100,
      fields: 'topic(topicId,name),nextPageToken'
    },
    'Elenco argomenti', metriche
  ) : [];
  const mappaTopicNome = {};
  rawTopics.forEach(t => {
    mappaTopicNome[t.topicId] = String(t.name || '').trim();
  });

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

    const dueTimestamp = getDeadlineTimestamp_(cw.dueDate, cw.dueTime);
    mappaCompiti[cw.id] = {
      id: cw.id,
      title: cw.title || 'Senza titolo',
      workType: cw.workType,
      topicName: nomeArgomento || 'Senza argomento',
      dueDateStr: formatDueDate_(cw.dueDate),
      dueTimestamp,
      statoScadenza: classificaScadenza_(dueTimestamp, oraRiferimento),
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

  const rawStudenti = fetchAllPages_(
    params => Classroom.Courses.Students.list(cfg.courseId, params),
    'students',
    {
      pageSize: 100,
      fields: 'students(userId,profile(name(fullName,givenName,familyName),emailAddress)),nextPageToken'
    },
    'Elenco studenti', metriche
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
      inRitardo: 0,
      mancantiScaduti: 0, mancantiAperti: 0, mancantiSenzaScadenza: 0,
      totaleScaduti: 0, consegnatiScaduti: 0
    };

    mappaStudenti[record.userId] = record;
    listaStudenti.push(record);
  });

  listaStudenti.sort((a, b) => {
    const cmpCognome = a.cognome.localeCompare(b.cognome, 'it', { sensitivity: 'base' });
    if (cmpCognome !== 0) return cmpCognome;
    return a.nome.localeCompare(b.nome, 'it', { sensitivity: 'base' });
  });

  const acquisizione = acquisisciConsegneOttimizzate_(
    cfg.courseId, rawCompiti.length, compitiFiltrati, rawStudenti.length,
    cfg.regoleAllegati, metriche
  );
  const rawConsegne = acquisizione.consegne;

  const dettaglioMancantiClasse = [];
  rawConsegne.forEach(sub => {
    const cw = mappaCompiti[sub.courseWorkId];
    const st = mappaStudenti[String(sub.userId)];
    if (!cw || !st) return;
    const stato = classificaConsegna_(cw, sub, cfg.regoleAllegati);
    registraConsegna_(st, cw, stato, sub.late === true);
    if (['Non consegnato', 'Ritirato', 'Consegnato senza allegato'].includes(stato)) {
      dettaglioMancantiClasse.push([
        nomeCorsoCompleto, String(cfg.courseId), st.etichetta, st.email, st.userId,
        stato, cw.title, cw.topicName, cw.dueDateStr, sub.alternateLink || cw.alternateLink,
        String(cw.id), cw.statoScadenza,
        cw.dueTimestamp === null ? '' : new Date(cw.dueTimestamp).toISOString(),
        reportId
      ]);
    }
  });

  // Protegge la scrittura coordinata di report, dettaglio e registro.
  const lock = LockService.getDocumentLock();
  if (!lock || !lock.tryLock(10000)) {
    notifica_('Documento occupato', 'Attendi il completamento dell’operazione in corso e riprova.');
    return;
  }
  let statsSheet, creata;
  try {
    ({ sheet: statsSheet, creata } = scriviFoglioStatistiche_(
      ss, tz, cfg.courseId, nomeCorsoCompleto, cfg, listaStudenti, compitiFiltrati,
      reportId, oraRiferimento
    ));
    scriviFoglioMancanti_(ss, tz, cfg.courseId, dettaglioMancantiClasse);
  } finally {
    try { SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
  }
  ss.setActiveSheet(statsSheet);
  rimuoviFoglio1SeVuoto_(ss);

  const azione = creata ? 'Creata nuova scheda' : 'Aggiornata scheda esistente';
  const durataSecondi = ((Date.now() - inizioMs) / 1000).toFixed(1);
  // Solo contatori aggregati, senza nomi, ID o indirizzi degli studenti.
  const diagnostica = `Richieste Classroom: ${metriche.richieste} (retry: ${metriche.retry}); pagine: ${metriche.pagine}; consegne ricevute: ${acquisizione.recordRicevuti}; strategia: ${acquisizione.strategia}; durata: ${durataSecondi} s.`;
  console.log(diagnostica);
  notifica_(
    'Statistiche aggiornate',
    `${azione}: "${statsSheet.getName()}"\nCorso: ${nomeCorsoCompleto}\nStudenti: ${listaStudenti.length}\nLavori nel filtro: ${compitiFiltrati.length}\n\nAnche "${MISSING_SHEET_NAME}" è stato aggiornato senza cancellare le altre classi.\n\n${diagnostica}`
  );
}

// Il server può restituire meno di pageSize elementi: la stima guida la
// strategia, non promette il numero effettivo di richieste.
function scegliStrategiaConsegne_(totaleCompiti, selezionati, studenti) {
  if (selezionati <= 0) return 'NESSUNA';
  if (selezionati >= totaleCompiti || selezionati > 10 || studenti <= 0) return 'COMPLESSIVA';
  const pagineGlobali = Math.ceil(totaleCompiti * studenti / 100);
  const pagineMirate = selezionati * Math.ceil(studenti / 100);
  return pagineMirate * 2 <= pagineGlobali ? 'MIRATA' : 'COMPLESSIVA';
}

function acquisisciConsegneOttimizzate_(courseId, totaleCompiti, compiti, studenti, regole, metriche) {
  const strategia = scegliStrategiaConsegne_(totaleCompiti, compiti.length, studenti);
  if (strategia === 'NESSUNA') return { strategia, consegne: [], recordRicevuti: 0 };
  const ids = new Set(compiti.map(c => String(c.id)));
  const consegne = [];
  let recordRicevuti = 0;
  const campiBase = 'courseWorkId,userId,state,late,alternateLink';
  function leggi(workId, conAllegati) {
    const campi = campiBase + (conAllegati ? ',assignmentSubmission(attachments)' : '');
    const records = fetchAllPages_(
      params => Classroom.Courses.CourseWork.StudentSubmissions.list(courseId, workId, params),
      'studentSubmissions',
      { pageSize: 100, fields: 'studentSubmissions(' + campi + '),nextPageToken' },
      'Consegne studenti', metriche
    );
    recordRicevuti += records.length;
    for (const sub of records) {
      // Non elaborare consegne di altri lavori anche in modalità complessiva.
      if (ids.has(String(sub.courseWorkId)) && (workId === '-' || String(sub.courseWorkId) === workId)) {
        consegne.push(sub);
      }
    }
  }
  if (strategia === 'MIRATA') {
    for (const compito of compiti) leggi(String(compito.id), richiedeAllegato_(compito, regole));
  } else {
    leggi('-', compiti.some(c => richiedeAllegato_(c, regole)));
  }
  return { strategia, consegne, recordRicevuti };
}

function classificaScadenza_(timestamp, oraRiferimento) {
  if (!Number.isFinite(timestamp)) return SENZA_SCADENZA;
  return timestamp <= oraRiferimento ? SCADUTO : APERTO;
}

function classificaConsegna_(compito, sub, regoleAllegati) {
  if (sub.state === 'CREATED' || sub.state === 'NEW') return 'Non consegnato';
  if (sub.state === 'RECLAIMED_BY_STUDENT') return 'Ritirato';
  if (['TURNED_IN', 'RETURNED', 'STUDENT_EDITED_AFTER_TURN_IN'].includes(sub.state)) {
    const allegati = sub.assignmentSubmission && sub.assignmentSubmission.attachments;
    if (richiedeAllegato_(compito, regoleAllegati) && !(Array.isArray(allegati) && allegati.length > 0)) {
      return 'Consegnato senza allegato';
    }
    return 'Consegnato';
  }
  return 'Altro';
}

function registraConsegna_(st, cw, stato, inRitardo) {
  st.totaleLavori++;
  if (cw.statoScadenza === SCADUTO) st.totaleScaduti++;
  if (stato === 'Consegnato') {
    st.consegnato++;
    if (cw.statoScadenza === SCADUTO) st.consegnatiScaduti++;
    if (inRitardo) { st.inRitardo++; cw.inRitardo++; }
    else cw.puntuali++;
    return;
  }
  const contatore = {
    'Non consegnato': 'daConsegnare',
    'Ritirato': 'ritirati',
    'Consegnato senza allegato': 'noAllegato'
  }[stato];
  if (!contatore) return;
  st[contatore]++;
  cw[contatore]++;
  if (cw.statoScadenza === SCADUTO) st.mancantiScaduti++;
  else if (cw.statoScadenza === APERTO) st.mancantiAperti++;
  else st.mancantiSenzaScadenza++;
}

function scriviFoglioStatistiche_(ss, tz, courseId, nomeCorsoCompleto, cfg, listaStudenti, compitiFiltrati, reportId, oraRiferimento) {
  const numCompitiFiltrati = compitiFiltrati.length;
  const { sheet, creata } = getOrCreateFoglioClasse_(ss, courseId, nomeCorsoCompleto);

  if (sheet.getMaxColumns() < STATS_COLUMNS) {
    sheet.insertColumnsAfter(sheet.getMaxColumns(), STATS_COLUMNS - sheet.getMaxColumns());
  }

  const oldFilter = sheet.getFilter();
  if (oldFilter) oldFilter.remove();
  sheet.getCharts().forEach(ch => sheet.removeChart(ch));
  sheet.getDataRange().breakApart();
  sheet.clear();
  sheet.clearFormats();
  sheet.clearConditionalFormatRules();

  const ora = Utilities.formatDate(new Date(oraRiferimento), tz, 'dd/MM/yyyy HH:mm');
  const descFiltri = costruisciDescrizioneFiltri_(cfg);
  const numStudenti = listaStudenti.length;
  const firstDataRow = 5;
  const lastDataRow = firstDataRow + numStudenti - 1;
  if (sheet.getMaxRows() < lastDataRow) sheet.insertRowsAfter(sheet.getMaxRows(), lastDataRow - sheet.getMaxRows());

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
  const valoriId = listaStudenti.map(s => [String(s.userId).trim()]);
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

  // L'ID resta un testo (anche oltre la precisione numerica di Sheets).
  // È nella stessa riga del riepilogo e viene incluso nel filtro.
  sheet.getRange(STATS_REPORT_ID_CELL).setNumberFormat('@').setValue(reportId);
  sheet.getRange(STATS_SNAPSHOT_CELL).setNumberFormat('@').setValue(new Date(oraRiferimento).toISOString());
  sheet.getRange(4, STATS_STUDENT_ID_COLUMN)
    .setNumberFormat('@').setValue(STATS_STUDENT_ID_HEADER);
  sheet.getRange(firstDataRow, STATS_STUDENT_ID_COLUMN, numStudenti, 1)
    .setNumberFormat('@').setValues(valoriId);

  sheet.getRange(firstDataRow, 1, numStudenti, 1).setHorizontalAlignment('left');
  sheet.getRange(firstDataRow, 2, numStudenti, 5).setNumberFormat('0').setHorizontalAlignment('right');
  sheet.getRange(firstDataRow, 7, numStudenti, 2).setNumberFormat('0.00').setHorizontalAlignment('right');
  sheet.getRange(firstDataRow, 9, numStudenti, 1).setNumberFormat('0').setHorizontalAlignment('right');

  // K:P distingue tutti i lavori da regolarizzare e la percentuale sui soli scaduti.
  const intestazioniScadenze = ['Scaduti da reg.', 'Aperti da reg.', 'Senza scad. da reg.',
    'Tot. lavori scaduti', 'Consegnati scaduti', '% consegnato scaduti'];
  sheet.getRange(4, 11, 1, 6).setValues([intestazioniScadenze])
    .setFontWeight('bold').setBackground('#F3F3F3').setWrap(true).setHorizontalAlignment('center');
  sheet.setRowHeight(4, 42);
  sheet.getRange(2, 11, 1, 6).setValues([['Totale scaduti da reg.', 'Totale aperti da reg.',
    'Totale senza scad.', 'Tot. lavori scaduti', 'Tot. consegnati scaduti', 'Media % scaduti']])
    .setFontWeight('bold').setBackground('#E8EEF5').setWrap(true).setHorizontalAlignment('center');
  sheet.getRange(3, 11, 1, 6).setValues([[
    ...['K','L','M','N','O'].map(c => `=SUM(${c}${firstDataRow}:${c}${lastDataRow})`),
    `=IFERROR(ROUND(AVERAGE(P${firstDataRow}:P${lastDataRow}); 2); "")`
  ]]).setFontWeight('bold').setBackground('#F8FAFC');
  sheet.getRange(firstDataRow, 11, numStudenti, 5).setValues(listaStudenti.map(st => [
    st.mancantiScaduti, st.mancantiAperti, st.mancantiSenzaScadenza, st.totaleScaduti, st.consegnatiScaduti
  ])).setNumberFormat('0');
  sheet.getRange(firstDataRow, 16, numStudenti, 1).setFormulas(listaStudenti.map((_, idx) => {
    const r = firstDataRow + idx;
    return [`=IF(N${r}>0; ROUND(O${r}/N${r}*100; 2); "")`];
  })).setNumberFormat('0.00');
  sheet.getRange('P3').setNumberFormat('0.00');
  for (let col = 11; col <= STATS_COLUMNS; col++) sheet.setColumnWidth(col, 128);
  sheet.setRowHeight(2, 42);

  // L'intervallo include J e tutti i nuovi contatori: ordinare usando questo filtro.
  sheet.getRange(4, 1, numStudenti + 1, STATS_COLUMNS).createFilter();
  sheet.hideColumns(STATS_STUDENT_ID_COLUMN);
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
  const compitiOrdinati = compitiFiltrati
    .map(c => Object.assign({}, c, {
      scaduto: c.statoScadenza === SCADUTO,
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
      ? 'Senza scad. certa'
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
  const headers = MISSING_HEADERS;
  let sheet = ss.getSheetByName(MISSING_SHEET_NAME);
  const righeAltreClassi = [];

  if (!sheet) {
    sheet = ss.insertSheet(MISSING_SHEET_NAME, 1);
  } else {
    if (sheet.getLastRow() >= 1) {
      const larghezza = sheet.getLastColumn();
      if (larghezza < 10) throw new Error('Dettaglio_Mancanti in formato non riconosciuto: creare un backup prima di migrare.');
      const numeroColonne = Math.min(larghezza, headers.length);
      const esistentiHeaders = sheet.getRange(1, 1, 1, numeroColonne).getValues()[0];
      if (!esistentiHeaders.every((h,i) => String(h || '').trim() === headers[i])) {
        throw new Error('Intestazioni Dettaglio_Mancanti non riconosciute: report non aggiornato.');
      }
      if (sheet.getLastRow() >= 2) {
        const esistenti = sheet.getRange(2, 1, sheet.getLastRow() - 1, numeroColonne).getValues();
        esistenti.forEach(r => {
          if (String(r[1] || '').trim() === courseIdStr || !String(r[0] || '').trim()) return;
          const copia = headers.map((_,i) => i < r.length ? String(r[i] ?? '') : '');
          if (r[8] instanceof Date && !isNaN(r[8].getTime())) copia[8] = Utilities.formatDate(r[8], tz, 'dd/MM/yyyy');
          righeAltreClassi.push(copia);
        });
      }
    }
    const oldFilter = sheet.getFilter();
    if (oldFilter) oldFilter.remove();
    sheet.clear();
    sheet.clearFormats();
  }
  if (sheet.getMaxColumns() < headers.length) sheet.insertColumnsAfter(sheet.getMaxColumns(), headers.length - sheet.getMaxColumns());
  const tutteLeRighe = righeAltreClassi.concat(dettaglioMancantiClasse);
  tutteLeRighe.sort((a,b) => String(a[0]).localeCompare(String(b[0]), 'it', {sensitivity:'base'}) ||
    String(a[2]).localeCompare(String(b[2]), 'it', {sensitivity:'base'}) ||
    parseDueDateStrToKey_(a[8], tz) - parseDueDateStrToKey_(b[8], tz));
  if (sheet.getMaxRows() < tutteLeRighe.length + 1) sheet.insertRowsAfter(sheet.getMaxRows(), tutteLeRighe.length + 1 - sheet.getMaxRows());
  sheet.getRange(1,1,1,headers.length).setValues([headers]).setFontWeight('bold').setBackground('#1F4E78').setFontColor('#FFFFFF');
  if (tutteLeRighe.length) {
    for (const col of [2,5,9,11,12,13,14]) sheet.getRange(2,col,tutteLeRighe.length,1).setNumberFormat('@');
    sheet.getRange(2,1,tutteLeRighe.length,headers.length).setValues(tutteLeRighe);
    sheet.getRange(1,1,tutteLeRighe.length+1,headers.length).createFilter();
  }
  sheet.setFrozenRows(1);
  [200,130,220,230,160,175,290,170,100,260,160,150,180,180].forEach((w,i) => sheet.setColumnWidth(i+1,w));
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
    if (statsSheet) targetCourseId = getMetaCourseId_(statsSheet);
  }

  if (!statsSheet || statsSheet.getLastRow() < 5) {
    notifica_(
      'Scheda classe non trovata',
      'Apri la scheda della classe (es. "3A Informatica") oppure seleziona la classe in Config!B2 ed esegui prima "4. Aggiorna statistiche classe".'
    );
    return;
  }

  // Una scheda senza ID del corso o senza la nuova colonna J non è sicura:
  // non recuperiamo destinatari dal nome della classe o dello studente.
  if (!targetCourseId ||
      statsSheet.getMaxColumns() < STATS_COLUMNS ||
      statsSheet.getRange(4, STATS_STUDENT_ID_COLUMN).getValue() !== STATS_STUDENT_ID_HEADER) {
    notifica_(
      'Aggiorna prima la classe',
      'Report precedente o privo di identificativi univoci. Seleziona il corso in Config!B2 ed esegui "4. Aggiorna statistiche classe" prima di preparare o inviare email.'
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

  // Legge soltanto le righe studenti, includendo la colonna tecnica J.
  const numRows = Number(statsSheet.getRange('A3').getValue());
  if (!Number.isInteger(numRows) || numRows <= 0 ||
      numRows > statsSheet.getLastRow() - 4) {
    notifica_('Dati studenti non validi', 'Aggiorna le statistiche della classe prima di continuare.');
    return;
  }
  const reportId = idClassroomTestuale_(statsSheet.getRange(STATS_REPORT_ID_CELL).getValue());
  const snapshot = idClassroomTestuale_(statsSheet.getRange(STATS_SNAPSHOT_CELL).getValue());
  const oraRiferimento = Date.parse(snapshot);
  if (!reportId || !Number.isFinite(oraRiferimento) || oraRiferimento > Date.now()) {
    notifica_('Aggiorna prima la classe', 'Il report non contiene una data di riferimento e un ID report validi.');
    return;
  }
  const righeStats = statsSheet.getRange(5, 1, numRows, STATS_COLUMNS).getValues();
  if (!missingSheet || missingSheet.getLastColumn() < MISSING_HEADERS.length) {
    notifica_('Aggiorna prima la classe', 'Dettaglio_Mancanti assente o incompleto. Rigenera il report.');
    return;
  }

  const intestazioniManc = missingSheet.getRange(1, 1, 1, MISSING_HEADERS.length).getValues()[0];
  if (!MISSING_HEADERS.every((h, i) => String(intestazioniManc[i] || '').trim() === h)) {
    notifica_('Aggiorna prima la classe', 'Dettaglio_Mancanti non ha il formato con ID Corso e ID Studente. Rigenera il report.');
    return;
  }
  const righeManc = missingSheet.getLastRow() >= 2
    ? missingSheet.getRange(2, 1, missingSheet.getLastRow() - 1, MISSING_HEADERS.length).getValues()
    : [];

  let studentiSottoSoglia;
  try {
    studentiSottoSoglia = preparaStudentiSottoSogliaPerId_(
      righeStats, righeManc, targetCourseId, cfg, tz, reportId, oraRiferimento
    );
  } catch (err) {
    notifica_(
      'Dati non coerenti - operazione annullata',
      err.message + '\nRigenera le statistiche della classe prima di preparare o inviare email.'
    );
    return;
  }

  if (studentiSottoSoglia.length === 0) {
    notifica_('Nessun promemoria necessario', `Nel corso "${nomeCorso}" non ci sono studenti sotto soglia con attività scadute e da regolarizzare secondo i filtri. Aggiorna il report per includere le nuove scadenze.`);
    return;
  }

  // Se non ci sono lavori nuovi, nessuna richiesta alla rubrica Classroom.
  // Non usare mai questo controllo per saltare la verifica di un nuovo destinatario.
  let archivioAnteprima;
  try {
    archivioAnteprima = leggiRegistroNotifiche_(ss);
    if (!filtraNotificheGiaRegistrate_(studentiSottoSoglia, targetCourseId, archivioAnteprima).destinatari.length) {
      notifica_('Nessun nuovo promemoria', 'Le attività eleggibili sono già registrate. Nessuna verifica indirizzi necessaria.');
      return;
    }
  } catch (err) {
    notifica_('Registro non valido - operazione annullata', err.message);
    return;
  }

  // La fonte dell'indirizzo è l'elenco studenti aggiornato di Classroom.
  // Non fidarsi di email copiate o modificate nel foglio dei mancanti.
  let studentiAttuali;
  try {
    studentiAttuali = fetchAllPages_(
      params => Classroom.Courses.Students.list(targetCourseId, params),
      'students',
      { pageSize: 100, fields: 'students(userId,profile(emailAddress)),nextPageToken' },
      'Verifica destinatari per ID studente'
    );
  } catch (err) {
    notifica_('Verifica destinatari non riuscita', 'Non è stato possibile verificare gli indirizzi in Classroom. Nessuna email o bozza è stata generata.');
    return;
  }

  const { destinatari: verificati, esclusi } = associaEmailPerId_(studentiSottoSoglia, studentiAttuali);
  if (!verificati.length) {
    notifica_('Nessun destinatario verificato', esclusi.map(s => `${s.nome}: ${s.motivo}`).join('\n'));
    return;
  }

  let anteprima;
  try {
    anteprima = filtraNotificheGiaRegistrate_(verificati, targetCourseId, archivioAnteprima);
  } catch (err) {
    notifica_('Registro non valido - operazione annullata', err.message);
    return;
  }
  if (!anteprima.destinatari.length) {
    notifica_('Nessun nuovo promemoria', 'Le attività eleggibili sono già registrate come notificate, in bozza o da verificare. Non verranno ripetute automaticamente.');
    return;
  }
  const oggetto = (cfg.oggettoEmail || 'Promemoria consegne mancanti - {{CORSO}}').replace(/\{\{CORSO\}\}/g, nomeCorso);
  if (modalita !== 'BOZZA' && modalita !== 'INVIO') {
    notifica_('Modalità non valida', 'Nessuna notifica generata.');
    return;
  }

  // Una finestra alert sospende lo script: non mantenere un lock durante la conferma.
  if (modalita === 'INVIO') {
    const quotaResidua = MailApp.getRemainingDailyQuota();
    if (anteprima.destinatari.length > quotaResidua) {
      notifica_('Quota email insufficiente', 'Usa le bozze oppure riprova quando la quota sarà disponibile.');
      return;
    }
    const ui = SpreadsheetApp.getUi();
    const lista = anteprima.destinatari.slice(0,8).map(d =>
      `- ${d.nome} <${d.email}> (${d.percScaduti}% sui lavori scaduti; ${d.lavori.length} nuovi)`).join('\n');
    const extra = anteprima.destinatari.length > 8 ? '\n... e altri ' + (anteprima.destinatari.length - 8) : '';
    const risposta = ui.alert('Conferma invio email dirette',
      `Classe: ${nomeCorso}\nNuovi promemoria: ${anteprima.destinatari.length}\nAttività già registrate escluse: ${anteprima.saltati}\nOggetto: ${oggetto}\n\n${lista}${extra}\n\nProcedere?`,
      ui.ButtonSet.YES_NO);
    if (risposta !== ui.Button.YES) return;
  }

  const lock = LockService.getDocumentLock();
  if (!lock || !lock.tryLock(10000)) {
    notifica_('Documento occupato', 'Un’altra operazione è in corso. Riprova tra poco.');
    return;
  }

  let creati = 0, saltati = anteprima.saltati, preparati = 0;
  const errori = [];
  try {
    // Se il report è stato rigenerato durante la conferma, non usare l'anteprima.
    if (statsSheet.getRange(STATS_REPORT_ID_CELL).getValue() !== reportId ||
        statsSheet.getRange(STATS_SNAPSHOT_CELL).getValue() !== snapshot) {
      throw new Error('Il report è cambiato: aggiorna e riapri la procedura.');
    }
    // Rilettura sotto lock: un’altra esecuzione potrebbe avere registrato le stesse attività.
    const archivio = leggiRegistroNotifiche_(ss);
    const finale = filtraNotificheGiaRegistrate_(anteprima.destinatari, targetCourseId, archivio);
    saltati += finale.saltati;
    preparati = finale.destinatari.length;
    if (modalita === 'INVIO' && preparati > MailApp.getRemainingDailyQuota()) throw new Error('Quota insufficiente al momento dell’invio.');

    if (preparati) {
      const registro = getOrCreateRegistroNotifiche_(ss);
      for (const studente of finale.destinatari) {
        const { textBody, htmlBody } = costruisciCorpoEmail_(studente, nomeCorso, cfg.firmaEmail);
        // Persistenza prima di Gmail: in caso di interruzione, IN_CORSO impedisce il reinvio.
        const prenotazione = prenotaNotifica_(registro, targetCourseId, studente, modalita);
        try {
          if (modalita === 'BOZZA') GmailApp.createDraft(studente.email, oggetto, textBody, {htmlBody});
          else GmailApp.sendEmail(studente.email, oggetto, textBody, {htmlBody});
        } catch (err) {
          aggiornaStatoNotifica_(registro, prenotazione, 'DA_VERIFICARE');
          errori.push(studente.nome + ': esito incerto, controllare Gmail e il registro.');
          continue;
        }
        // Se questa scrittura fallisce, le prenotazioni rimangono bloccanti.
        // Interrompere il lotto: non riprovare automaticamente una chiamata Gmail.
        aggiornaStatoNotifica_(registro, prenotazione, modalita === 'BOZZA' ? 'BOZZA_CREATA' : 'INVIATA');
        creati++;
      }
    }
  } catch (err) {
    errori.push('Operazione interrotta: ' + err.message + '. Verifica Gmail e Registro_Notifiche prima di riprovare.');
  } finally {
    try { SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
  }

  let riepilogo = `Classe: ${nomeCorso}\n${modalita === 'BOZZA' ? 'Bozze create' : 'Email inviate'}: ${creati} su ${preparati}.\nAttività già registrate, saltate: ${saltati}.`;
  if (esclusi.length) riepilogo += '\n\nDestinatari non verificati:\n' + esclusi.map(s => s.nome + ': ' + s.motivo).join('\n');
  if (errori.length) riepilogo += '\n\nAvvisi:\n' + errori.join('\n');
  notifica_(errori.length ? 'Operazione con avvisi' : 'Operazione completata', riepilogo);
}

// Gli ID Classroom sono stringhe opache: non convertirli mai in numeri.
function idClassroomTestuale_(valore) {
  return typeof valore === 'string' ? valore.trim() : '';
}

// Funzione di sola elaborazione: valida la relazione corso -> studente -> lavori.
// Il nome è soltanto un'etichetta e un controllo di coerenza, non una chiave.
function preparaStudentiSottoSogliaPerId_(righeStats, righeManc, courseId, cfg, tz, reportId, oraRiferimento) {
  const studenti = new Map();
  const stati = new Map([
    ['Non consegnato', 'daConsegnare'],
    ['Ritirato', 'ritirati'],
    ['Consegnato senza allegato', 'noAllegato']
  ]);
  if (!reportId || !Number.isFinite(oraRiferimento)) throw new Error('Report privo di riferimento temporale.');
  for (const r of righeStats) {
    const userId = idClassroomTestuale_(r[9]);
    const nome = String(r[0] || '').trim();
    if (!userId || !nome || studenti.has(userId)) throw new Error('ID studente mancante, non testuale o duplicato.');
    const contatori = [r[1], r[2], r[3], r[4], r[5], ...r.slice(10,15)];
    if (contatori.length !== 10 || contatori.some(v => typeof v !== 'number' || !Number.isInteger(v) || v < 0) ||
        r[2]+r[3]+r[4]+r[5] > r[1] || r[10]+r[11]+r[12] !== r[3]+r[4]+r[5] ||
        r[13] > r[1] || r[14] > r[2] || r[14]+r[10] > r[13] || r[11]+r[12] > r[1]-r[13]) {
      throw new Error('Contatori del report non validi.');
    }
    const verificaPerc = (p,c,t) => typeof p === 'number' && Number.isFinite(p) && p >= 0 && p <= 100 &&
      Math.abs(p-(t>0?c/t*100:0)) <= 0.005001;
    if (!verificaPerc(r[7],r[2],r[1]) || (r[13]>0 ? !verificaPerc(r[15],r[14],r[13]) : r[15] !== '')) {
      throw new Error('Percentuali del report non coerenti.');
    }
    studenti.set(userId, {
      userId, nome, totaleLavori:r[1], consegnato:r[2], noAllegato:r[3], daConsegnare:r[4], ritirati:r[5], percConsegnato:r[7],
      mancantiScaduti:r[10], mancantiAperti:r[11], mancantiSenzaScadenza:r[12], totaleScaduti:r[13],
      consegnatiScaduti:r[14], percScaduti:r[15], haDettagli:false, lavori:[],
      idCompiti: new Set(), conteggiDettagli:{daConsegnare:0,ritirati:0,noAllegato:0,mancantiScaduti:0,mancantiAperti:0,mancantiSenzaScadenza:0}
    });
  }
  for (const r of righeManc) {
    if (String(r[1] || '').trim() !== courseId) continue;
    if (idClassroomTestuale_(r[1]) !== courseId || idClassroomTestuale_(r[13]) !== reportId) {
      throw new Error('Il dettaglio non appartiene alla stessa generazione del report.');
    }
    const studente = studenti.get(idClassroomTestuale_(r[4]));
    const workId = idClassroomTestuale_(r[10]);
    const stato = String(r[5] || '').trim();
    const statoScadenza = String(r[11] || '').trim();
    const dataUtc = idClassroomTestuale_(r[12]);
    const timestamp = dataUtc ? Date.parse(dataUtc) : null;
    if (!studente || !workId || studente.idCompiti.has(workId) ||
        String(r[2] || '').trim() !== studente.nome || !stati.has(stato) ||
        (dataUtc && !Number.isFinite(timestamp)) || classificaScadenza_(timestamp,oraRiferimento) !== statoScadenza) {
      throw new Error('Record del dettaglio non valido, duplicato o non coerente con il report.');
    }
    studente.idCompiti.add(workId);
    studente.conteggiDettagli[stati.get(stato)]++;
    const chiave = statoScadenza === SCADUTO ? 'mancantiScaduti' : statoScadenza === APERTO ? 'mancantiAperti' : 'mancantiSenzaScadenza';
    studente.conteggiDettagli[chiave]++;
    // Nessun promemoria per lavori aperti o privi di scadenza certa.
    if (statoScadenza !== SCADUTO || (!cfg.includiRitiratiNoAllegato && stato !== 'Non consegnato')) continue;
    studente.lavori.push({
      workId, stato, statoScadenza,
      titolo:String(r[6] || '').trim(), argomento:String(r[7] || '').trim(),
      scadenza:r[8] instanceof Date && !isNaN(r[8].getTime()) ? Utilities.formatDate(r[8],tz,'dd/MM/yyyy') : String(r[8] || '').trim(),
      link:String(r[9] || '').trim()
    });
  }
  const risultati = [];
  for (const st of studenti.values()) {
    for (const chiave of Object.keys(st.conteggiDettagli)) {
      if (st[chiave] !== st.conteggiDettagli[chiave]) throw new Error('Contatori e dettaglio non coincidono per tutti gli ID.');
    }
    st.haDettagli = st.lavori.length > 0;
    if (st.totaleScaduti > 0 && st.percScaduti < cfg.sogliaEmail && st.haDettagli) risultati.push(st);
  }
  return risultati;
}

function chiaveNotifica_(courseId, userId, workId) {
  if (![courseId,userId,workId].every(v => typeof v === 'string' && v.trim() && v === v.trim())) {
    throw new Error('Identificativi del promemoria non validi.');
  }
  return JSON.stringify([courseId,userId,workId]);
}

function leggiRegistroNotifiche_(ss) {
  const sheet = ss.getSheetByName(REGISTRO_NOTIFICHE);
  if (!sheet) return new Set();
  if (sheet.getLastRow() < 1 || sheet.getLastColumn() < REGISTRO_HEADERS.length ||
      !sheet.getRange(1,1,1,REGISTRO_HEADERS.length).getValues()[0].every((v,i) => v === REGISTRO_HEADERS[i])) {
    throw new Error('Registro_Notifiche non riconosciuto. Non eliminarlo: controllare i dati.');
  }
  const righe = sheet.getLastRow() > 1 ? sheet.getRange(2,1,sheet.getLastRow()-1,REGISTRO_HEADERS.length).getValues() : [];
  const chiavi = new Set();
  for (const r of righe) {
    if (r.every(v=>v==='')) throw new Error('Riga vuota nel registro: controllare il foglio.');
    const k = chiaveNotifica_(r[1],r[2],r[3]);
    if (r[0] !== k || !STATI_REGISTRO.has(r[5]) || !['BOZZA','INVIO'].includes(r[4]) || chiavi.has(k)) {
      throw new Error('Registro incoerente: nessun invio eseguito.');
    }
    chiavi.add(k); // Anche IN_CORSO e DA_VERIFICARE bloccano duplicati.
  }
  return chiavi;
}

function getOrCreateRegistroNotifiche_(ss) {
  let sheet = ss.getSheetByName(REGISTRO_NOTIFICHE);
  if (!sheet) {
    sheet = ss.insertSheet(REGISTRO_NOTIFICHE);
    sheet.getRange(1,1,1,REGISTRO_HEADERS.length).setValues([REGISTRO_HEADERS]).setFontWeight('bold').setBackground('#1F4E78').setFontColor('#FFFFFF');
    sheet.setFrozenRows(1);
    SpreadsheetApp.flush();
  }
  return sheet;
}

function filtraNotificheGiaRegistrate_(destinatari, courseId, archivio) {
  let saltati = 0;
  const risultati = [];
  // deduplica anche all'interno del lotto corrente.
  const chiavi = new Set(archivio);
  for (const studente of destinatari) {
    const lavori = [];
    for (const lavoro of studente.lavori) {
      const k = chiaveNotifica_(courseId,studente.userId,lavoro.workId);
      if (chiavi.has(k)) { saltati++; continue; }
      chiavi.add(k);
      lavori.push(lavoro);
    }
    if (lavori.length) risultati.push({...studente,lavori});
  }
  return {destinatari:risultati,saltati};
}

// Chiamare soltanto con DocumentLock acquisito. Scrivere PRIMA di eseguire Gmail.
function prenotaNotifica_(sheet, courseId, studente, modalita) {
  const ora = new Date().toISOString();
  const righe = studente.lavori.map(l => [
    chiaveNotifica_(courseId,studente.userId,l.workId),courseId,studente.userId,l.workId,modalita,'IN_CORSO',ora
  ]);
  if (!righe.length) throw new Error('Nessun nuovo lavoro da registrare.');
  const prima = sheet.getLastRow()+1;
  const ultima = prima+righe.length-1;
  if (sheet.getMaxRows()<ultima) sheet.insertRowsAfter(sheet.getMaxRows(),ultima-sheet.getMaxRows());
  sheet.getRange(prima,1,righe.length,REGISTRO_HEADERS.length).setNumberFormat('@').setValues(righe);
  SpreadsheetApp.flush();
  return {prima,numero:righe.length};
}

function aggiornaStatoNotifica_(sheet,prenotazione,stato) {
  if (!STATI_REGISTRO.has(stato)) throw new Error('Stato del registro non valido.');
  const ora = new Date().toISOString();
  sheet.getRange(prenotazione.prima,6,prenotazione.numero,2).setNumberFormat('@')
    .setValues(Array.from({length:prenotazione.numero},()=>[stato,ora]));
  SpreadsheetApp.flush();
}

function emailSingolaValida_(email) {
  // Gmail accetta liste di destinatari: qui ne consentiamo uno solo.
  return /^[^\s@,;<>"()]+@[^\s@,;<>"()]+$/.test(email);
}

// Associa ciascun ID all'indirizzo attuale di Classroom. Un indirizzo
// ambiguo, assente o non disponibile non viene mai sostituito dal nome.
function associaEmailPerId_(studentiSottoSoglia, studentiAttuali) {
  const profiliPerId = new Map();
  const idAmbigui = new Set();
  const idPerEmail = new Map();
  const emailAmbigue = new Set();

  for (const st of studentiAttuali) {
    const id = idClassroomTestuale_(st.userId);
    if (!id) continue;
    const email = String((st.profile || {}).emailAddress || '').trim();
    if (profiliPerId.has(id)) idAmbigui.add(id);
    else profiliPerId.set(id, email);

    if (emailSingolaValida_(email)) {
      const chiave = email.toLowerCase();
      if (idPerEmail.has(chiave) && idPerEmail.get(chiave) !== id) {
        emailAmbigue.add(chiave);
      } else {
        idPerEmail.set(chiave, id);
      }
    }
  }

  const destinatari = [];
  const esclusi = [];
  for (const studente of studentiSottoSoglia) {
    const id = studente.userId;
    const email = profiliPerId.get(id) || '';
    let motivo = '';
    if (!studente.haDettagli) motivo = 'Nessun dettaglio da regolarizzare associato all’ID';
    else if (!profiliPerId.has(id)) motivo = 'ID non presente nella classe attuale';
    else if (idAmbigui.has(id)) motivo = 'ID duplicato nella risposta di Classroom';
    else if (!emailSingolaValida_(email)) motivo = 'Email non disponibile o non valida';
    else if (emailAmbigue.has(email.toLowerCase())) motivo = 'Email condivisa da più ID';
    if (motivo) esclusi.push({ ...studente, motivo });
    else destinatari.push({ ...studente, email });
  }
  return { destinatari, esclusi };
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

  const percStr = studente.percScaduti.toFixed(2).replace('.', ',');

  const textBody =
    `Ciao ${studente.nome},\n\n` +
    `ti scrivo un promemoria per il corso "${nomeCorso}".\n` +
     `Alla data del report risultano regolari ${studente.consegnatiScaduti} lavori su ${studente.totaleScaduti} lavori scaduti (${percStr}%). I lavori non scaduti non incidono su questa percentuale.\n\n` +
     `Nuove attività scadute da regolarizzare (non già registrate dal sistema):\n${elencoTesto}\n\n` +
    `Ti invito a completare o verificare le consegne su Google Classroom appena possibile.` +
    rigaFirma;

  const htmlBody =
    `<div style="font-family:Arial,sans-serif;font-size:14px;color:#1e293b;line-height:1.5;">` +
    `<p>Ciao <strong>${escapeHtml_(studente.nome)}</strong>,</p>` +
    `<p>ti scrivo un promemoria per il corso <strong>${escapeHtml_(nomeCorso)}</strong>.<br>` +
     `Alla data del report risultano regolari <strong>${studente.consegnatiScaduti} lavori su ${studente.totaleScaduti} lavori scaduti (${percStr}%)</strong>. I lavori non scaduti non incidono su questa percentuale.</p>` +
    `<p><strong>Nuove attività scadute da regolarizzare (non già registrate dal sistema):</strong></p>` +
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
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const ui = SpreadsheetApp.getUi();
  const daEliminare = ss.getSheets().filter(s => ![CONFIG_SHEET_NAME, REGISTRO_NOTIFICHE].includes(s.getName()));
  if (!daEliminare.length) { notifica_('Nessun report da eliminare', 'Config e Registro_Notifiche vengono conservati.'); return; }
  const anteprima = daEliminare.slice(0,12).map(s => '- ' + s.getName()).join('\n');
  const extra = daEliminare.length > 12 ? '\n... e altri ' + (daEliminare.length - 12) : '';
  const risposta = ui.alert('Conferma eliminazione fogli',
    `Eliminare definitivamente ${daEliminare.length} fogli?\n${anteprima}${extra}\n\nConfig e Registro_Notifiche vengono conservati.`,
    ui.ButtonSet.YES_NO);
  if (risposta !== ui.Button.YES) return;
  const lock = LockService.getDocumentLock();
  if (!lock || !lock.tryLock(10000)) { notifica_('Documento occupato', 'Riprova tra poco.'); return; }
  let eliminati = 0;
  const errori = [];
  try {
    const confermati = new Set(daEliminare.map(s => s.getSheetId()));
    let superstite = ss.getSheetByName(CONFIG_SHEET_NAME) || ss.getSheetByName(REGISTRO_NOTIFICHE);
    if (!superstite) superstite = ss.insertSheet(generaNomeFoglioUnico_(ss, 'Foglio1', null), 0);
    if (superstite.isSheetHidden()) superstite.showSheet();
    ss.setActiveSheet(superstite);
    for (const sheet of ss.getSheets()) {
      if (!confermati.has(sheet.getSheetId()) || [CONFIG_SHEET_NAME, REGISTRO_NOTIFICHE].includes(sheet.getName())) continue;
      try { ss.deleteSheet(sheet); eliminati++; }
      catch (err) { errori.push(sheet.getName() + ': ' + err.message); }
    }
  } finally { try { SpreadsheetApp.flush(); } finally { lock.releaseLock(); } }
  notifica_('Pulizia completata', `Fogli eliminati: ${eliminati}. Registro_Notifiche conservato.` + (errori.length ? '\n' + errori.join('\n') : ''));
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
  return nome === CONFIG_SHEET_NAME || nome === MISSING_SHEET_NAME || nome === REGISTRO_NOTIFICHE;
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
  assicuraConfigAvanzata_(sheet);
  const valori = sheet.getRange(2, 2, 13, 1).getValues().map(r => r[0]);

  const rawClasse = String(valori[0] || '').trim();
  const idxPipe = rawClasse.lastIndexOf('|');
  const courseId = idxPipe !== -1 ? rawClasse.substring(idxPipe + 1).trim() : rawClasse;
  const nomeCorsoFallback = idxPipe !== -1 ? rawClasse.substring(0, idxPipe).trim() : '';

  const argomentoIncludi = String(valori[1] || LABEL_TUTTI).trim();
  const rawEscludi = String(valori[2] || '');
  const argomentiEsclusi = rawEscludi
    .split(',')
    .map(s => s.trim().toLowerCase())
    .filter(Boolean);

  const campoData = String(valori[3] || LABEL_CAMPO_SCADENZA).trim();
  const dataInizioVal = valori[4];
  const dataFineVal = valori[5];
  const includiSenzaScadenza = String(valori[6] || 'SI').trim().toUpperCase() === 'SI';

  const sogliaRaw = valori[7];
  const sogliaEmail = (sogliaRaw === '' || sogliaRaw === null) ? 50 : Number(String(sogliaRaw).replace(',', '.'));
  const includiRitiratiNoAllegato = String(valori[8] || 'SI').trim().toUpperCase() === 'SI';

  const oggettoEmail = String(valori[9] || '').trim();
  const firmaEmail = String(valori[10] || '').trim();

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
    firmaEmail,
    regoleAllegati: leggiRegoleAllegati_(valori[11], valori[12])
  };
}

function fetchAllPages_(apiFn, listKey, baseParams, descrizione, metriche) {
  const risultati = [];
  const tokenLetti = new Set();
  let pageToken = null;
  do {
    const params = Object.assign({}, baseParams || {});
    if (pageToken) {
      params.pageToken = pageToken;
    }
    const risposta = chiamataConRetry_(() => apiFn(params), descrizione, 4, metriche);
    if (metriche) metriche.pagine++;
    if (risposta && Array.isArray(risposta[listKey])) {
      Array.prototype.push.apply(risultati, risposta[listKey]);
    }
    pageToken = (risposta && risposta.nextPageToken) ? risposta.nextPageToken : null;
    if (pageToken && tokenLetti.has(pageToken)) throw new Error(`Paginazione API ripetuta durante "${descrizione}".`);
    if (pageToken) tokenLetti.add(pageToken);
  } while (pageToken);
  return risultati;
}

function chiamataConRetry_(fn, descrizione, maxTentativi = 4, metriche) {
  for (let tentativo = 0; tentativo < maxTentativi; tentativo++) {
    try {
      if (metriche) {
        metriche.richieste++;
        if (tentativo > 0) metriche.retry++;
      }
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
  // Classroom REST specifica data e ora in UTC. Un oggetto TimeOfDay
  // presente con campi omessi rappresenta componenti pari a zero.
  // Se manca data o ora, non si presume una scadenza: niente solleciti.
  if (!dueDate || !dueTime || typeof dueTime !== 'object') return null;
  const { year, month, day } = dueDate;
  const h = dueTime.hours ?? 0, m = dueTime.minutes ?? 0, sec = dueTime.seconds ?? 0;
  const nanos = dueTime.nanos ?? 0;
  if (![year,month,day,h,m,sec,nanos].every(Number.isInteger) || year < 100 || year > 9999 ||
      month < 1 || month > 12 || day < 1 || day > 31 || h < 0 || h > 23 ||
      m < 0 || m > 59 || sec < 0 || sec > 59 || nanos < 0 || nanos > 999999999) return null;
  const ms = Date.UTC(year, month - 1, day, h, m, sec, Math.ceil(nanos / 1000000));
  const data = new Date(Date.UTC(year, month - 1, day));
  return data.getUTCFullYear() === year && data.getUTCMonth() === month - 1 && data.getUTCDate() === day
    ? ms : null;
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
  parti.push('Obbligo allegati: ' + (cfg.regoleAllegati ? cfg.regoleAllegati.modo : 'NO'));
  return parti.join(' ; ');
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

function testoDropdownLetterale_(valore) {
  // Rich text contiene testo letterale: nessuna interpretazione di un
  // "=" iniziale come formula o conversione di un nome numerico in numero.
  return SpreadsheetApp.newRichTextValue().setText(String(valore)).build();
}

function impostaValidazioneDaColonna_(sheet, targetCell, colIndex, header, opzioni, allowInvalid) {
  const valori = [...new Set(opzioni.map(String))].filter(v => v !== '');
  if (!valori.length) throw new Error('Nessuna opzione disponibile per il menu a tendina.');
  const corrente = pulisciEtichettaOpzione_(targetCell.getDisplayValue());
  const selezione = valori.includes(corrente) ? corrente : valori[0];

  const maxCols = sheet.getMaxColumns();
  if (maxCols < colIndex) sheet.insertColumnsAfter(maxCols, colIndex - maxCols);
  const righeNecessarie = valori.length + 1;
  const maxRows = sheet.getMaxRows();
  if (maxRows < righeNecessarie) sheet.insertRowsAfter(maxRows, righeNecessarie - maxRows);

  // Rimuovi la dipendenza dal vecchio intervallo PRIMA di modificarlo.
  targetCell.clearDataValidations();
  SpreadsheetApp.flush();
  sheet.showColumns(colIndex);
  try {
    const cache = sheet.getRange(1, colIndex, sheet.getMaxRows(), 1);
    cache.clearDataValidations();
    cache.clearContent();
    const rangeScrittura = sheet.getRange(1, colIndex, righeNecessarie, 1);
    rangeScrittura.setNumberFormat('@');
    rangeScrittura.setRichTextValues([header, ...valori].map(v => [testoDropdownLetterale_(v)]));
    SpreadsheetApp.flush();

    const rangeLista = sheet.getRange(2, colIndex, valori.length, 1);
    const scritti = rangeLista.getValues().map(r => r[0]);
    if (scritti.some((v, i) => typeof v !== 'string' || v !== valori[i])) {
      throw new Error('Menu a tendina: la lista scritta in Config non coincide con le opzioni attese.');
    }

    // Imposta e sincronizza un valore che esiste davvero nella lista
    // PRIMA di collegare la nuova regola di convalida.
    targetCell.setNumberFormat('@');
    targetCell.setRichTextValue(testoDropdownLetterale_(selezione));
    SpreadsheetApp.flush();
    if (targetCell.getValue() !== selezione) {
      throw new Error('Menu a tendina: impossibile impostare la selezione come testo.');
    }

    // Per le liste comuni non mantenere un riferimento alla cache:
    // elimina una possibile causa degli avvisi dopo il ripristino di Config.
    // Per elenchi lunghi mantieni la convalida da intervallo.
    const builder = SpreadsheetApp.newDataValidation();
    if (valori.length <= 100) builder.requireValueInList(scritti, true);
    else builder.requireValueInRange(rangeLista, true);
    const regola = builder.setAllowInvalid(Boolean(allowInvalid)).build();
    targetCell.setDataValidation(regola);
    SpreadsheetApp.flush();
    return rangeLista.getA1Notation();
  } finally {
    sheet.hideColumns(colIndex);
  }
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