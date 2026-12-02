// #22 重点関数テスト（Node.js標準機能のみ。DOMと文字幅を模擬し、実ブラウザの代わりにはならない）
const fs=require('node:fs');
const path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const testSource=String.raw`
renderDiagram=()=>{};renderToolbar=()=>{};renderPanel=()=>{};toast=()=>{};
const report=[],assert=(cond,msg)=>{if(!cond)throw Error(msg);report.push(msg);};
const clean=()=>{const c=runChecks();return c.leaks.length===0&&c.orphans.length===0;};
setState(normalize(JSON.parse(city)));
assert(clean(),'既存都市サンプル：漏れ・出所不明0');
assert(transitionRows().every(r=>r.length===12),'既存サンプルCSVの全行12列');
for(const level of [0,1,2])for(const paper of ['A4','A3']){
  state.meta.settings.alignLevel=level;state.meta.settings.printPaper=paper;
  const p=makePrintPages();assert(p&&p.length>0,'既存サンプル印刷 '+level+' '+paper);
}
const imported=defaultState();
assert(buildFromRows(parseImport(currentCsv).rows,imported.current)===73,'既存5列CSV現行73業務');
buildFromRows(parseImport(revisedCsv).rows,imported.revised);setState(imported);
const oldMatch=autoMatchRevised();
assert(oldMatch.cont===43&&oldMatch.moved===23&&runChecks().leaks.length===6&&runChecks().orphans.length===4,'既存5列CSV自動対応の件数');
setState(normalize(fixture));
assert(clean(),'詳細サンプル：漏れ・出所不明0');
const I=buildIndex();
assert(I.get('detail_store').kind==='detail'&&I.get('detail_store').parentTask.id==='task_doc','詳細索引と親ID');
const details=buildSvg('export');
assert(details.anchors.task.detail_store&&details.anchors.task.detail_rstore&&!details.svg.includes('data-kind='),'詳細端点・出力SVGに編集UIなし');
assert(details.svg.includes('stroke-dasharray="6 4"'),'他部移管の破線');
assert(!partialTaskIds(I).has('task_data')&&partialTaskIds(I).has('task_doc')&&partialTaskIds(I).has('task_rbdoc'),'全詳細移管と一部移管の区別');
assert(displayLinks(I).length===8,'詳細表示時は8本');
state.meta.settings.showDetails=false;
const hidden=buildSvg('export');
assert(!hidden.anchors.task.detail_store&&hidden.anchors.task.task_doc&&hidden.H<details.H&&hidden.svg.includes('一部'),'詳細非表示：親への矢印・一部・帯高さ');
assert(displayLinks(I).length===5,'集約で8本から5本、分岐を維持');
assert(state.links.length===8,'表示変更は保存リンクを変更しない');
const rows=transitionRows();
assert(rows.every(r=>r.length===12)&&rows[0][4]==='現行_詳細'&&rows[0][10]==='改正後_詳細','CSV詳細列');
assert(rows.filter(r=>r[10]==='台帳・目録').length===2,'CSV統合は移行元ごとの行');
assert(rows.filter(r=>r[4]==='連絡').length===2,'CSV分割は移行先ごとの行');
assert(rows.some(r=>r[4]==='旧帳票'&&r[5]==='廃止')&&rows.some(r=>r[10]==='電子署名'&&r[5]==='新設'),'CSV詳細の廃止・新設');
assert(rows.some(r=>r[3]==='照会対応'&&!r[4]&&r[5]==='継続'),'詳細なし業務の継続');
const loaded=normalize(JSON.parse(JSON.stringify(state)));
assert(loaded.schemaVersion===3&&!loaded.meta.settings.showDetails&&loaded.links.length===8,'JSON詳細・リンク・設定を復元');
const ch=changedDepts();
assert(!ch.has('dept_d')&&!ch.has('dept_rd')&&ch.has('dept_a')&&ch.has('dept_rb'),'部の変更判定');
const unchanged=unchangedTaskIds(I,runChecks());
assert(unchanged.has('task_keep')&&unchanged.has('task_rkeep')&&!unchanged.has('task_doc')&&!unchanged.has('task_rdoc'),'詳細移管のある親業務を省略しない');
state.meta.settings.omitUnchangedTasks=true;state.meta.settings.collapseUnchanged=true;
const om=buildSvg('export');
assert(om.anchors.task.task_doc&&om.svg.includes('変更なし'),'折りたたみ・業務省略との整合');
state.meta.settings.onlyChanged=true;
assert(!buildSvg('export').svg.includes('定例業務'),'部の絞り込み');
state.meta.settings.onlyChanged=false;state.meta.settings.collapseUnchanged=false;state.meta.settings.omitUnchangedTasks=false;
for(const show of [true,false])for(const level of [0,1,2])for(const paper of ['A4','A3']){
  state.meta.settings.showDetails=show;state.meta.settings.alignLevel=level;state.meta.settings.printPaper=paper;
  const p=makePrintPages();assert(p&&p.every(v=>!v.svg.includes('data-kind=')),'詳細サンプル印刷 '+show+' '+level+' '+paper);
}
const make=()=>{const d=defaultState(),add=(side,dep,sec,team)=>{let a=d[side].find(x=>x.name===dep);if(!a){a=mkNode(0,dep);d[side].push(a);}let b=a.children.find(x=>x.name===sec);if(!b){b=mkNode(1,sec);a.children.push(b);}const t=mkNode(2,team);b.children.push(t);return t;};return {d,add};};
const {d,add}=make();
const c=add('current','A部','資料課','管理係'),a=add('revised','A部','資料課','管理係'),b=add('revised','B部','移管課','新係');
const parent=mkTask('文書管理');parent.details=[mkDetail('受付'),mkDetail('保存'),mkDetail('送付'),mkDetail('旧帳票','abolished')];c.tasks.push(parent);
const copied=cloneTask(parent,true);a.tasks.push(copied);
const plain=mkTask('照会');c.tasks.push(plain);a.tasks.push(cloneTask(plain,true));
setState(d);
assert(clean(),'詳細の複製・廃止除外');
assert(rangeIds(parent.details[0].id,parent.details[2].id).length===3,'詳細のShift範囲選択');
selectTask(parent.details[0].id,{ctrl:false,shift:false});selectTask(parent.details[1].id,{ctrl:true,shift:false});
assert(ui.multi.length===2,'詳細のCtrl複数選択');
performLink({type:'detail',id:parent.details[1].id},'team',b.id);
assert(state.links.length===1&&state.links[0].fromType==='detail'&&state.links[0].toType==='detail','詳細の移管操作');
assert(copied.details.length===2&&b.tasks[0].details.length===1&&clean(),'移動した詳細のコピーだけ削除');
performLink({type:'detail',id:parent.details[2].id},'team',b.id);
assert(b.tasks.length===1&&b.tasks[0].details.length===2&&clean(),'同一の親業務へ追加移管');
const movedId=parent.details[1].id,linkId=state.links[0].id;
removeLink(linkId);assert(runChecks().leaks.includes(movedId)&&runChecks().orphans.length===1,'詳細リンク解除で漏れ・出所不明');
undo();assert(clean(),'リンク解除Undo');redo();assert(runChecks().leaks.includes(movedId),'リンク解除Redo');undo();
const cx=buildIndex().get(parent.details[0].id);
moveIn(cx.list,cx.task,1);assert(buildIndex().get(cx.parentTask.id).task.details[1].id===cx.task.id,'詳細並べ替え');
undo();assert(buildIndex().get(cx.parentTask.id).task.details[0].id===cx.task.id,'並べ替えUndo');
const par=buildIndex().get(parent.id);ctxForTask(par).find(v=>v&&v.label==='詳細を追加').fn();
assert(buildIndex().get(parent.id).task.details.length===5,'右クリック相当の詳細追加');
undo();assert(buildIndex().get(parent.id).task.details.length===4,'詳細追加Undo');
const to=buildIndex().get(state.links[0].toId);bulkStatus([to.task.id],'new');
assert(!state.links.some(l=>l.toId===to.task.id)&&runChecks().leaks.includes(movedId),'詳細の新設変更で既存対応を解除');
undo();assert(clean(),'状態変更Undo');
const del=buildIndex().get(state.links[0].toId);removeTasks([del.task.id]);commit();
assert(!buildIndex().has(del.task.id)&&runChecks().leaks.includes(movedId),'詳細削除と関連リンク削除');
undo();assert(clean(),'詳細削除Undo');
const act=make(),ct=act.add('current','A部','課','係'),rt=act.add('revised','B部','課','係');
const mp=mkTask('統合前');mp.details=[mkDetail('甲'),mkDetail('乙')];ct.tasks.push(mp);
const rp=mkTask('統合後');rp.details=[mkDetail('甲乙')];rt.tasks.push(rp);
setState(act.d);performMulti(mp.details.map(v=>v.id),'detail',rp.details[0].id);
assert(state.links.length===2&&clean(),'詳細複数選択で統合');
const split=mkTask('分割先');split.details=[mkDetail('甲の一部')];rt.tasks.push(split);commit();
performLink({type:'detail',id:mp.details[0].id},'detail',split.details[0].id);
assert(state.links.filter(l=>l.fromId===mp.details[0].id).length===2&&clean(),'詳細の分割');
const full=make(),ft=full.add('current','A部','課','係'),fr=full.add('revised','B部','課','係');
const fp=mkTask('全部');fp.details=[mkDetail('一'),mkDetail('二')];ft.tasks.push(fp);
setState(full.d);performLink({type:'task',id:fp.id},'team',fr.id);
assert(fr.tasks.length===1&&fr.tasks[0].details.length===2&&state.links.length===2&&clean(),'親を選んで全詳細移管');
performLink({type:'task',id:fp.id},'team',fr.id);
assert(state.links.length===2&&fr.tasks[0].details.length===2,'全詳細の二重移管を防止');
const teamCase=make(),tc=teamCase.add('current','A部','課','係'),tr=teamCase.add('revised','B部','課','係');
const tp=mkTask('係全体');tp.details=[mkDetail('一'),mkDetail('二')];tc.tasks.push(tp);
setState(teamCase.d);performLink({type:'team',id:tc.id},'team',tr.id);
assert(clean()&&tr.tasks[0].details.length===2,'係ごとの移管でも詳細を複製');
const extra=mkDetail('追加詳細');tr.tasks[0].details.push(extra);commit();
assert(runChecks().orphans.includes(extra.id),'包括移管でも対応のない詳細を検出');
const it=defaultState();
const parsed=parseImport('部,課,係,業務,詳細,状態\nA部,資料課,管理係,文書管理,受付,\n,,,,保存,\n,,,,旧帳票,廃止\n,,,照会対応,,');
assert(parsed.rows.length===4&&parsed.rows[1].task==='文書管理','6列CSVの空欄親引き継ぎ');
assert(parseImport('部,課,係,業務,詳細,状態\nA部,課,係,,孤立詳細,').warns.length===1,'親がない詳細行を警告');
buildFromRows(parsed.rows,it.current);
buildFromRows(parseImport('部,課,係,業務,詳細,状態\nA部,資料課,管理係,文書管理,受付,\n,,,照会対応,,\nB部,移管課,新係,文書管理,保存,\n,,,,電子署名,新設').rows,it.revised);
setState(it);const matched=autoMatchRevised();
assert(matched.cont===2&&matched.moved===1&&clean(),'詳細の自動対応・新設廃止判定');
const many=make(),source=mkTask('共通移管');source.details=[mkDetail('移管元')];
const targets=[];
for(let n=0;n<8;n++){
  const l=many.add('current','架空部','架空課','係'+n),r=many.add('revised','架空部','架空課','係'+n);
  r.originId=l.id;
  for(let m=0;m<9;m++){const k=mkTask('定例業務'+n+'-'+m);l.tasks.push(k);r.tasks.push(cloneTask(k,true));}
  if(n===0)l.tasks.push(source);
  const k=mkTask('共通移管'+n);k.details=[mkDetail('移管先'+n)];r.tasks.push(k);targets.push(k.details[0]);
}
many.d.links=targets.map(v=>({id:uid('link'),fromType:'detail',fromId:source.details[0].id,toType:'detail',toId:v.id,color:''}));
setState(many.d);
for(const show of [true,false])for(const paper of ['A4','A3']){
  state.meta.settings.showDetails=show;state.meta.settings.alignLevel=2;state.meta.settings.printPaper=paper;
  const pages=makePrintPages();
  assert(pages&&pages.length>1,'複数印刷ページ '+show+' '+paper);
  const endpoint=show?source.details[0].id:source.id;
  const sourcePage=pages.findIndex(p=>p.anchors.task[endpoint]);
  const other=pages.findIndex((p,i)=>i!==sourcePage&&p.svg.includes('#'));
  assert(sourcePage>=0&&other>=0&&pages[sourcePage].svg.includes('#'),'詳細跨ページ参照番号の両端 '+show+' '+paper);
  const projected=displayLinks(buildIndex());
  const across=projected.filter(l=>pages.findIndex(p=>p.anchors.task[l.fromId])!==pages.findIndex(p=>p.anchors.task[l.toId]));
  assert(across.length>0&&across.every(l=>{const token='#'+l.number;const a=pages.find(p=>p.anchors.task[l.fromId]),b=pages.find(p=>p.anchors.task[l.toId]);return a?.svg.includes(token)&&b?.svg.includes(token); }),'同じ参照番号で追える '+show+' '+paper);
}
return report;`;

function execute(html,city,currentCsv,revisedCsv,fixture){
  const stub={addEventListener(){},querySelector(){return stub;},querySelectorAll(){return [];},classList:{add(){},remove(){},toggle(){},contains(){return false;}},style:{},dataset:{},setAttribute(){},append(){},focus(){},select(){},getContext(){return {font:'',measureText(t){const fs=Number(this.font.match(/[\d.]+(?=px)/)?.[0]||12.5);return {width:[...String(t)].reduce((w,c)=>w+fs*(c.charCodeAt(0)>255?1:0.6),0)};}};}};
  const doc={querySelector(){return stub;},querySelectorAll(){return [];},createElement(){return stub;},createTextNode(){return stub;},addEventListener(){},body:stub};
  const storage={getItem(){return null;},setItem(){},removeItem(){}};
  const script=html.split('<script>')[1].split('</script>')[0];
  new Function(script); // HTML中の全JavaScriptの構文検査
  const code=script.split('/* ---------- 起動 ---------- */')[0];
  const run=new Function('document','location','localStorage','window','confirm','city','currentCsv','revisedCsv','fixture',code+testSource);
  return run(doc,{pathname:'/test'},storage,{addEventListener(){}},()=>true,city,currentCsv,revisedCsv,fixture);
}
const results=execute(read('org-transition-maker.html'),read('samples/sample-city-reorg.json'),read('samples/sample-city-current.csv'),read('samples/sample-city-revised.csv'),JSON.parse(read('samples/sample-task-details.json')));
for(const result of results)console.log('OK '+result);
console.log(results.length+'項目成功');
