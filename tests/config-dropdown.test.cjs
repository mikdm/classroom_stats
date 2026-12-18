const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname,'../code.gs'),'utf8');
let passed=0;
function test(name, fn) { fn(); passed++; console.log('PASS', name); }
function simulatedConfig(opts={}) {
  const data = new Map(), rules = new Map(), trace = [];
  let maxRows=opts.maxRows||30, maxCols=opts.maxCols||26, hidden=new Set([25,26]);
  const key=(r,c)=>r+','+c;
  const get=(r,c)=>data.get(key(r,c))??'';
  const write=(r,c,v)=> {
    if (r===2 && c===2 || r===3 && c===2) {
      // Model a stale rule as a rejecting validation until explicitly detached.
      if (rules.has(key(r,c))) throw Error('Value must fall within specified range');
      trace.push(['selected',r,v]);
    }
    data.set(key(r,c),v);
  };
  const existing = opts.existing!==false;
  if (existing) {
    data.set('2,2','Old course | 01');data.set('3,2','Old topic');
    rules.set('2,2',{kind:'range',old:true});rules.set('3,2',{kind:'range',old:true});
    data.set('2,25','Old course | 01');data.set('10,25','Obsolete course | 09');
    data.set('2,26','Old topic');data.set('9,26','Obsolete topic');
  }
  function parseA1(ref) {
    function cell(x){let [,letters,row]=x.match(/^([A-Z]+)(\d+)$/);let c=0;for(const letter of letters)c=c*26+letter.charCodeAt(0)-64;return [Number(row),c];}
    const [r,c]=cell(ref.split(':')[0]);const [rr,cc]=cell(ref.split(':')[1]||ref);
    return [r,c,rr-r+1,cc-c+1];
  }
  function colName(c) {let name='';while(c){c--;name=String.fromCharCode(c%26+65)+name;c=Math.floor(c/26);}return name;}
  function range(r,c,n=1,m=1) {
    if (typeof r==='string') [r,c,n,m]=parseA1(r);
    assert.ok(r+n-1<=maxRows&&c+m-1<=maxCols,'range exceeds sheet');
    const each=fn=>{for(let i=0;i<n;i++)for(let j=0;j<m;j++)fn(r+i,c+j,i,j);};
    const obj={
      getValue:()=>get(r,c),getDisplayValue:()=>String(get(r,c)),
      getValues:()=>Array.from({length:n},(_,i)=>Array.from({length:m},(_,j)=>get(r+i,c+j))),
      getA1Notation:()=>colName(c)+r+(n>1||m>1?':'+colName(c+m-1)+(r+n-1):''),
      clearDataValidations(){each((rr,cc)=>rules.delete(key(rr,cc)));trace.push(['detach',r,c,n,m]);return obj;},
      clearContent(){
        if(c===25||c===26)assert.ok(!rules.has(c===25?'2,2':'3,2'),'old dropdown detached before clearing cache');
        each((rr,cc)=>data.delete(key(rr,cc)));trace.push(['clear',r,c]);return obj;
      },
      setValues(rows){each((rr,cc,i,j)=>write(rr,cc,rows[i][j]));return obj;},
      setRichTextValues(rows){each((rr,cc,i,j)=>write(rr,cc,rows[i][j].text));trace.push(['cache',r,c,n]);return obj;},
      setRichTextValue(val){write(r,c,val.text);return obj;},
      setValue(val){write(r,c,val);return obj;},
      setDataValidation(rule){
        if (r===2&&c===2||r===3&&c===2) {
          const values=rule.kind==='list'?rule.values:rule.range.getValues().map(x=>x[0]);
          assert.ok(values.includes(get(r,c)), 'new selection present in dropdown source');
          trace.push(['attach',r,rule.kind]);
        }
        each((rr,cc)=>rules.set(key(rr,cc),rule));return obj;
      },
      breakApart(){return obj;}
    };
    for(const k of ['setNumberFormat','setFontWeight','setBackground','setFontColor','setWrap','setBorder'])obj[k]=()=>obj;
    return obj;
  }
  const sheet={getName:()=> 'Config',getMaxRows:()=>maxRows,getMaxColumns:()=>maxCols,getRange:range,
    getDataRange:()=>range(1,1,maxRows,maxCols),
    clear(){assert.equal(rules.size,0,'explicit detachment before reset');data.clear();trace.push(['reset']);},
    clearFormats(){},setColumnWidth(){},setFrozenRows(){},setActiveSelection(){},
    insertRowsAfter(at,n){assert.equal(at,maxRows);maxRows+=n;},
    insertColumnsAfter(at,n){assert.equal(at,maxCols);maxCols+=n;},
    showColumns(c){hidden.delete(c);},hideColumns(c){hidden.add(c);}
  };
  let created=existing;
  const ss={getSheetByName:n=>n==='Config'&&created?sheet:null,
    insertSheet(n){assert.equal(n,'Config');assert.equal(created,false);created=true;return sheet;},
    setActiveSheet(){},getSpreadsheetTimeZone:()=> 'Europe/Rome'};
  let corsi=[{id:'000998877665544332211',name:'Classe A',section:'Sezione 1'},{id:'012345678901234567890',name:'Classe B'}];
  let topics=[{topicId:'t1',name:'Argomento 1'},{topicId:'t2',name:'0012'},{topicId:'t3',name:'=Nome'}];
  const sandbox=vm.createContext({
    SpreadsheetApp:{getActiveSpreadsheet:()=>ss,flush(){trace.push(['flush']);},BorderStyle:{SOLID:'solid'},
      newRichTextValue(){let text;return {setText(v){text=v;return this;},build(){return {text};}};},
      newDataValidation(){let rule={};return {requireValueInList(values){rule={kind:'list',values:Array.from(values)};return this;},requireValueInRange(r){rule={kind:'range',range:r};return this;},setAllowInvalid(v){rule.allow=v;return this;},build(){return rule;}};}
    },
    Classroom:{Courses:{list:()=>({courses:corsi}),Topics:{list:()=>({topic:topics})}}},
    Utilities:{formatDate(){return '';}}
  });
  vm.runInContext(source,sandbox);
  vm.runInContext('notifica_=()=>{}; rimuoviFoglio1SeVuoto_=()=>false;',sandbox);
  // InizializzaConfig installs the literal TUTTI rule on B3 after writing TUTTI.
  return {sandbox,sheet,data,rules,trace,hidden,get,set:(r,c,v)=>data.set(key(r,c),v),
    setCourses:v=>{corsi=v;},setTopics:v=>{topics=v;}};
}
test('Config esistente: reset, aggiornamento corsi e nuovo reset senza eliminare foglio',()=>{
  const m=simulatedConfig();
  m.sandbox.inizializzaConfig();
  m.sandbox.aggiornaElencoClassi();
  assert.equal(m.get(2,2),'Classe A (Sezione 1) | 000998877665544332211');
  assert.equal(m.rules.get('2,2').kind,'list');
  assert.equal(m.get(10,25),'');
  assert.ok(m.hidden.has(25));
  m.sandbox.inizializzaConfig();
  m.sandbox.aggiornaElencoClassi();
  assert.equal(m.get(2,2),'Classe A (Sezione 1) | 000998877665544332211');
  assert.equal(m.trace.filter(x=>x[0]==='reset').length,2);
});
test('aggiornamento della lista conserva selezione valida e rimuove opzioni obsolete',()=>{
  const m=simulatedConfig();
  m.sandbox.inizializzaConfig();m.sandbox.aggiornaElencoClassi();
  m.set(2,2,'Classe B | 012345678901234567890');
  m.sandbox.aggiornaElencoClassi();
  assert.equal(m.get(2,2),'Classe B | 012345678901234567890');
  m.setCourses([{id:'42',name:'Classe nuova'}]);
  m.sandbox.aggiornaElencoClassi();
  assert.equal(m.get(2,2),'Classe nuova | 42');
  assert.equal(m.get(3,25),'');
  assert.deepEqual(m.rules.get('2,2').values,['Classe nuova | 42']);
});
test('aggiornamento topic mantiene TUTTI e conserva valori letterali con zeri e segni',()=>{
  const m=simulatedConfig();
  m.sandbox.inizializzaConfig();m.sandbox.aggiornaElencoClassi();m.sandbox.caricaArgomentiClasse();
  assert.equal(m.get(3,2),'TUTTI');
  assert.ok(m.rules.get('3,2').values.includes('0012'));
  assert.ok(m.rules.get('3,2').values.includes('=Nome'));
  m.set(3,2,'0012');m.sandbox.caricaArgomentiClasse();
  assert.equal(m.get(3,2),'0012');
  m.setTopics([]);m.sandbox.caricaArgomentiClasse();
  assert.equal(m.get(3,2),'TUTTI');
  assert.deepEqual(m.rules.get('3,2').values,['TUTTI','[Senza argomento]']);
  assert.ok(m.hidden.has(26));
});
test('elenco lungo usa intervallo nuovo, dopo valore valido, e amplia il foglio',()=>{
  const m=simulatedConfig({existing:false,maxRows:10,maxCols:3});
  m.sandbox.inizializzaConfig();
  m.setCourses(Array.from({length:105},(_,i)=>({id:String(1000+i),name:'Classe '+String(i).padStart(3,'0')})));
  m.sandbox.aggiornaElencoClassi();
  assert.equal(m.sheet.getMaxRows(),106);
  assert.equal(m.sheet.getMaxColumns(),25);
  assert.equal(m.rules.get('2,2').kind,'range');
  assert.equal(m.rules.get('2,2').range.getA1Notation(),'Y2:Y106');
  assert.ok(m.hidden.has(25));
  assert.equal(m.get(2,2),'Classe 000 | 1000');
  const attach=m.trace.findLastIndex(x=>x[0]==='attach'&&x[1]===2);
  const selected=m.trace.findLastIndex(x=>x[0]==='selected'&&x[1]===2);
  const detach=m.trace.findLastIndex(x=>x[0]==='detach'&&x[1]===2&&x[2]===2);
  const clear=m.trace.findLastIndex(x=>x[0]==='clear'&&x[2]===25);
  assert.ok(detach<clear&&clear<selected&&selected<attach);
  assert.ok(m.trace.slice(selected+1,attach).some(x=>x[0]==='flush'));
});
test('aggiornamento senza corsi non cancella la lista esistente',()=>{
  const m=simulatedConfig();m.sandbox.inizializzaConfig();m.sandbox.aggiornaElencoClassi();
  const old=m.get(2,2);m.setCourses([]);m.sandbox.aggiornaElencoClassi();
  assert.equal(m.get(2,2),old);assert.equal(m.rules.get('2,2').kind,'list');
});
console.log(passed+' test Config/menu superati. Convalida simulata; UI Google Sheets reale da verificare.');
