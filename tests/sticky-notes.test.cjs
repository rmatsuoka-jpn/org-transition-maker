// #21 重点関数テスト（Node.js標準機能のみ。DOMと文字幅を模擬し、実ブラウザの代わりにはならない）
const fs=require('node:fs');
const path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const testSource=String.raw`
  renderDiagram=()=>{};renderToolbar=()=>{};renderPanel=()=>{};toast=()=>{};
  requestChoice=(spec,done)=>done(spec.safe==='none'?'none':confirm(spec.title+'\n'+spec.summary)?spec.choices[0].id:spec.safe);
  const report=[],assert=(cond,msg)=>{if(!cond)throw Error(msg);report.push(msg);};
  setState(reloadFixture(fixture));const I=buildIndex();
  const baseline=buildSvg('export'),csv=JSON.stringify(transitionRows()),checks=JSON.stringify(runChecks()),changed=JSON.stringify([...changedDepts()]);
  for(const side of ['current','revised']){
    for(const kind of ['node','task','detail']){
      const targets=[...I.values()].filter(x=>x.side===side&&x.kind===kind);
      for(const x of kind==='node'?[2,3,4].map(l=>targets.find(x=>x.layer===l)):[targets[0]]){
        const id=(x.node||x.node).id;
        const menu=(kind==='node'?ctxForNode(x):ctxForTask(x)).find(v=>v?.label==='付箋を追加');
        menu.fn();const n=state.notes.at(-1);assert(n.targetId===id&&n.color==='yellow','右クリック追加 '+side+' '+kind+' '+(x.layer??''));
        updateNote(n.id,{text:'メモ '+side+' '+kind,color:'blue'});
      }
    }
  }
  const a=addNote('detail_store'),b=addNote('detail_store');
  updateNote(a.id,{text:'<確認>&"\n'+ '長文'.repeat(45),color:'pink'});
  updateNote(b.id,{text:'別のメモ',color:'yellow'});
  const edit=buildSvg('edit');
  assert(edit.noteIds.includes(a.id)&&edit.svg.includes('&lt;確認&gt;&amp;&quot;')&&edit.svg.includes('stroke-dasharray="1 4"'),'長文・特殊文字・点線');
  // #39 接続線の色・丸点・太さを実際のSVGで確認。枠色は変更しない。
  const leaders=svg=>[...svg.matchAll(/<polyline class="note-leader"[^>]*>/g)].map(m=>m[0]);
  const actual=leaders(edit.svg);
  assert(actual.length===edit.noteIds.length&&actual.every(tag=>tag.includes('stroke-width="2"')&&tag.includes('stroke-dasharray="1 4"')&&tag.includes('stroke-linecap="round"')),'#39 接続線のみ2pxの丸点');
  const luminance=hex=>hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((v,x,i)=>v+x*[.2126,.7152,.0722][i],0);
  assert(Object.values(NOTE_COLORS).every(c=>actual.some(t=>t.includes('stroke="'+c.leader+'"'))&&c.stroke!==c.leader&&['#FFFFFF','#F7F7F7'].every(bg=>(luminance(bg)+.05)/(luminance(c.leader)+.05)>=4.5)),'#39 3色の接続線と背景のコントラスト4.5以上・枠色とは別');
  assert(!leaders(buildSvg('export').svg).length,'#39 出力オフで接続線なし');
  assert(edit.notePositions[b.id].y>=edit.notePositions[a.id].y+edit.notePositions[a.id].height,'同じ対象の複数付箋は重ならない');
  assert(edit.notePositions[a.id].y+edit.notePositions[a.id].height<=edit.H,'長文は描画範囲内');
  assert(buildSvg('export').svg===baseline.svg,'出力既定オフ：余白・点線・凡例を含め従来と同一');
  assert(JSON.stringify(transitionRows())===csv&&JSON.stringify(runChecks())===checks&&JSON.stringify([...changedDepts()])===changed,'CSV・チェック・変更判定への影響なし');
  state.meta.settings.includeNotes=true;commit();
  const output=buildSvg('export');
  assert(leaders(output.svg).length===output.noteIds.length&&JSON.stringify(leaders(output.svg))===JSON.stringify(leaders(buildSvg('preview').svg)),'#39 プレビューと出力の点線共通');
  assert(output.W>baseline.W&&output.svg.includes('付箋（メモ）')&&!output.svg.includes('data-kind='),'出力オン・純粋SVG');
  for(const level of [2,3,4]){
    state.meta.settings.alignLevel=level;
    const p=buildSvg('export');
    assert(p.notePositions[a.id].targetY===p.anchors.task.detail_store.y,'行揃え追従 '+level);
  }
  const detail=buildIndex().get('detail_store');
  detail.node.text='変更した詳細';moveIn(detail.list,detail.node,1);
  let p=buildSvg('export');assert(p.notePositions[a.id].targetY===p.anchors.task.detail_store.y,'名称変更・並べ替え追従');
  state.meta.settings.visibleLayers[5]=false;p=buildSvg('export');
  assert(!p.noteIds.includes(a.id)&&!p.notePositions[a.id]&&state.notes.find(n=>n.id===a.id).targetId==='detail_store','#95 非表示対象の付箋は隠し、保存対象は維持');
  state.meta.settings.hidden=['dept_a'];assert(!buildSvg('export').noteIds.includes(a.id),'部を選択して非表示');
  state.meta.settings.hidden=[];state.meta.settings.visibleLayers[5]=true;
  const keep=addNote('task_keep');state.meta.settings.omitUnchangedTasks=true;
  assert(!buildSvg('export').noteIds.includes(keep.id),'変更なし業務の省略');
  state.meta.settings.omitUnchangedTasks=false;state.meta.settings.collapseUnchanged=true;
  assert(!buildSvg('export').noteIds.includes(keep.id),'折りたたみ');
  state.meta.settings.collapseUnchanged=false;state.meta.settings.onlyChanged=true;
  assert(!buildSvg('export').noteIds.includes(keep.id),'変更部のみ');
  state.meta.settings.onlyChanged=false;commit();
  const snapshot=JSON.stringify(state);
  const normalized=reloadFixture(JSON.parse(snapshot));
  assert(normalized.schemaVersion===state.schemaVersion&&normalized.meta.settings.includeNotes&&JSON.stringify(normalized.notes)===JSON.stringify(state.notes),'JSON往復');
  const bad=JSON.parse(snapshot);bad.notes.push({id:a.id,targetId:'detail_store',text:7,color:'invalid'},{id:'missing',targetId:'missing',text:'x',color:'blue'});
  let rejected=false;try{reloadFixture(bad);}catch(e){rejected=true;}
  assert(rejected&&JSON.stringify(state)===snapshot,'不正な付箋を含むJSONを拒否');
  updateNote(a.id,{text:'編集',color:'blue'});undo();assert(state.notes.find(n=>n.id===a.id).color==='pink','編集Undo');redo();assert(state.notes.find(n=>n.id===a.id).text==='編集','編集Redo');
  deleteNote(a.id);assert(!state.notes.some(n=>n.id===a.id),'付箋削除');undo();assert(state.notes.some(n=>n.id===a.id),'付箋削除Undo');
  removeTasks(['detail_store']);commit();assert(!state.notes.some(n=>n.targetId==='detail_store'),'詳細削除連動');undo();assert(state.notes.some(n=>n.targetId==='detail_store'),'対象と付箋Undo');
  removeTasks(['task_doc']);commit();assert(!state.notes.some(n=>n.targetId==='detail_store'||n.targetId==='task_doc'),'親業務削除連動');undo();
  const d=buildIndex().get('dept_a');deleteNode(d);assert(!state.notes.some(n=>!buildIndex().has(n.targetId))&&!state.notes.some(n=>n.targetId==='detail_store'),'部と配下の削除連動');undo();
  setState(reloadFixture(fixture));const c=addNote('detail_store'),rev=[...buildIndex().values()].find(x=>x.side==='revised'&&x.kind==='detail');
  const rn=addNote(rev.node.id);copyToRevised();
  assert(state.notes.length===1&&state.notes[0].id===c.id&&!state.notes.some(n=>n.id===rn.id),'改正後の置換・複製しない');undo();assert(state.notes.some(n=>n.id===rn.id),'置換Undo');
  state=schema7PlanDelete(state,state.current.map(n=>n.id)).next;commit();assert(state.notes.every(n=>buildIndex().has(n.targetId))&&!state.notes.some(n=>n.id===c.id),'取り込み置換相当の孤立除去');
  setState(reloadFixture(fixture));const n=addNote('detail_store');updateNote(n.id,{text:'印刷確認',color:'pink'});state.meta.settings.includeNotes=true;
  for(const paper of ['A4','A3'])for(const level of [2,3,4]){
    state.meta.settings.printPaper=paper;state.meta.settings.alignLevel=level;
    const pages=makePrintPages();
    assert(pages&&pages.filter(p=>p.noteIds.includes(n.id)).length===1&&pages.every(p=>p.contentH+24<=p.H&&!p.svg.includes('data-kind=')),'印刷 '+paper+' '+level);
  }
  state.meta.settings.includeNotes=false;assert(makePrintPages().every(p=>!p.noteIds.length&&!p.svg.includes('付箋（メモ）')),'印刷オフ');

  // 実際の課・係・複数選択・移管後のコピー削除を通す。
  for(const level of [3,4]){
    setState(reloadFixture(fixture));const x=buildIndex().get('detail_store'),org=x.path.find(n=>n.layer===level);
    addNote(x.node.id);addNote(org.id);deleteNode(buildIndex().get(org.id));
    assert(!state.notes.length,'課・係と配下の削除 '+level);undo();assert(state.notes.length===2,'課・係削除Undo '+level);
  }
  setState(reloadFixture(fixture));addNote('detail_store');addNote('task_doc');bulkDelete(['detail_store','task_doc']);
  assert(!state.notes.length&&!buildIndex().has('task_doc'),'複数選択削除');undo();assert(state.notes.length===2,'複数選択削除Undo');
  {
    const d=defaultState(),c=mkNode(2,'架空A部'),s=mkNode(3,'架空課'),tm=mkNode(4,'元係');
    const k=mkTask('架空業務');k.details=[mkDetail('詳細')];tm.children=[k];s.children=[tm];c.children=[s];d.current=[c];
    setState(d);copyToRevised();const cp=state.revised[0].children[0].children[0].children[0];
    const dst=mkNode(4,'先係','new');state.revised[0].children[0].children.push(dst);commit();
    const from=addNote(k.details[0].id),old=addNote(cp.details[0].id),oldParent=addNote(cp.id);
    performLink({type:'detail',id:k.details[0].id},'team',dst.id);
    assert(state.notes.length===2&&state.notes.some(n=>n.id===from.id)&&state.notes.some(n=>n.id===oldParent.id)&&!state.notes.some(n=>n.id===old.id)&&buildIndex().get(dst.id).node.children[0].details.length===1,'移管後は明示整理した詳細の付箋のみ削除し、付箋付きの親は保持');
    undo();assert(state.notes.some(n=>n.id===old.id)&&state.notes.some(n=>n.id===oldParent.id),'移管Undoでコピーと付箋を復元');
  }
  // DOMの入力値のみ模擬し、runImport() の左右の置き換えを通す。
  for(const side of ['current','revised']){
    setState(reloadFixture(fixture));const old=addNote(state[side][0].id),other=addNote(state[side==='current'?'revised':'current'][0].id);
    const orig=document.querySelector;
    document.querySelector=q=>q==='#impText'?{value:'L1,L2,L3,L4,L5,L6,状態\n,架空部,架空課,架空係,新規業務,,'}:q==='input[name=impSide]:checked'?{value:side}:q==='input[name=impMode]:checked'?{value:'replace'}:orig(q);
    runImport();document.querySelector=orig;
    assert(state.notes.length===1&&state.notes[0].id===other.id,'テキスト置き換え '+side);undo();assert(state.notes.some(n=>n.id===old.id),'取り込みUndo '+side);
  }
  setState(reloadFixture(fixture));const m=addNote('detail_store');undo();assert(!state.notes.length,'付箋追加Undo');redo();assert(state.notes[0].id===m.id,'付箋追加Redo');
  state.meta.settings.includeNotes=true;commit();undo();assert(!state.meta.settings.includeNotes,'出力設定Undo');redo();assert(state.meta.settings.includeNotes,'出力設定Redo');
  state.meta.settings.showLegend=false;assert(!buildSvg('export').svg.includes('付箋（メモ）'),'凡例オフ');
  state.meta.settings.showLegend=true;
  const before=buildSvg('export');assert(before.noteIds.includes(m.id),'付箋の表示');
  state.meta.settings.hidden=['dept_a'];assert(buildSvg('export').noteIds.length===0&&!buildSvg('export').svg.includes('付箋（メモ）'),'表示中の付箋が0件なら凡例なし');

  setState(reloadFixture(JSON.parse(stickyFixture)));
  state.meta.settings.includeNotes=true;
  for(const paper of ['A4','A3'])for(const level of [2,3,4])for(const show of [true,false]){
    state.meta.settings.printPaper=paper;state.meta.settings.alignLevel=level;state.meta.settings.visibleLayers[5]=show;
    const full=buildSvg('export',{print:true}),pages=makePrintPages();
    assert(pages&&pages.every(p=>p.W===full.W&&p.contentH+24<=p.H),'付箋サンプル印刷 '+paper+' '+level+' '+show);
    assert(pages.every(p=>leaders(p.svg).length===p.noteIds.length&&leaders(p.svg).every(t=>t.includes('stroke-width="2"')&&t.includes('stroke-dasharray="1 4"'))),'#39 印刷の接続線 '+paper+' '+level+' '+show);
    const ids=pages.flatMap(p=>p.noteIds);
    assert(ids.length===full.noteIds.length&&new Set(ids).size===ids.length&&full.noteIds.every(id=>ids.includes(id)),'付箋サンプル各対象を一度だけ印刷 '+paper+' '+level+' '+show);
  }

  // PR #27 レビュー回帰：同じ帯・列・色の複数付箋で共有区間を作らない。
  const routeFixture=defaultState(),dep=mkNode(2,'架空部'),sec=mkNode(3,'架空課'),team=mkNode(4,'架空係');
  team.children=Array.from({length:8},(_,i)=>mkTask(i===0?'受付':i===1?'発送':'業務'+i));
  sec.children=[team];dep.children=[sec];routeFixture.current=[dep];
  setState(routeFixture);copyToRevised();
  const leftTasks=state.current[0].children[0].children[0].children,rightTasks=state.revised[0].children[0].children[0].children;
  const leftNotes=leftTasks.map(k=>addNote(k.id)),rightNotes=rightTasks.slice(0,3).map(k=>addNote(k.id));
  const duplicate=addNote(leftTasks[0].id),orgNote=addNote(dep.id);
  state.meta.settings.includeNotes=true;commit();
  // すべての線分について、共線で正の長さの重複がないことを検査（点での交差は許容）。
  const overlaps=(p,q)=>{
    const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    for(let i=1;i<p.length;i++)for(let j=1;j<q.length;j++){
      const a=p[i-1],b=p[i],c=q[j-1],d=q[j];
      if(Math.abs(cross(a,b,c))>1e-7||Math.abs(cross(a,b,d))>1e-7)continue;
      const k=Math.abs(b[0]-a[0])>=Math.abs(b[1]-a[1])?0:1;
      if(Math.min(Math.max(a[k],b[k]),Math.max(c[k],d[k]))-Math.max(Math.min(a[k],b[k]),Math.min(c[k],d[k]))>1e-7)return true;
    }
    return false;
  };
  const checkRoutes=(p,ids,label)=>{
    const notes=ids.map(id=>p.notePositions[id]).filter(Boolean);
    assert(notes.length===ids.length,label+' 全付箋');
    assert(notes.every(n=>n.route[0][0]===n.targetX&&n.route[0][1]===n.targetY&&n.route.at(-1)[1]>=n.y&&n.route.at(-1)[1]<=n.y+n.height),label+' 対象・付箋端点');
    assert(notes.every((n,i)=>notes.slice(i+1).every(m=>!overlaps(n.route,m.route))),label+' 点線の共有区間なし');
    assert(notes.every(n=>p.bandBounds.some(b=>n.route[2][1]>=b.top+4&&n.route[2][1]<=b.bodyTop-12)),label+' 帯上部の専用レーン');
  };
  const leftIds=[...leftNotes.map(n=>n.id),duplicate.id,orgNote.id],rightIds=rightNotes.map(n=>n.id);
  for(const level of [2,3,4]){
    state.meta.settings.alignLevel=level;
    const p=buildSvg('edit');
    checkRoutes(p,leftIds,'左 編集 '+level);checkRoutes(p,rightIds,'右 編集 '+level);
    assert(p.noteWidths.current[3]>=8*9+8,'密集時は列間を確保 '+level);
    assert(p.anchors.task[leftTasks[0].id].y===p.anchors.task[rightTasks[0].id].y,'接続余白追加後も左右同じ行 '+level);
  }
  // 印刷でも一定幅・レーン確保と出力オフ時の余白なしを確認。
  for(const paper of ['A4','A3']){
    state.meta.settings.printPaper=paper;
    const full=buildSvg('export',{print:true}),pages=makePrintPages();
    assert(pages&&pages.every(p=>p.W===full.W&&p.contentH+24<=p.H),'密集付箋印刷の共通幅 '+paper);
    const pp=pages.find(p=>p.noteIds.includes(leftIds[0]));
    checkRoutes(pp,leftIds,'左 印刷 '+paper);checkRoutes(pp,rightIds,'右 印刷 '+paper);
    assert(!pp.svg.includes('data-kind='),'印刷に編集属性なし '+paper);
  }
  state.meta.settings.includeNotes=false;const off=buildSvg('export');const saved=state.notes;state.notes=[];
  assert(buildSvg('export').svg===off.svg,'経路用余白も出力オフでは消える');state.notes=saved;
  // プレビュー中の一覧から実際の編集用SVGを選択してスクロールする。
  {
    const originalQuery=document.querySelector,origDiagram=renderDiagram,origPanel=renderPanel,origToolbar=renderToolbar;
    let selectedId=null,scrolled=0;
    renderDiagram=()=>{lastNoteIds=buildSvg(ui.mode==='edit'?'edit':'export').noteIds;};
    renderPanel=()=>{};renderToolbar=()=>{};
    document.querySelector=q=>{
      if(q.startsWith('#diagram [data-id=')){
        selectedId=q;return {scrollIntoView(){scrolled++;}};
      }
      return originalQuery(q);
    };
    state.meta.settings.hidden=[];state.meta.settings.onlyChanged=false;state.meta.settings.collapseUnchanged=true;
    for(const include of [true,false]){
      state.meta.settings.includeNotes=include;setMode('preview');togglePanel();
      assert(ui.mode==='preview'&&ui.previewNotesOpen,'プレビューで付箋一覧を開く '+include);
      // 省略していない付箋に移動する場合は無関係な設定を変更しない。
      state.meta.settings.collapseUnchanged=false;renderDiagram();
      revealNote(leftIds[0]);
      assert(ui.mode==='edit'&&!ui.previewNotesOpen&&ui.selected.id===leftIds[0]&&ui.panelOpen,'一覧から編集モードへ戻る '+include);
      assert(selectedId.includes(leftIds[0])&&scrolled>0,'編集用SVGの該当付箋へスクロール '+include);
      assert(state.meta.settings.includeNotes===include,'出力設定を変えない '+include);
    }
    state.meta.settings.hidden=[dep.id];setMode('preview');togglePanel();const prevScroll=scrolled;revealNote(leftIds[0]);
    assert(!state.meta.settings.hidden.includes(dep.id)&&lastNoteIds.includes(leftIds[0])&&scrolled===prevScroll+1,'非表示の付箋でも表示を戻して移動');
    document.querySelector=originalQuery;renderDiagram=origDiagram;renderPanel=origPanel;renderToolbar=origToolbar;
  }
  return report;
`;

function execute(html,city,currentCsv,revisedCsv,fixture,stickyFixture){
  const stub={addEventListener(){},querySelector(){return stub;},querySelectorAll(){return [];},classList:{add(){},remove(){},toggle(){},contains(){return false;}},style:{},dataset:{},setAttribute(){},append(){},focus(){},select(){},getContext(){return {font:'',measureText(t){const fs=Number(this.font.match(/[\d.]+(?=px)/)?.[0]||12.5);return {width:[...String(t)].reduce((w,c)=>w+fs*(c.charCodeAt(0)>255?1:0.6),0)};}};}};
  const doc={querySelector(){return stub;},querySelectorAll(){return [];},createElement(){return stub;},createTextNode(){return stub;},addEventListener(){},body:stub};
  const storage={getItem(){return null;},setItem(){},removeItem(){}};
  const script=html.split('<script>')[1].split('</script>')[0];
  new Function(script); // HTML中の全JavaScriptの構文検査
  const code=script.split('/* ---------- 起動 ---------- */')[0]+'\nfunction reloadFixture(value){return parseSavedJson(JSON.stringify(value));}\n';
  const run=new Function('document','location','localStorage','window','confirm','city','currentCsv','revisedCsv','fixture','stickyFixture','CSS',code+testSource);
  return run(doc,{pathname:'/test'},storage,{addEventListener(){}},()=>true,city,currentCsv,revisedCsv,fixture,stickyFixture,{escape:s=>String(s)});
}
// CSPと外部依存に関する静的確認（実際のオフライン動作確認とは別）。
const app=read('org-transition-maker.html');
if(!app.includes("connect-src 'none'")||!app.includes("default-src 'none'")||/<script[^>]+src\s*=|<link[^>]+rel=[\"']stylesheet/i.test(app)||/\b(?:fetch|XMLHttpRequest)\s*\(/.test(app))throw Error('CSPまたは外部依存');
const results=execute(read('org-transition-maker.html'),read('samples/sample-city-reorg.json'),read('samples/sample-city-current.csv'),read('samples/sample-city-revised.csv'),JSON.parse(read('samples/sample-task-details.json')),read('samples/sample-sticky-notes.json'));
for(const result of results)console.log('OK '+result);
console.log(results.length+'項目成功');
