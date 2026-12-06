// #88-A 出力契約を独立した試験専用パーサで照合する。入力機能ではない。
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {test}=require('node:test');
const {performance}=require('node:perf_hooks');
const HEADER='状態,L1,L2,L3,L4,L5,L6,内部ID,対象階層,親ID,並び順,図ID,対象側,内容照合値,形式識別'.split(',');
const id=/^[A-Za-z0-9_-]{1,128}$/;
function decodeName(v){
  if(v==='')return null;
  assert(v.length<=512&&!/[\t\r\n]/.test(v));
  let out='';
  if(v.startsWith('t:')){
    const map={'\\':'\\',t:'\t',r:'\r',n:'\n'};
    for(let i=2;i<v.length;i++){
      if(v[i]==='\\'){assert(Object.hasOwn(map,v[++i]),'不正エスケープ');out+=map[v[i]];}
      else out+=v[i];
    }
  }else{
    const jp=/[\u3041-\u3096\u30a1-\u30fa\u30fc\u3400-\u4dbf\u4e00-\u9fff々]/u;
    assert([...v].every(c=>jp.test(c)||/[A-Za-z]/.test(c))&&jp.test(v)&&!(v.includes('年')&&(v.includes('月')||v.includes('日'))),'未保護名称');
    out=v;
  }
  assert(out.length<=255&&!/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/u.test(out));
  return out;
}
function parseForTest(input,sep=','){
  assert(sep===','||sep==='\t');
  let raw=input;
  if(typeof input!=='string'){
    assert(input.length<=24*1024*1024+3);
    raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(input);
  }
  if(raw.startsWith('\uFEFF'))raw=raw.slice(1);
  assert(raw.length<=8*1024*1024);
  const rows=[];let row=[],cell='',mode=0; // 0:開始、1:非引用、2:引用中、3:閉引用
  const pushCell=()=>{row.push(cell);assert(row.length<=15);cell='';mode=0;};
  const pushRow=()=>{pushCell();assert.equal(row.length,15);rows.push(row);assert(rows.length<=20001);row=[];};
  for(let i=0;i<raw.length;i++){
    const c=raw[i];
    if(mode===2){
      if(c==='"'){if(raw[i+1]==='"'){cell+='"';i++;}else mode=3;}
      else cell+=c;
    }else if(c===sep)pushCell();
    else if(c==='\r'||c==='\n'){pushRow();if(c==='\r'&&raw[i+1]==='\n')i++;}
    else if(c==='"'){assert.equal(mode,0,'不正引用');mode=2;}
    else{assert.notEqual(mode,3,'閉引用後の文字');mode=1;cell+=c;}
  }
  assert.notEqual(mode,2,'未閉鎖引用');
  if(row.length||cell.length||mode)pushRow();
  assert.deepEqual(rows.shift(),HEADER);
  const seen=new Set();
  return rows.map(row=>{
    assert(['通常','新設','廃止','名称変更'].includes(row[0]));
    const names=row.slice(1,7).map(decodeName),m=row.slice(7);
    const deepest=names.findLastIndex(x=>x!==null)+1;
    assert(deepest>0);
    if(m.every(x=>x===''))return {names,management:m,status:row[0]};
    const idOk=v=>v.startsWith('id:')&&id.test(v.slice(3))&&!Object.hasOwn(Object.prototype,v.slice(3));
    assert(idOk(m[0])&&!seen.has(m[0])&&m[1]==='L'+deepest&&(m[2]==='root:'||idOk(m[2]))&&/^ord:(?:0|[1-9][0-9]*)$/.test(m[3])&&idOk(m[4])&&['side:current','side:revised'].includes(m[5])&&/^fnv64:[0-9a-f]{16}$/.test(m[6])&&m[7]==='otm-managed:1');
    seen.add(m[0]);return {names,management:m,status:row[0]};
  });
}
function scenarios(){
  let n=0;const random={getRandomValues(b){b.fill(0);new DataView(b.buffer).setUint32(0,++n);return b;}};
  const used=new Set(),s=schema7Blank(used,random),node=(l,v,status)=>schema7Node(l,v,used,status,random);
  const a=node(1,'局'),b=node(3,''),c=node(4,'総務課'),d=node(4,'総務課'),w=node(5,'=1+1'),z=node(6,'00123'),retired=node(6,'旧','abolished');
  w.details=[z,retired];b.children=[c,w,d];a.children=[b];s.current=[a];
  const x=node(2,'新課','new'),y=node(3,'2026/12/01','renamed'),q=node(5,'t:ABC'),detail=node(6,'引用",\\\t\r\n😀'),closed=node(3,'廃止','abolished'),all=node(5,'全廃止'),allDetail=node(6,'廃止','abolished');
  y.prevName='旧課';y.note='前回メモ';y.originId=b.id;q.autoDetailParent=true;q.details=[detail];all.details=[allDetail];closed.children=[node(5,'除外')];x.children=[y,closed,all,node(4,'')];y.children=[q];s.revised=[x];
  s.notes=[{id:schema7NewId(used,random),targetId:y.id,text:'付箋',color:'yellow'}];
  s.links=[{id:schema7NewId(used,random),fromId:b.id,toId:y.id,relation:'organization',color:''}];
  s.meta.settings.hidden=[b.id];s.meta.settings.onlyChanged=true;s.meta.settings.visibleLayers=[true,false,false,false,true,false];
  s.meta.settings.includeNotes=true;s.meta.settings.collapseUnchanged=true;s.meta.settings.omitUnchangedTasks=true;s.meta.settings.diagramWidths=[120,125,140,150,250];s.meta.settings.printPaper='A3';s.meta.settings.arrowStyle='elbow';
  const original=JSON.stringify(s),I=schema7Validate(s);
  assert.equal(fnv1a64(''),'cbf29ce484222325');assert.equal(fnv1a64('a'),'af63dc4c8601ec8c');assert.equal(fnv1a64('foobar'),'85944171f73967e8');
  const independentHash=t=>{let hash=0xcbf29ce484222325n;for(const b of Buffer.from(t,'utf8'))hash=((hash^BigInt(b))*1099511628211n)&0xffffffffffffffffn;return hash.toString(16).padStart(16,'0');};
  for(const side of ['current','revised']){
    const raw=managedCsvText(s,side),bytes=Buffer.from(raw,'utf8');
    assert.deepEqual([...bytes.subarray(0,3)],[239,187,191]);
    assert(!/(^|[^\r])\n|\r(?!\n)/.test(raw));assert(raw.endsWith('\r\n'));
    const rows=parseForTest(bytes),entries=[...I.values()].filter(e=>e.side===side);
    assert.equal(rows.length,entries.length);
    const hash='fnv64:'+independentHash(schema7ContentIdentity(s,side));
    entries.forEach((e,i)=>{
      const names=Array(6).fill(null);e.path.forEach(v=>names[v.layer-1]=v.layer<=4?v.name:v.text);
      assert.deepEqual(rows[i].names,names);
      assert.equal(rows[i].status,({normal:'通常',new:'新設',abolished:'廃止',renamed:'名称変更'})[e.node.status]);
      assert.deepEqual(rows[i].management,['id:'+e.node.id,'L'+e.layer,e.parentId?'id:'+e.parentId:'root:','ord:'+e.position,'id:'+s.diagramId,'side:'+side,hash,'otm-managed:1']);
    });
    const visible=structuredClone(s);visible.meta.settings.hidden=[];visible.meta.settings.onlyChanged=false;visible.meta.settings.visibleLayers.fill(true);
    assert.equal(managedCsvText(visible,side),raw);
    const tsv=raw.replace(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/gm,'\t'); // quoted comma is preserved
    assert.deepEqual(parseForTest(tsv,'\t'),rows);
    const changed=structuredClone(s);changed[side][0].name+='改';assert.notEqual(managedCsvText(changed,side),raw);
    assert.equal(fnv1a64(schema7ContentIdentity(schema7Parse(original),side)),hash.slice(6));
  }
  assert.equal(managedEncodeName('総務課'),'総務課');
  for(const name of ['','t:ABC','00123','2026/12/01','=1+1','+1','-1','@abc','１２','総務\n','年日','年と月','ABC','総務 A','a,b','a"b','\\','\t','\r\n','😀',' 日本語 ','総務課'.repeat(85),'\\'.repeat(255),'😀'.repeat(127)+'字']){
    const e=managedEncodeName(name);assert.equal(decodeName(e),name);assert(!/^[=+\-@＝＋－＠]/u.test(e));
  }
  assert.equal(managedEncodeName('\\'.repeat(255)).length,512);
  assert.throws(()=>managedEncodeName('字'.repeat(256)));
  assert.throws(()=>managedEncodeName('😀'.repeat(128)));
  for(const name of ['t:\\q','t:\\','00123','t:\n','t:'+'字'.repeat(256),'t:'+'\\'.repeat(511)])assert.throws(()=>decodeName(name));
  const large=structuredClone(s);large.current[0].name='字'.repeat(256);const largeBefore=JSON.stringify(large);
  assert.throws(()=>managedCsvText(large,'current'),/255.*|256単位/);assert.equal(JSON.stringify(large),largeBefore);
  assert.throws(()=>managedCsvText(schema7Blank(used,random),'current'));
  const newRow=['通常','t:','','','','','','','','','','','','',''].join(',');
  assert.deepEqual(parseForTest(HEADER.join(',')+'\r\n'+newRow)[0].management,Array(8).fill(''));
  assert.equal(parseForTest(HEADER.join('\t')+'\r\n'+newRow.replace(/,/g,'\t'),'\t')[0].names[0],'');
  for(const invalid of [newRow+',',newRow.slice(0,-1),newRow.replace('t:','"t:'),newRow.replace('t:','"t:"x'),newRow.replace('t:','t:"'),newRow.replace('t:','t:\\q'),newRow.replace('t:','"t:\r\n"'),newRow+'id:x',newRow+'\r\n\r\n']){
    assert.throws(()=>parseForTest(HEADER.join(',')+'\r\n'+invalid));
  }
  assert.throws(()=>parseForTest(Buffer.from([0xff])));
  assert.throws(()=>parseForTest('\uFEFF\uFEFF'+HEADER.join(',')));
  assert.throws(()=>parseForTest('x'.repeat(8*1024*1024+1)));
  assert.throws(()=>parseForTest(Buffer.alloc(24*1024*1024+4)));
  assert.throws(()=>parseForTest(HEADER.join(',')+'\n'+(newRow+'\n').repeat(20001)));
  const plan=schema7PlanNextCurrent(s,random),next=plan.next,NI=schema7Validate(next);
  assert.deepEqual(plan.counts,[3,1,1]);assert.deepEqual(plan.excluded,[1,2,1]);
  assert.deepEqual(next.current[0].children.map(n=>n.name),['2026/12/01','']);
  assert.equal(next.current[0].children[0].children[0].details[0].text,detail.text);
  const oldIds=schema7UsedIds(s,I);
  assert(!oldIds.has(next.diagramId)&&[...NI.values()].every(e=>!oldIds.has(e.node.id)&&e.node.status==='normal'&&!Object.hasOwn(e.node,'originId')&&!Object.hasOwn(e.node,'autoDetailParent')&&!e.node.prevName&&!e.node.note));
  assert.deepEqual(next.revised,[]);assert.deepEqual(next.links,[]);assert.deepEqual(next.notes,[]);
  assert.deepEqual(next.meta.settings.visibleLayers,Array(6).fill(true));assert.deepEqual(next.meta.settings.hidden,[]);
  for(const k of ['onlyChanged','collapseUnchanged','omitUnchangedTasks','includeNotes'])assert.equal(next.meta.settings[k],false);
  for(const k of ['diagramSize','diagramWidths','autoTaskWidth','centerGap','arrowStyle','showLegend','showCounts','alignLevel','printPaper'])assert.deepEqual(next.meta.settings[k],s.meta.settings[k]);
  assert.deepEqual(schema7Parse(JSON.stringify(next)),next);
  assert.equal(schema7PlanCopy(next,random).revised.length,1);
  const none=structuredClone(s);none.revised=[];none.notes=[];none.links=[];assert.throws(()=>schema7PlanNextCurrent(none,random),/改正後に組織がありません/);
  none.revised=[structuredClone(closed)];assert.throws(()=>schema7PlanNextCurrent(none,random),/廃止対象を除くと/);
  assert.equal(JSON.stringify(s),original);
  // 代表規模の計測値をCIログへ。時間を合否の固定値にはしない。
  const big=schema7Blank(used,random);
  for(let i=0;i<100;i++){
    const org=node(3,'架空課'+i);big.current.push(org);
    for(let j=0;j<49;j++)org.children.push(node(5,'架空業務'+j));
  }
  const start=performance.now(),raw=managedCsvText(big,'current'),elapsed=performance.now()-start;
  assert.equal(parseForTest(Buffer.from(raw)).length,5000);
  console.log('#88-A 5000行: '+elapsed.toFixed(1)+' ms, '+(raw.length-1)+' UTF-16, '+Buffer.byteLength(raw)+' bytes');
  // 既存IDの重複、管理列混在、形式識別・階層・状態の不正を試験専用解析で拒否。
  const first=managedCsvText(s,'current').split('\r\n')[1],header=HEADER.join(',')+'\r\n';
  assert.throws(()=>parseForTest(header+first+'\r\n'+first));
  for(const modified of [first.replace('otm-managed:1','otm-managed:2'),first.replace('ord:0','ord:00'),first.replace('side:current','side:other'),first.replace(',L1,',',L2,'),first.replace(/^通常/,'')])
    assert.throws(()=>parseForTest(header+modified));
  const rowLimit=schema7Blank(used,random),org=node(3,'架空課');
  rowLimit.current=[org];
  for(let i=0;i<20000;i++)org.children.push(node(5,'架空業務'));
  assert.throws(()=>managedCsvText(rowLimit,'current'),/20,000行/);
  const charLimit=schema7Blank(used,random),long='\\'.repeat(255);
  let parent=node(1,long);charLimit.current=[parent];
  for(let l=2;l<=4;l++){const child=node(l,long);parent.children=[child];parent=child;}
  for(let i=0;i<3300;i++)parent.children.push(node(5,long));
  assert.throws(()=>managedCsvText(charLimit,'current'),/8 Mi UTF-16/);

}
test('#88-A 管理CSVの独立解析・可逆性・次回現行計画',()=>{
  const html=fs.readFileSync(path.join(__dirname,'..','org-transition-maker.html'),'utf8');
  const script=html.split('<script>')[1].split('</script>')[0];
  new Function(script);
  const stub={addEventListener(){},querySelector(){return stub;},querySelectorAll(){return [];},classList:{add(){},remove(){},toggle(){},contains(){return false;}},style:{},dataset:{},setAttribute(){},append(){},focus(){},select(){},getContext(){return {font:'',measureText(){return {width:10};}};}};
  const document={querySelector(){return stub;},querySelectorAll(){return [];},createElement(){return stub;},createTextNode(){return stub;},addEventListener(){},body:stub};
  const storage={getItem(){return null;},setItem(){},removeItem(){}};
  const code=script.split('/* ---------- 起動 ---------- */')[0];
  const run=new Function('document','location','localStorage','window','assert','parseForTest','decodeName','HEADER','Buffer','performance',code+'\n('+scenarios.toString()+')();');
  run(document,{pathname:'/test'},storage,{addEventListener(){}},assert,parseForTest,decodeName,HEADER,Buffer,performance);
});

test('#88-B 本体管理入力の厳格解析・全件照合（反映前）',()=>{
  const html=fs.readFileSync(path.join(__dirname,'..','org-transition-maker.html'),'utf8');
  const code=html.split('<script>')[1].split('</script>')[0].split('/* ---------- 起動 ---------- */')[0];
  const stub={addEventListener(){},querySelector(){return stub;},querySelectorAll(){return [];},classList:{add(){},remove(){},toggle(){},contains(){return false;}},style:{},dataset:{},setAttribute(){},append(){},focus(){},select(){},getContext(){return {font:'',measureText(){return {width:10};}};}};
  const document={querySelector(){return stub;},querySelectorAll(){return [];},createElement(){return stub;},createTextNode(){return stub;},addEventListener(){},body:stub};
  const storage={getItem(){return null;},setItem(){},removeItem(){}};
  const check=()=>{
    let n=0;const random={getRandomValues(b){b.fill(0);new DataView(b.buffer).setUint32(0,++n);return b;}};
    const used=new Set(),s=schema7Blank(used,random),node=(l,v,status)=>schema7Node(l,v,used,status,random);
    const a=node(2,'架空部'),b=node(4,''),c=node(4,''),w=node(5,'=1+1'),d=node(6,'引用",\\\t\r\n😀');
    a.children=[b,c,w];w.details=[d];s.current=[a];s.revised=[node(3,'改正課','new')];
    const before=JSON.stringify(s);
    for(const side of ['current','revised']){
      const csv=managedCsvText(s,side);
      const bytes=new TextEncoder().encode(csv);
      const rows=managedParseInput(managedDecodeCsvBytes(bytes));
      const result=managedMatchInput(s,rows);
      assert.equal(result.side,side);
      const independent=parseForTest(bytes);
      assert.deepEqual(rows.map(r=>({names:r.names,management:r.management,status:MANAGED_STATUS[r.status]})),independent);
      const tsv=managedParseRows(csv).map(row=>row.map(managedCsvCell).join('\t'));
      tsv.unshift(MANAGED_HEADER.join('\t'));
      assert.deepEqual(managedParseInput(tsv.join('\r'),'\t'),rows);
      assert.equal(managedMatchInput(s,rows.slice().reverse()).side,side);
    }
    const csv=managedCsvText(s,'current'),lines=csv.trimEnd().split('\r\n'),header=lines[0],first=lines[1];
    const rejects=[header,header+'\n'+first, csv+first+'\n',csv.replace('ord:0','ord:00'),csv.replace('root:','id:x'),csv.replace('side:current','side:revised'),csv.replace('otm-managed:1','otm-managed:2'),csv.replace('fnv64:','sha256:'),csv.replace('架空部','00123'),csv.replace('架空部','t:\\q'),csv.replace('架空部','t:'+'字'.repeat(256)),csv+'\n',csv.replace(first,first.slice(0,-1)),csv.replace(first,first+',')];
    for(const input of rejects)assert.throws(()=>managedMatchInput(s,managedParseInput(input)));
    const fresh=JSON.parse(before);fresh.current[0].name='別部';
    assert.throws(()=>managedMatchInput(fresh,managedParseInput(csv)));
    const newLine=['通常','','架空部','','','新業務','','','','','','','','',''].join(',');
    assert.equal(managedMatchInput(s,managedParseInput(csv+newLine)).rows.at(-1).id,null);
    assert.throws(()=>managedMatchInput(s,managedParseInput(csv+newLine+',extra')));
    for(const input of ['\uFEFF'+csv,'x'.repeat(MANAGED_LIMITS.chars+1),header+'\n'+(newLine+'\n').repeat(MANAGED_LIMITS.rows+1)])assert.throws(()=>managedParseInput(input));
    assert.throws(()=>managedDecodeCsvBytes(Uint8Array.of(255)));
    assert.throws(()=>managedDecodeCsvBytes(new Uint8Array(MANAGED_LIMITS.bytes+1)));
    for(const value of ['', '総務課','t:ABC','00123','2026/12/01','\\'.repeat(255),'😀'.repeat(127)+'字','引用",\\\t\r\n']){
      assert.equal(managedDecodeName(managedEncodeName(value)),value);
    }
    // 操作ガイドの入力例が本体の復号規則と一致すること。
    for(const [cell,name] of [['t:00123','00123'],['t:=1+1','=1+1'],['t:C:\\\\new','C:\\new'],['t:t:ABC','t:ABC'],['t:',''],['t:\\t\\n\\r','\t\n\r']]){
      assert.equal(managedDecodeName(cell),name);
    }
    assert.equal(managedDecodeName(''),null);
    assert.equal(JSON.stringify(s),before);
    const big=schema7Blank(used,random);
    for(let i=0;i<100;i++){const org=node(3,'架空課'+i);big.current.push(org);for(let j=0;j<49;j++)org.children.push(node(5,'架空業務'+j));}
    const raw=managedCsvText(big,'current'),start=performance.now();
    assert.equal(managedMatchInput(big,managedParseInput(raw)).rows.length,5000);
    console.log('#88-B 5000行 解析・照合: '+(performance.now()-start).toFixed(1)+' ms');
  };
  new Function('document','location','localStorage','window','assert','parseForTest','performance',code+'\n('+check.toString()+')();')(document,{pathname:'/test'},storage,{addEventListener(){}},assert,parseForTest,performance);
});

test('#88-B 独立した一括編集候補・所属と状態の解決',()=>{
  const html=fs.readFileSync(path.join(__dirname,'..','org-transition-maker.html'),'utf8');
  const code=html.split('<script>')[1].split('</script>')[0].split('/* ---------- 起動 ---------- */')[0];
  const stub={addEventListener(){},querySelector(){return stub;},querySelectorAll(){return [];},classList:{add(){},remove(){},toggle(){},contains(){return false;}},style:{},dataset:{},setAttribute(){},append(){},focus(){},select(){},getContext(){return {font:'',measureText(){return {width:10};}};}};
  const document={querySelector(){return stub;},querySelectorAll(){return [];},createElement(){return stub;},createTextNode(){return stub;},addEventListener(){},body:stub};
  const storage={getItem(){return null;},setItem(){},removeItem(){}};
  const check=()=>{
    let n=0;const random={getRandomValues(b){b.fill(0);new DataView(b.buffer).setUint32(0,++n);return b;}};
    const used=new Set(),s=schema7Blank(used,random),node=(l,v,status)=>schema7Node(l,v,used,status,random);
    const a=node(2,'架空部'),b=node(4,''),c=node(4,''),w=node(5,'業務'),d=node(6,'詳細','abolished'),e=node(6,'別詳細');
    a.children=[b,c,w];w.details=[d,e];s.current=[a];s.revised=[node(3,'改正課','new')];
    const before=JSON.stringify(s),csv=managedCsvText(s,'current');
    const plan=(raw,side='current')=>{const session=managedImportSession(s,raw,',',random);assert.equal(session.side,side);return [session,managedPlanInput(s,session)];};
    const table=managedParseRows(csv),encode=rows=>[MANAGED_HEADER,...rows].map(r=>r.map(managedCsvCell).join(',')).join('\r\n');
    assert.equal(plan(csv)[1].changed,false);
    assert.equal(plan(encode(table.slice().reverse()))[1].changed,false);
    const rename=structuredClone(table);rename[0][2]='改名部';
    let [session,p]=plan(encode(rename));
    assert(p.issues.length>0);assert.equal(p.next,null);
    while(p.issues.length){
      for(const issue of p.issues){
        const oldId=session.ids.get(issue.key.slice(7));
        const old=schema7Index(s).get(oldId);
        assert(old);session.resolutions.set(issue.key,old.parentId??'root:');
      }
      p=managedPlanInput(s,session);
    }
    assert.equal(p.next.current[0].name,'改名部');
    assert.deepEqual(p.next.current[0].children.map(x=>x.id),[b.id,c.id,w.id]);
    assert.equal(p.next.current[0].children[2].details[0].status,'abolished');
    const moved=structuredClone(table);
    moved.find(row=>row[7]==='id:'+w.id)[4]='t:';
    [session,p]=plan(encode(moved));assert(p.issues.some(x=>x.key.startsWith('parent:')));
    session.resolutions.set(p.issues[0].key,c.id);p=managedPlanInput(s,session);
    while(p.issues.length){
      for(const issue of p.issues)session.resolutions.set(issue.key,w.id);
      p=managedPlanInput(s,session);
    }
    assert.equal(schema7Index(p.next).get(w.id).parentId,c.id);
    assert.equal(schema7Index(p.next).get(d.id).parentId,w.id);
    const added=structuredClone(table);
    added.push(['通常','','架空部','新課','','','','','','','','','','','']);
    added.push(['通常','','架空部','新課','','新業務','','','','','','','','','']);
    [session,p]=plan(encode(added));assert.equal(p.issues.length,0);
    const first=p.next.current[0].children.at(-1);
    assert.equal(first.name,'新課');assert.equal(first.children[0].text,'新業務');
    assert.equal(managedPlanInput(s,session).next.current[0].children.at(-1).id,first.id);
    const changed=structuredClone(table);changed.find(row=>row[7]==='id:'+w.id)[0]='廃止';
    p=plan(encode(changed))[1];assert.equal(p.issues.length,0);
    assert(p.next.current[0].children[2].details.every(x=>x.status==='abolished'));
    assert.equal(JSON.stringify(s),before);
  };
  new Function('document','location','localStorage','window','assert',code+'\n('+check.toString()+')();')(document,{pathname:'/test'},storage,{addEventListener(){}},assert);
});


test('#88-B 例外状態・自動生成親整理・大規模再検証',()=>{
  const html=fs.readFileSync(path.join(__dirname,'..','org-transition-maker.html'),'utf8');
  const code=html.split('<script>')[1].split('</script>')[0].split('/* ---------- 起動 ---------- */')[0];
  const stub={addEventListener(){},querySelector(){return stub;},querySelectorAll(){return [];},classList:{add(){},remove(){},toggle(){},contains(){return false;}},style:{},dataset:{},setAttribute(){},append(){},focus(){},select(){},getContext(){return {font:'',measureText(){return {width:10};}};}};
  const document={querySelector(){return stub;},querySelectorAll(){return [];},createElement(){return stub;},createTextNode(){return stub;},addEventListener(){},body:stub};
  const storage={getItem(){return null;},setItem(){},removeItem(){}};
  const check=()=>{
    let n=0;const random={getRandomValues(b){b.fill(0);new DataView(b.buffer).setUint32(0,++n);return b;}};
    const used=new Set(),s=schema7Blank(used,random),node=(l,v,status)=>schema7Node(l,v,used,status,random);
    const a=node(3,'架空課'),w=node(5,'自動親'),v=node(5,'通常親'),d=node(6,'詳細'),x=node(5,'例外業務','abolished');
    w.details=[d];w.autoDetailParent=true;a.children=[w,v,x];s.revised=[a];
    const rows=managedParseRows(managedCsvText(s,'revised')),encode=rows=>[MANAGED_HEADER,...rows].map(r=>r.map(managedCsvCell).join(',')).join('\r\n');
    const byId=(t,id)=>t.find(r=>r[7]==='id:'+id);
    const changed=structuredClone(rows);byId(changed,x.id)[5]='例外改名';byId(changed,d.id)[5]='通常親';
    const p=managedImportSession(s,encode(changed),',',random),plan=managedPlanInput(s,p);
    assert.equal(plan.issues.length,0);assert.equal(plan.removedParents.length,1);
    const I=schema7Validate(plan.next);
    assert(!I.has(w.id));assert.equal(I.get(d.id).parentId,v.id);assert.equal(I.get(x.id).node.status,'abolished');
    const protectedRows=structuredClone(changed);byId(protectedRows,w.id)[5]='独立親';
    const protect=managedPlanInput(s,managedImportSession(s,encode(protectedRows),',',random));
    assert.equal(protect.issues.length,0);assert.equal(protect.removedParents.length,0);
    assert(!schema7Index(protect.next).get(w.id).node.autoDetailParent);
    assert.equal(managedPlanInput(s,managedImportSession(s,encode(rows),',',random)).changed,false);
    // 代表規模と上限。全行の照合・候補生成・再計算を別計測。
    for(const size of [500,5000,20000]){
      const big=schema7Blank(used,random);
      for(let i=0;i<size/50;i++){
        const org=node(3,'架空課'+i);big.current.push(org);
        for(let j=0;j<49;j++)org.children.push(node(5,'架空業務'+j));
      }
      const raw=managedCsvText(big,'current'),start=performance.now();
      const session=managedImportSession(big,raw,',',random),parsed=performance.now();
      assert.equal(managedPlanInput(big,session).changed,false);
      const planned=performance.now();
      assert.equal(managedPlanInput(big,session).changed,false);
      console.log('#88-B '+size+'行 セッション '+(parsed-start).toFixed(1)+'ms 候補 '+(planned-parsed).toFixed(1)+'ms 再検証 '+(performance.now()-planned).toFixed(1)+'ms');
    }
  };
  new Function('document','location','localStorage','window','assert','performance',code+'\n('+check.toString()+')();')(document,{pathname:'/test'},storage,{addEventListener(){}},assert,performance);
});
