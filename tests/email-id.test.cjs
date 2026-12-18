const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname,'../code.gs'),'utf8');
const A='123456789012345678901', B='123456789012345678902', C='123456789012345678903';
const COURSE='900000000000000000001', OTHER='900000000000000000002';
const REPORT='report-test-1', SNAP=Date.UTC(2025,0,10,12), SNAP_ISO=new Date(SNAP).toISOString();
const OLD=new Date(SNAP-60*60*1000).toISOString(), FUTURE=new Date(SNAP+60*60*1000).toISOString();
const name='ROSSI MARIO';
const headers=['Classe','ID Corso','Studente','Email','ID Studente','Stato','Compito','Argomento','Scadenza','Link Classroom','ID Compito','Stato Scadenza','Scadenza UTC','ID Report'];
const ledgerHeaders=['Chiave','ID Corso','ID Studente','ID Compito','Modalita','Stato','Aggiornato UTC'];
const cfg={courseId:COURSE,sogliaEmail:80,includiRitiratiNoAllegato:true,oggettoEmail:'Promemoria {{CORSO}}',firmaEmail:'',regoleAllegati:{modo:'NO',voci:[]}};
function pct(n,t){return t?Math.round(n/t*10000)/100:'';}
function stat(id,o={}){
 const x={total:5,delivered:1,noAttachment:0,missing:4,reclaimed:0,label:name,late:0,overdue:2,open:1,undated:1,totalDue:3,deliveredDue:1,...o};
 return [x.label,x.total,x.delivered,x.noAttachment,x.missing,x.reclaimed,pct(x.missing,x.total)||0,pct(x.delivered,x.total)||0,x.late,id,x.overdue,x.open,x.undated,x.totalDue,x.deliveredDue,pct(x.deliveredDue,x.totalDue)];
}
function detail(id, work, o={}){
 const v={state:'Non consegnato',course:COURSE,label:name,email:'old@example.test',phase:'Scaduto',utc:OLD,report:REPORT,title:work,...o};
 return ['Classe di prova',v.course,v.label,v.email,id,v.state,v.title,'Topic','10/01/2025','https://classroom.google.com/',work,v.phase,v.utc,v.report];
}
function detailsFor(id, prefix){return [
 detail(id,prefix+'1'),detail(id,prefix+'2'),
 detail(id,prefix+'3',{phase:'Non scaduto',utc:FUTURE}),
 detail(id,prefix+'4',{phase:'Senza scadenza certa',utc:''})
];}
const stats=[stat(A),stat(B)];
const missing=[...detailsFor(A,'A'),...detailsFor(B,'B'),detail(A,'OTHER',{course:OTHER})];
const roster=[{userId:A,profile:{emailAddress:'m1@example.test'}},{userId:B,profile:{emailAddress:'m2@example.test'}}];
const ctx=vm.createContext({console,Utilities:{formatDate(){return '10/01/2025';},sleep(){}}});
vm.runInContext(source,ctx);
const plain=x=>JSON.parse(JSON.stringify(x));
const prep=(r=stats,d=missing,c=cfg,report=REPORT,snapshot=SNAP)=>plain(ctx.preparaStudentiSottoSogliaPerId_(r,d,COURSE,c,'Europe/Rome',report,snapshot));
const assoc=(r=prep(),live=roster)=>plain(ctx.associaEmailPerId_(r,live));
let count=0;
function test(label,fn){fn();count++;console.log('PASS',label);}

test('deadline UTC: ore/minuti omessi zero, non fine giornata',()=>{
 assert.equal(ctx.getDeadlineTimestamp_({year:2025,month:1,day:10},{hours:12}),SNAP);
 assert.equal(ctx.getDeadlineTimestamp_({year:2025,month:1,day:10},{}),Date.UTC(2025,0,10));
 assert.equal(ctx.getDeadlineTimestamp_({year:2025,month:1,day:10},{hours:0,minutes:1,seconds:0}),Date.UTC(2025,0,10,0,1));
});
test('date incomplete/invalide e limite esatto',()=>{
 for(const [d,t] of [[undefined,{}],[{year:2025,month:1,day:10},undefined],[{year:2025,month:2,day:30},{}],[{year:2025,month:1,day:10},{hours:24}]]){
  assert.equal(ctx.getDeadlineTimestamp_(d,t),null);
 }
 assert.equal(ctx.classificaScadenza_(SNAP,SNAP),'Scaduto');
 assert.equal(ctx.classificaScadenza_(SNAP+1,SNAP),'Non scaduto');
 assert.equal(ctx.classificaScadenza_(null,SNAP),'Senza scadenza certa');
 assert.equal(ctx.classificaScadenza_(NaN,SNAP),'Senza scadenza certa');
});
test('allegati: NO, SI, SOLO ELENCATI per ID o titolo esatto',()=>{
 const work={workType:'ASSIGNMENT',id:'001',title:'Relazione A'};
 const sub={state:'TURNED_IN',assignmentSubmission:{attachments:[]}};
 assert.equal(ctx.classificaConsegna_(work,sub,ctx.leggiRegoleAllegati_('NO','')),'Consegnato');
 assert.equal(ctx.classificaConsegna_(work,sub,ctx.leggiRegoleAllegati_('SI','')),'Consegnato senza allegato');
 assert.equal(ctx.classificaConsegna_(work,sub,ctx.leggiRegoleAllegati_('SOLO ELENCATI','001\nAltro')),'Consegnato senza allegato');
 assert.equal(ctx.classificaConsegna_(work,sub,ctx.leggiRegoleAllegati_('SOLO ELENCATI',' relazione a ')),'Consegnato senza allegato');
 assert.equal(ctx.classificaConsegna_(work,sub,ctx.leggiRegoleAllegati_('SOLO ELENCATI','Relazione')),'Consegnato');
 assert.equal(ctx.classificaConsegna_({...work,workType:'SHORT_ANSWER_QUESTION'},sub,ctx.leggiRegoleAllegati_('SI','')),'Consegnato');
 assert.equal(ctx.classificaConsegna_(work,{state:'RETURNED',assignmentSubmission:{attachments:[{}]}},ctx.leggiRegoleAllegati_('SI','')),'Consegnato');
 assert.throws(()=>ctx.leggiRegoleAllegati_('SOLO ELENCATI',''));
 assert.throws(()=>ctx.leggiRegoleAllegati_('FORSE',''));
});
test('aggregazione indipendente scaduti, aperti, senza scadenza e ritardi',()=>{
 const st={totaleLavori:0,consegnato:0,noAllegato:0,daConsegnare:0,ritirati:0,inRitardo:0,mancantiScaduti:0,mancantiAperti:0,mancantiSenzaScadenza:0,totaleScaduti:0,consegnatiScaduti:0};
 const w=phase=>({statoScadenza:phase,noAllegato:0,daConsegnare:0,ritirati:0,puntuali:0,inRitardo:0});
 ctx.registraConsegna_(st,w('Scaduto'),'Non consegnato',false);
 ctx.registraConsegna_(st,w('Non scaduto'),'Ritirato',false);
 ctx.registraConsegna_(st,w('Senza scadenza certa'),'Consegnato senza allegato',false);
 ctx.registraConsegna_(st,w('Scaduto'),'Consegnato',true);
 ctx.registraConsegna_(st,w('Non scaduto'),'Consegnato',false);
 assert.deepEqual([st.totaleLavori,st.consegnato,st.totaleScaduti,st.consegnatiScaduti,st.mancantiScaduti,st.mancantiAperti,st.mancantiSenzaScadenza,st.inRitardo],[5,2,2,1,1,1,1,1]);
});
test('omonimi: ID lunghi, dettagli isolati e solo compiti scaduti',()=>{
 const recipients=assoc().destinatari;
 assert.deepEqual(recipients.map(s=>[s.userId,s.email,s.lavori.map(l=>l.workId)]),[[A,'m1@example.test',['A1','A2']],[B,'m2@example.test',['B1','B2']]]);
});
test('ordinamento intera riga e classi estranee',()=>{
 assert.deepEqual(assoc(prep([...stats].reverse())).destinatari.map(s=>s.email),['m2@example.test','m1@example.test']);
});
test('ID vuoto, numerico o duplicato blocca preparazione',()=>{
 for(const bad of ['',Number(A),B])assert.throws(()=>prep([stat(bad),stat(B)]),/ID studente/);
});
test('lavoro duplicato o ID sconosciuto o contatori incoerenti bloccano',()=>{
 assert.throws(()=>prep(stats,[...missing,detail(A,'A1')]),/duplicato/);
 assert.throws(()=>prep(stats,[...missing,detail(C,'X')]),/non valido/);
 assert.throws(()=>prep(stats,missing.slice(1)),/non coincidono/);
});
test('snapshot e ID report incoerenti bloccano i solleciti',()=>{
 assert.throws(()=>prep(stats,[detail(A,'A1',{report:'altro'}),...missing.slice(1)]),/stessa generazione/);
 assert.throws(()=>prep(stats,[detail(A,'A1',{utc:FUTURE}),...missing.slice(1)]),/non coerente/);
 assert.throws(()=>prep(stats,[detail(A,'A1',{utc:'errato'}),...missing.slice(1)]),/non valido/);
});
test('soglia scaduti: studente con molti lavori aperti ma scaduti tutti consegnati è escluso',()=>{
 const row=stat(A,{total:5,delivered:1,missing:4,overdue:0,open:3,undated:1,totalDue:1,deliveredDue:1});
 const ds=[1,2,3].map(i=>detail(A,'O'+i,{phase:'Non scaduto',utc:FUTURE}));
 ds.push(detail(A,'N',{phase:'Senza scadenza certa',utc:''}));
 assert.equal(prep([row],ds).length,0);
 assert.equal(prep([stat(A,{total:3,delivered:0,missing:3,overdue:0,open:3,undated:0,totalDue:0,deliveredDue:0})],ds.slice(0,3)).length,0);
});
test('soglia strettamente inferiore rispetto alla percentuale sui soli scaduti',()=>{
 const row=stat(A,{total:4,delivered:1,missing:3,overdue:1,open:1,undated:1,totalDue:2,deliveredDue:1});
 const ds=[detail(A,'D'),detail(A,'O',{phase:'Non scaduto',utc:FUTURE}),detail(A,'N',{phase:'Senza scadenza certa',utc:''})];
 assert.equal(prep([row],ds,{...cfg,sogliaEmail:50}).length,0);
 assert.equal(prep([row],ds,{...cfg,sogliaEmail:51}).length,1);
});
test('B10 NO: lista scaduti limitata a non consegnati, non altera percentuali',()=>{
 const row=stat(A,{total:3,delivered:0,missing:1,noAttachment:1,reclaimed:1,overdue:3,open:0,undated:0,totalDue:3,deliveredDue:0});
 const ds=[detail(A,'M'),detail(A,'N',{state:'Consegnato senza allegato'}),detail(A,'R',{state:'Ritirato'})];
 const out=prep([row],ds,{...cfg,includiRitiratiNoAllegato:false});
 assert.deepEqual(out[0].lavori.map(l=>l.workId),['M']);
 assert.equal(out[0].percScaduti,0);
 const onlyR=stat(A,{total:1,delivered:0,missing:0,noAttachment:0,reclaimed:1,overdue:1,open:0,undated:0,totalDue:1,deliveredDue:0});
 assert.equal(prep([onlyR],[detail(A,'R',{state:'Ritirato'})],{...cfg,includiRitiratiNoAllegato:false}).length,0);
});
test('indirizzi aggiornati, duplicati e ID non più iscritti',()=>{
 const candidates=prep();
 for(const live of [[{userId:A,profile:{}},roster[1]],roster.slice(1),[roster[0],roster[0],roster[1]],[{userId:A,profile:{emailAddress:'x@example.test,y@example.test'}},roster[1]],[...roster,{userId:C,profile:{emailAddress:'M1@example.test'}}]]){
  const r=assoc(candidates,live);
  assert.deepEqual(r.destinatari.map(s=>s.userId),[B]);
 }
 assert.equal(assoc(candidates,[{userId:A,profile:{emailAddress:'same@example.test'}},{userId:B,profile:{emailAddress:'SAME@example.test'}}]).destinatari.length,0);
});
test('chiavi duplicate: stessa attività, modalità indipendente, corso e ID distinti',()=>{
 const keys=new Set([ctx.chiaveNotifica_(COURSE,A,'A1'),ctx.chiaveNotifica_(OTHER,A,'A2'),ctx.chiaveNotifica_(COURSE,B,'A2')]);
 const out=plain(ctx.filtraNotificheGiaRegistrate_(assoc().destinatari,COURSE,keys));
 assert.equal(out.saltati,1);
 assert.deepEqual(out.destinatari.map(d=>d.lavori.map(l=>l.workId)),[['A2'],['B1','B2']]);
});

function mockTable(initial=[], width=26) {
 let cells=initial.map(r=>[...r]), maxRows=1000, maxCols=width, fmt=[];
 const get=(r,c)=>cells[r-1]?.[c-1]??'';
 const set=(r,c,v)=>{while(cells.length<r)cells.push([]);cells[r-1][c-1]=v;};
 return {
   getName:()=> 'Registro_Notifiche',
   getLastRow:()=>cells.length,
   getLastColumn:()=>Math.max(0,...cells.map(r=>r.length)),
   getMaxRows:()=>maxRows,getMaxColumns:()=>maxCols,
   insertRowsAfter:(r,n)=>maxRows+=n,
   insertColumnsAfter:(c,n)=>maxCols+=n,
   setFrozenRows(){}, cells:()=>cells,
   getRange(r,c,n=1,m=1){
    const range={
     getValue:()=>get(r,c),getValues:()=>Array.from({length:n},(_,i)=>Array.from({length:m},(_,j)=>get(r+i,c+j))),
     setValue(v){set(r,c,v);return range;},setValues(arr){arr.forEach((row,i)=>row.forEach((v,j)=>set(r+i,c+j,v)));return range;},
     setNumberFormat(v){fmt.push([r,c,n,m,v]);return range;},setFontWeight(){return range;},setBackground(){return range;},setFontColor(){return range;}
    }; return range;
   }
 };
}
function integration(opts={}){
 const state={...opts}, calls={draft:[],send:[],alerts:[],roster:[],lock:[],flush:0};
 let registry=opts.registry ? mockTable(opts.registry) : null, held=false;
 const classSheet={
  getName:()=> 'Classe di prova',getLastRow:()=>100,getLastColumn:()=>16,getMaxColumns:()=>26,
  getDeveloperMetadata:()=>state.oldCourse?[]:[{getKey:()=> 'classroomCourseId',getValue:()=>COURSE}],
  getRange(...args){
   const key=JSON.stringify(args);
   if(key==='["A1"]')return {getValue:()=> 'CLASSE: Classe di prova   |   Aggiornato: 10/01/2025'};
   if(key==='["J1"]')return {getValue:()=>state.reportChanged?'report-changed':state.legacySnapshot?'':REPORT};
   if(key==='["J2"]')return {getValue:()=>SNAP_ISO};
   if(key==='[4,10]')return {getValue:()=>state.legacy?'':'ID Studente'};
   if(key==='["A3"]')return {getValue:()=>(state.rows||stats).length};
   if(args[0]===5&&args[1]===1&&args[3]===16)return {getValues:()=>state.rows||stats};
   throw Error('range stats '+key);
  }
 };
 const missingSheet={
  getLastRow:()=>(state.details||missing).length+1,getLastColumn:()=>state.oldDetail?10:14,
  getRange(...args){
   if(args[0]===1)return {getValues:()=>[headers]};
   if(args[0]===2)return {getValues:()=>state.details||missing};
   throw Error('range detail '+args);
  }
 };
 const ss={
  getActiveSheet:()=>classSheet,getSpreadsheetTimeZone:()=> 'Europe/Rome',
  getSheetByName:n=>n==='Dettaglio_Mancanti'?missingSheet:n==='Registro_Notifiche'?registry:null,
  getSheets:()=>[classSheet],
  insertSheet(n){assert.equal(n,'Registro_Notifiche');assert.equal(held,true);registry=mockTable();return registry;}
 };
 const sandbox=vm.createContext({
  SpreadsheetApp:{getActiveSpreadsheet:()=>ss,flush(){calls.flush++;},getUi:()=>({
    alert:(title,body)=>{calls.alerts.push([title,body]);assert.equal(held,false);if(state.changeAfterConfirm)state.reportChanged=true;if(state.onConfirm)state.onConfirm({registry,state});return state.cancel?'NO':'YES';},
    ButtonSet:{YES_NO:'YES_NO'},Button:{YES:'YES'}})},
  LockService:{getDocumentLock:()=>({tryLock(){calls.lock.push('try');if(state.lockBusy)return false;held=true;return true;},releaseLock(){assert.ok(held);held=false;calls.lock.push('release');}})},
  Classroom:{Courses:{Students:{list:(id,params)=>{calls.roster.push([id,params]);if(state.apiError)throw Error('403 access denied');return {students:state.roster||roster};}}}},
  GmailApp:{createDraft:(...args)=>{assert.ok(held);assert.ok(registry.cells().slice(1).some(r=>r[5]==='IN_CORSO'));calls.draft.push(args);if(state.gmailError)throw Error('timeout');},
            sendEmail:(...args)=>{assert.ok(held);assert.ok(registry.cells().slice(1).some(r=>r[5]==='IN_CORSO'));calls.send.push(args);if(state.gmailError)throw Error('timeout');}},
  MailApp:{getRemainingDailyQuota:()=>state.quota??100},Utilities:{formatDate:()=>'',sleep(){}},Logger:{log(){}},__cfg:cfg,__alerts:calls.alerts
 });
 vm.runInContext(source,sandbox);
 vm.runInContext('leggiConfig_ = () => __cfg; notifica_ = (t,m) => __alerts.push([t,m]);',sandbox);
 return {calls,state,getRegistry:()=>registry?.cells(),run:mode=>mode==='BOZZA'?sandbox.creaBozzeEmailSottoSoglia():sandbox.inviaEmailSottoSoglia()};
}
test('in integrazione BOZZA: solo scaduti, ID separati, registro creato prima di Gmail',()=>{
 const i=integration();i.run('BOZZA');
 assert.equal(i.calls.draft.length,2);
 assert.equal(i.calls.send.length,0);
 assert.equal(i.calls.draft[0][0],'m1@example.test');
 assert.match(i.calls.draft[0][2],/A1/);assert.doesNotMatch(i.calls.draft[0][2],/A3|A4|B1|OTHER/);
 assert.match(i.calls.draft[0][2],/1 lavori su 3 lavori scaduti/);
 assert.equal(i.getRegistry().length,5);
 assert.ok(i.getRegistry().slice(1).every(r=>r[5]==='BOZZA_CREATA'));
});
test('ripetizione BOZZA e poi INVIO: nessun duplicato',()=>{
 const i=integration();i.run('BOZZA');i.run('BOZZA');i.run('INVIO');
 assert.equal(i.calls.roster.length,1); // Le due ripetizioni non interrogano Classroom.
 assert.equal(i.calls.draft.length,2);assert.equal(i.calls.send.length,0);assert.equal(i.getRegistry().length,5);
});
test('nuovo compito scaduto: solo la nuova attività genera promemoria',()=>{
 const i=integration();i.run('INVIO');
 i.state.rows=[stat(A,{total:6,missing:5,overdue:3,totalDue:4}),stat(B)];
 i.state.details=[...missing,detail(A,'NEW')];
 i.state.roster=[{userId:A,profile:{emailAddress:'updated@example.test'}},roster[1]];
 i.run('INVIO');
 assert.equal(i.calls.roster.length,2);
 assert.equal(i.calls.send.length,3);assert.equal(i.calls.send[2][0],'updated@example.test');
 assert.match(i.calls.send[2][2],/NEW/);assert.doesNotMatch(i.calls.send[2][2],/A1|A2/);
});
test('timeout Gmail: stato DA_VERIFICARE persistente, nessun reinvio',()=>{
 const i=integration({gmailError:true});i.run('INVIO');assert.ok(i.getRegistry().slice(1).every(r=>r[5]==='DA_VERIFICARE'));
 i.state.gmailError=false;i.run('INVIO');assert.equal(i.calls.send.length,2);
});
test('residuo IN_CORSO dopo crash blocca attività',()=>{
 const i=integration({registry:[ledgerHeaders,[ctx.chiaveNotifica_(COURSE,A,'A1'),COURSE,A,'A1','INVIO','IN_CORSO',OLD]]});
 i.run('INVIO');assert.doesNotMatch(i.calls.send[0][2],/A1/);assert.match(i.calls.send[0][2],/A2/);
});
test('registro corrotto blocca il lotto',()=>{
 const i=integration({registry:[ledgerHeaders,['bad',COURSE,A,'A1','INVIO','IN_CORSO',OLD]]});i.run('INVIO');assert.equal(i.calls.roster.length,0);assert.equal(i.calls.send.length,0);assert.match(i.calls.alerts[0][0],/Registro/);
});
test('vecchio report/snapshot/dettaglio o corso senza metadata richiedono rigenerazione',()=>{
 for(const opts of [{legacy:true},{legacySnapshot:true},{oldDetail:true},{oldCourse:true}]){
  const i=integration(opts);i.run('BOZZA');assert.equal(i.calls.draft.length,0);assert.equal(i.calls.roster.length,0);
 }
});
test('API roster non accessibile, quota insufficiente, annullamento e lock occupato non generano email',()=>{
 for(const opts of [{apiError:true},{quota:1},{cancel:true},{lockBusy:true}]){
  const i=integration(opts);i.run('INVIO');assert.equal(i.calls.send.length,0);assert.equal(i.getRegistry(),undefined);
 }
});
test('rigenerazione report durante conferma blocca vecchia anteprima',()=>{
 const i=integration({changeAfterConfirm:true});i.run('INVIO');assert.equal(i.calls.send.length,0);assert.equal(i.getRegistry(),undefined);
});
test('rilettura sotto lock: notifica registrata durante conferma non viene ripetuta',()=>{
 const i=integration({registry:[ledgerHeaders],onConfirm:({registry})=>{
   registry.getRange(2,1,1,7).setValues([[ctx.chiaveNotifica_(COURSE,A,'A1'),COURSE,A,'A1','INVIO','INVIATA',OLD]]);
 }});
 i.run('INVIO');assert.equal(i.calls.send.length,2);assert.doesNotMatch(i.calls.send[0][2],/A1/);assert.match(i.calls.send[0][2],/A2/);
});
test('scrittura dashboard: ID J testuale, scadenze K:P, filtro A:P',()=>{
 const writes=[],calls=[];
 const chain=new Proxy({}, {get:(_,key)=>key==='build'?()=>({}):(...args)=>chain});
 const sheet={
  getMaxColumns:()=>9,insertColumnsAfter:(...args)=>calls.push(['insertColumnsAfter',...args]),
  getFilter:()=>null,getCharts:()=>[],getDataRange:()=>chain,getConditionalFormatRules:()=>[],
  clear(){},clearFormats(){},clearConditionalFormatRules(){},setColumnWidth(){},setRowHeight(){},setRowHeights(){},setConditionalFormatRules(){},setFrozenRows(){},
  hideColumns:(...args)=>calls.push(['hideColumns',...args]),getMaxRows:()=>1000,
  getRange(...coords){const log={coords};writes.push(log);const range=new Proxy({}, {get:(_,key)=>(...args)=>{if(key==='setValues')log.values=args[0];if(key==='setValue')log.value=args[0];if(key==='setNumberFormat')log.format=args[0];if(key==='setFormulas')log.formulas=args[0];if(key==='createFilter')log.filter=true;return range;}});return range;},
  newChart:()=>chain,insertChart(){}
 };
 const sandbox=vm.createContext({SpreadsheetApp:{BorderStyle:{SOLID:'solid',SOLID_MEDIUM:'medium'},InterpolationType:{NUMBER:'number'},newConditionalFormatRule:()=>chain,flush(){}},Charts:{ChartMergeStrategy:{MERGE_COLUMNS:'columns'},ChartHiddenDimensionStrategy:{IGNORE_BOTH:'both'}},Utilities:{formatDate:()=> '10/01/2025'},__sheet:sheet});
 vm.runInContext(source,sandbox);
 vm.runInContext('getOrCreateFoglioClasse_ = () => ({sheet:__sheet,creata:true}); costruisciDescrizioneFiltri_ = () => "Nessun filtro";',sandbox);
 const list=[{userId:A,etichetta:name,totaleLavori:5,consegnato:1,noAllegato:0,daConsegnare:4,ritirati:0,inRitardo:0,mancantiScaduti:2,mancantiAperti:1,mancantiSenzaScadenza:1,totaleScaduti:3,consegnatiScaduti:1}];
 const works=[{title:'Prova',dueDateStr:'01/01/2025',dueTimestamp:SNAP-1,dueDateKey:20250101,statoScadenza:'Scaduto',puntuali:0,inRitardo:0,daConsegnare:1,ritirati:0,noAllegato:0}];
 sandbox.scriviFoglioStatistiche_({},'Europe/Rome',COURSE,'Classe',{},list,works,REPORT,SNAP);
 const match=(...coords)=>writes.find(w=>JSON.stringify(w.coords)===JSON.stringify(coords));
 assert.deepEqual(calls,[['insertColumnsAfter',9,7],['hideColumns',10]]);
 assert.equal(match(4,10).value,'ID Studente');assert.equal(match(5,10,1,1).format,'@');
 assert.deepEqual(plain(match(5,10,1,1).values),[[A]]);
 assert.equal(match('J1').value,REPORT);assert.equal(match('J2').value,SNAP_ISO);
 assert.deepEqual(plain(match(5,11,1,5).values),[[2,1,1,3,1]]);
 assert.match(match(5,16,1,1).formulas[0][0],/O5\/N5/);
 assert.ok(match(4,1,2,16).filter);
});
test('SOLO ELENCATI valida titoli e ID prima di scrivere il report',()=>{
 const works=[{id:'0001',title:'Relazione A',workType:'ASSIGNMENT'},{id:'0002',title:'Quiz',workType:'SHORT_ANSWER_QUESTION'}];
 assert.deepEqual(plain(ctx.compitiAllegatiNonTrovati_(works,{modo:'SOLO ELENCATI',voci:['0001','relazione a','quiz','inesistente']})),['quiz','inesistente']);
 assert.deepEqual(plain(ctx.compitiAllegatiNonTrovati_(works,{modo:'NO',voci:['inesistente']})),[]);
});
test('migrazione Config conserva B2:B12 e i valori già impostati in B13/B14',()=>{
 const cells=new Map([['2,2','Corso | '+COURSE],['9,2',65],['12,2','Firma']]);
 const lookup=(r,c)=>cells.get(r+','+c)??'';
 const set=(r,c,v)=>cells.set(r+','+c,v);
 const sheet={
  getMaxRows:()=>1000,
  getRange(...a){
   let [r,c,n,m]=a;
   if(typeof r==='string'){const match=r.match(/^([A-Z]+)(\d+)/);c=match[1].charCodeAt(0)-64;r=Number(match[2]);}
   let range={getValue:()=>lookup(r,c),getValues:()=>Array.from({length:n||1},(_,i)=>Array.from({length:m||1},(_,j)=>lookup(r+i,c+j))),setValue(v){set(r,c,v);return range;},setValues(arr){arr.forEach((row,i)=>row.forEach((v,j)=>set(r+i,c+j,v)));return range;},setWrap(){return range;},setFontWeight(){return range;},setBackground(){return range;},setNumberFormat(){return range;}};
   return range;
  }
 };
 const sandbox=vm.createContext({});vm.runInContext(source,sandbox);
 vm.runInContext('impostaValidazioneLista_ = () => {};',sandbox);
 sandbox.assicuraConfigAvanzata_(sheet);
 assert.equal(lookup(2,2),'Corso | '+COURSE);assert.equal(lookup(9,2),65);assert.equal(lookup(12,2),'Firma');
 assert.equal(lookup(13,2),'NO');
 set(13,2,'SOLO ELENCATI');set(14,2,'Relazione');
 sandbox.assicuraConfigAvanzata_(sheet);
 assert.equal(lookup(13,2),'SOLO ELENCATI');assert.equal(lookup(14,2),'Relazione');
});
test('aggiornamento Dettaglio_Mancanti migra formato a 10 colonne preservando altri corsi',()=>{
 let data=[headers.slice(0,10),detail(A,'old-current').slice(0,10),detail(B,'old-other',{course:OTHER}).slice(0,10)];
 let maxCols=10;
 const sheet={getLastRow:()=>data.length,getLastColumn:()=>Math.max(0,...data.map(r=>r.length)),getMaxColumns:()=>maxCols,getMaxRows:()=>1000,insertColumnsAfter:(c,n)=>maxCols+=n,getFilter:()=>null,clear(){data=[];},clearFormats(){},setFrozenRows(){},setColumnWidth(){},
 getRange(r,c,n=1,m=1){const range={
 getValues:()=>Array.from({length:n},(_,i)=>Array.from({length:m},(_,j)=>data[r+i-1]?.[c+j-1]??'')),
 setValues(arr){arr.forEach((row,i)=>{while(data.length<r+i)data.push([]);row.forEach((v,j)=>data[r+i-1][c+j-1]=v);});return range;},
 setFontWeight(){return range;},setBackground(){return range;},setFontColor(){return range;},setNumberFormat(){return range;},createFilter(){return range;}
 };return range;}}
 const ss={getSheetByName:n=>n==='Dettaglio_Mancanti'?sheet:null};
 ctx.scriviFoglioMancanti_(ss,'Europe/Rome',COURSE,[detail(A,'NEW')]);
 assert.deepEqual(plain(data[0]),headers);
 assert.equal(data.length,3);
 const current=data.find(r=>r[1]===COURSE), other=data.find(r=>r[1]===OTHER);
 assert.equal(current[10],'NEW');assert.equal(current[13],REPORT);
 assert.equal(other[10],'');assert.equal(other[13],'');
 assert.equal(maxCols,14);
});
test('pulizia elimina i soli report e conserva Config e Registro_Notifiche',()=>{
 const deleted=[];let held=false;let sheetId=0;
 const make=name=>({getName:()=>name,getSheetId:()=>++sheetId,isSheetHidden:()=>false});
 // ID stabili per tutte le letture.
 const all=['Config','Registro_Notifiche','Dettaglio_Mancanti','Classe'].map((name,i)=>({getName:()=>name,getSheetId:()=>i+1,isSheetHidden:()=>false}));
 let current=all.slice();
 const ss={getSheets:()=>current.slice(),getSheetByName:n=>current.find(s=>s.getName()===n),setActiveSheet(){},deleteSheet(s){assert.ok(held);deleted.push(s.getName());current=current.filter(x=>x!==s);}};
 const sandbox=vm.createContext({SpreadsheetApp:{getActiveSpreadsheet:()=>ss,getUi:()=>({alert:()=>{assert.equal(held,false);return 'Y';},ButtonSet:{YES_NO:0},Button:{YES:'Y'}}),flush(){}},LockService:{getDocumentLock:()=>({tryLock(){held=true;return true;},releaseLock(){held=false;}})}});
 vm.runInContext(source,sandbox);vm.runInContext('notifica_=()=>{};',sandbox);
 sandbox.cancellaTuttiIFogli();
 assert.deepEqual(plain(deleted),['Dettaglio_Mancanti','Classe']);assert.deepEqual(current.map(s=>s.getName()),['Config','Registro_Notifiche']);
});
test('integrazione estrazione: classifica record, salva ID report, ID compito e stato scadenza',()=>{
 let held=false,captured;
 const apiCalls=[];
 const d={year:2020,month:1,day:1},f={year:2099,month:1,day:1};
 const cw=(id,dueDate,dueTime)=>({id,title:id,workType:'ASSIGNMENT',dueDate,dueTime,topicId:null});
 const works=[cw('D',d,{}),cw('O',f,{}),cw('N',undefined,undefined),cw('C',d,{}),cw('R',d,{})];
 const submissions=[{userId:A,courseWorkId:'D',state:'CREATED'},{userId:A,courseWorkId:'O',state:'NEW'},{userId:A,courseWorkId:'N',state:'RECLAIMED_BY_STUDENT'},{userId:A,courseWorkId:'C',state:'TURNED_IN',assignmentSubmission:{attachments:[]}}, {userId:A,courseWorkId:'R',state:'RETURNED',late:true,assignmentSubmission:{attachments:[{}]}}];
 const ss={getSpreadsheetTimeZone:()=> 'Europe/Rome',setActiveSheet(){}};
 const sandbox=vm.createContext({SpreadsheetApp:{getActiveSpreadsheet:()=>ss,flush(){}},Utilities:{getUuid:()=>REPORT},Classroom:{Courses:{
  get:()=>{apiCalls.push('course');return {id:COURSE,name:'Prova'}},Students:{list:()=>{apiCalls.push('students');return {students:[{userId:A,profile:{name:{givenName:'M',familyName:'R'},emailAddress:'m@example.test'}}]}}},
  Topics:{list:()=>{apiCalls.push('topics');return {topic:[]}}},CourseWork:{list:()=>{apiCalls.push('works');return {courseWork:works}},StudentSubmissions:{list:()=>{apiCalls.push('submissions');return {studentSubmissions:submissions}}}}
 }},LockService:{getDocumentLock:()=>({tryLock(){held=true;return true},releaseLock(){held=false}})},__cfg:{...cfg,argomentoIncludi:'TUTTI',argomentiEsclusi:[],dataInizioKey:null,dataFineKey:null,regoleAllegati:{modo:'SI',voci:[]}}});
 vm.runInContext(source,sandbox);
 sandbox.__capture=(students,compiti,report,rows)=>{assert.ok(held);captured={students,compiti,report,rows};};
 vm.runInContext('leggiConfig_=()=>__cfg; notifica_=()=>{}; rimuoviFoglio1SeVuoto_=()=>false; let tmp; scriviFoglioStatistiche_=(ss,tz,id,n,c,students,compiti,report)=>{tmp={students,compiti,report};return {sheet:{getName:()=> "Prova"},creata:true}}; scriviFoglioMancanti_=(ss,tz,id,rows)=>__capture(tmp.students,tmp.compiti,tmp.report,rows);',sandbox);
 sandbox.generaStatisticheClasse();
 assert.equal(captured.report,REPORT);
 const st=captured.students[0];assert.deepEqual([st.totaleLavori,st.consegnato,st.totaleScaduti,st.consegnatiScaduti,st.mancantiScaduti,st.mancantiAperti,st.mancantiSenzaScadenza,st.noAllegato],[5,1,3,1,2,1,1,1]);
 assert.equal(captured.rows.length,4);assert.ok(captured.rows.every(r=>r[13]===REPORT&&r[10]));
 assert.deepEqual(apiCalls,['course','works','students','submissions']);
 apiCalls.length=0; captured=undefined;
 sandbox.__cfg.dataInizioKey=20270101;sandbox.__cfg.dataFineKey=20270102;sandbox.__cfg.includiSenzaScadenza=false;
 sandbox.generaStatisticheClasse();
 assert.equal(captured,undefined);assert.deepEqual(apiCalls,['course','works']);

});
// Le pagine simulate hanno davvero 100 record al massimo. Le proiezioni
// omettono gli allegati quando non richiesti, come farebbe l'API.
function mockSubmissions(records, cap=100) {
 const calls=[];
 const sandbox=vm.createContext({Logger:{log(){}},Utilities:{sleep(){}}, Classroom:{Courses:{CourseWork:{StudentSubmissions:{
  list(id,work,params){
   assert.equal(id,COURSE);
   calls.push({work,params: {...params}});
   const all=records.filter(r=>work==='-'||r.courseWorkId===work);
   const from=Number(params.pageToken||0), size=Math.min(cap,params.pageSize);
   const page=all.slice(from,from+size).map(r=>{
    const row={...r};if(!params.fields.includes('assignmentSubmission'))delete row.assignmentSubmission;return row;
   });
   return {studentSubmissions:page,...(from+size<all.length?{nextPageToken:String(from+size)}:{})};
  }
 }}}}});
 vm.runInContext(source,sandbox);
 return {sandbox,calls};
}
const works40=Array.from({length:40},(_,i)=>({id:'W'+i,title:'Compito '+i,workType:'ASSIGNMENT'}));
const records1000=works40.flatMap(w=>Array.from({length:25},(_,i)=>({courseWorkId:w.id,userId:String(i),state:i%2?'TURNED_IN':'CREATED',late:false,assignmentSubmission:{attachments:i%3?[{}]:[]}})));
function meter(){return {richieste:0,retry:0,pagine:0};}
test('strategia prudente: pochi filtri mirati, altrimenti complessiva',()=>{
 assert.equal(ctx.scegliStrategiaConsegne_(40,2,25),'MIRATA');
 assert.equal(ctx.scegliStrategiaConsegne_(40,40,25),'COMPLESSIVA');
 assert.equal(ctx.scegliStrategiaConsegne_(40,20,25),'COMPLESSIVA');
 assert.equal(ctx.scegliStrategiaConsegne_(5,1,25),'MIRATA');
 assert.equal(ctx.scegliStrategiaConsegne_(2,1,25),'COMPLESSIVA');
 assert.equal(ctx.scegliStrategiaConsegne_(40,0,25),'NESSUNA');
});
test('simulazione 40 lavori e 25 studenti: 2 richieste mirate contro 10 complessive e stessi record filtrati',()=>{
 const selected=works40.slice(0,2), reg={modo:'SI',voci:[]};
 const m=mockSubmissions(records1000), met=meter();
 const targeted=m.sandbox.acquisisciConsegneOttimizzate_(COURSE,40,selected,25,reg,met);
 assert.equal(m.calls.length,2);assert.equal(targeted.recordRicevuti,50);assert.equal(met.richieste,2);
 const full=mockSubmissions(records1000), metFull=meter();
 const global=full.sandbox.acquisisciConsegneOttimizzate_(COURSE,2,selected,25,reg,metFull);
 assert.equal(full.calls.length,10);assert.equal(global.recordRicevuti,1000);assert.equal(metFull.richieste,10);
 assert.deepEqual(plain(targeted.consegne),plain(global.consegne));
 console.log('BENCHMARK simulato: consegne 10 -> 2 chiamate; 1000 -> 50 record ricevuti.');
});
test('paginazione mirata continua anche con pagine corte, mantenendo campi e ID lavoro',()=>{
 const m=mockSubmissions(records1000,7), met=meter();
 const r=m.sandbox.acquisisciConsegneOttimizzate_(COURSE,40,works40.slice(0,2),25,{modo:'NO',voci:[]},met);
 assert.equal(r.consegne.length,50);assert.equal(m.calls.length,8);assert.equal(met.pagine,8);
 assert.deepEqual(m.calls.map(c=>c.params.pageToken),[undefined,'7','14','21',undefined,'7','14','21']);
 assert.ok(m.calls.every(c=>!c.params.fields.includes('assignmentSubmission')&&c.params.fields.includes('nextPageToken')));
});
test('SOLO ELENCATI: allegati richiesti soltanto per i lavori necessari in strategia mirata',()=>{
 const m=mockSubmissions(records1000);
 const result=m.sandbox.acquisisciConsegneOttimizzate_(COURSE,40,works40.slice(0,2),25,{modo:'SOLO ELENCATI',voci:['w0']},meter());
 assert.equal(m.calls[0].params.fields.includes('assignmentSubmission'),true);
 assert.equal(m.calls[1].params.fields.includes('assignmentSubmission'),false);
 assert.equal(result.consegne.filter(r=>r.assignmentSubmission).length,25);
 const n=mockSubmissions(records1000);
 n.sandbox.acquisisciConsegneOttimizzate_(COURSE,40,works40,25,{modo:'NO',voci:[]},meter());
 assert.ok(n.calls.every(c=>!c.params.fields.includes('assignmentSubmission')));
});
test('retry conteggiato separatamente, e nessuna mutazione dei parametri base',()=>{
 const met=meter(), base={pageSize:100,fields:'items,nextPageToken'};
 let attempts=0;ctx.Logger={log(){}};
 const result=ctx.fetchAllPages_(params=>{
  attempts++;
  if(attempts===1)throw Error('429 rate limit');
  if(!params.pageToken)return {items:[1],nextPageToken:'next'};
  return {items:[2]};
 },'items',base,'test',met);
 assert.deepEqual(plain(result),[1,2]);assert.deepEqual(met,{richieste:3,retry:1,pagine:2});
 assert.equal(base.pageToken,undefined);
});
test('token ripetuto e fallimento API non restituiscono dati parziali',()=>{
 let attempts=0;
 assert.throws(()=>ctx.fetchAllPages_(()=>{attempts++;return {items:[],nextPageToken:'loop'}},'items',{},'test'),/Paginazione API ripetuta/);
 assert.equal(attempts,2);
 assert.throws(()=>ctx.fetchAllPages_(p=>{if(p.pageToken)throw Error('403 access denied');return {items:[1],nextPageToken:'x'}},'items',{},'test'),/403/);
});
test('nessun compito selezionato: zero richieste consegne',()=>{
 const m=mockSubmissions(records1000);
 assert.equal(m.sandbox.acquisisciConsegneOttimizzate_(COURSE,40,[],25,{modo:'NO',voci:[]},meter()).recordRicevuti,0);
 assert.equal(m.calls.length,0);
});
test('config già migrata: letture a blocchi, zero scritture e valori preservati',()=>{
 const reads=[],writes=[];
 const note9='Percentuale consegnata sui soli lavori scaduti, strettamente inferiore a questa soglia.';
 const note10='Se SI, il dettaglio email include anche ritirati e senza allegato, soltanto se scaduti.';
 const adv=plain(ctx.righeConfigAllegati_());
 adv[0][1]='SOLO ELENCATI';adv[1][1]='Compito 1';
 const data=[['Classe | '+COURSE],['TUTTI'],['Recupero, Altro'],['Scadenza (dueDate)'],['01/01/2025'],['31/01/2025'],['NO'],[65],['SI'],['Oggetto'],['Firma'],['SOLO ELENCATI'],['Compito 1']];
 const sheet={getMaxRows:()=>1000,getRange(...args){
  return {getValues(){reads.push(args);if(args.join(',')==='9,1,6,3')return [['',65,note9],['','SI',note10],['','',''],['','',''],...adv];if(args.join(',')==='2,2,13,1')return data;throw Error('lettura inattesa');},setValue(){writes.push(args);throw Error('scrittura inattesa');},setValues(){writes.push(args);throw Error('scrittura inattesa');}};
 }};
 const v=vm.createContext({SpreadsheetApp:{getActiveSpreadsheet:()=>({getSpreadsheetTimeZone:()=> 'Europe/Rome',getSheetByName:()=>sheet})}});
 vm.runInContext(source,v);
 const c=v.leggiConfig_();
 assert.equal(c.courseId,COURSE);assert.equal(c.sogliaEmail,65);assert.equal(c.dataInizioKey,20250101);assert.equal(c.dataFineKey,20250131);
 assert.deepEqual(plain(c.regoleAllegati),{modo:'SOLO ELENCATI',voci:['compito 1']});
 assert.deepEqual(reads,[[9,1,6,3],[2,2,13,1]]);assert.equal(writes.length,0);
});
test('report completo: strategia mirata e globale producono gli stessi contatori e dettaglio',()=>{
 const due={year:2020,month:1,day:1};
 const realWorks=works40.map((w,i)=>({...w,dueDate:due,dueTime:{},topicId:i<2?'wanted':'ignored'}));
 const subjects=Array.from({length:25},(_,i)=>({userId:String(i),profile:{name:{givenName:'Nome',familyName:'Studente '+i},emailAddress:'s'+i+'@example.test'}}));
 function run(forceGlobal) {
  const calls=[],writes={};
  const sb=vm.createContext({
   console:{log(){}},Utilities:{getUuid:()=>REPORT},
   SpreadsheetApp:{getActiveSpreadsheet:()=>({getSpreadsheetTimeZone:()=> 'Europe/Rome',setActiveSheet(){}}),flush(){}},
   Classroom:{Courses:{
    get:()=>({id:COURSE,name:'Prova'}),Students:{list:()=>({students:subjects})},Topics:{list:()=>({topic:[{topicId:'wanted',name:'Scelto'},{topicId:'ignored',name:'Altro'}]})},
    CourseWork:{list:()=>({courseWork:realWorks}),StudentSubmissions:{list:(id,work,params)=>{
     calls.push(work);
     const items=records1000.filter(r=>work==='-'||r.courseWorkId===work);
     const from=Number(params.pageToken||0),size=100;
     const page=items.slice(from,from+size).map(r=>{const out={...r};if(!params.fields.includes('assignmentSubmission'))delete out.assignmentSubmission;return out;});
     return {studentSubmissions:page,...(from+size<items.length?{nextPageToken:String(from+size)}:{})};
    }}}
   }},
   LockService:{getDocumentLock:()=>({tryLock:()=>true,releaseLock(){}})},
   __cfg:{...cfg,argomentoIncludi:'Scelto',argomentiEsclusi:[],dataInizioKey:null,dataFineKey:null,regoleAllegati:{modo:'SOLO ELENCATI',voci:['w0']}},
   __capture:(students,works,rows)=>Object.assign(writes,{students:plain(students),works:plain(works),rows:plain(rows)})
  });
  vm.runInContext(source,sb);
  vm.runInContext('leggiConfig_=()=>__cfg; notifica_=()=>{}; rimuoviFoglio1SeVuoto_=()=>false; let tmp; scriviFoglioStatistiche_=(ss,tz,id,n,c,students,compiti)=>{tmp={students,compiti};return {sheet:{getName:()=> "Prova"},creata:true}}; scriviFoglioMancanti_=(ss,tz,id,rows)=>__capture(tmp.students,tmp.compiti,rows);',sb);
  if(forceGlobal)vm.runInContext('scegliStrategiaConsegne_=()=>"COMPLESSIVA";',sb);
  sb.generaStatisticheClasse();
  return {calls,writes};
 }
 const a=run(false),b=run(true);
 assert.equal(a.calls.length,2);assert.equal(b.calls.length,10);
 assert.deepEqual(a.writes,b.writes);
 assert.equal(a.writes.students.length,25);
 assert.equal(a.writes.works.length,2);
 assert.ok(a.writes.rows.some(r=>r[5]==='Consegnato senza allegato'&&r[10]==='W0'));
 assert.ok(!a.writes.rows.some(r=>r[5]==='Consegnato senza allegato'&&r[10]==='W1'));
});
test('solo domande: nessuna proiezione allegati anche con verifica SI',()=>{
 const m=mockSubmissions(records1000);
 m.sandbox.acquisisciConsegneOttimizzate_(COURSE,40,works40.slice(0,2).map(w=>({...w,workType:'SHORT_ANSWER_QUESTION'})),25,{modo:'SI',voci:[]},meter());
 assert.ok(m.calls.every(c=>!c.params.fields.includes('assignmentSubmission')));
});
console.log(count+' test superati. Nessun servizio Google o indirizzo reale contattato.');
