// #22 重点関数テスト（Node.js標準機能のみ。DOMと文字幅を模擬し、実ブラウザの代わりにはならない）
const fs=require('node:fs');
const path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const testSource=String.raw`
renderDiagram=()=>{};renderToolbar=()=>{};renderPanel=()=>{};toast=()=>{};
  requestChoice=(spec,done)=>done(confirm(spec.title+'\n'+spec.summary)?spec.choices[0].id:spec.safe);
const report=[],assert=(cond,msg)=>{if(!cond)throw Error(msg);report.push(msg);};
function schema7FoundationScenarios(){
  const report=[],assert=(ok,msg)=>{if(!ok)throw Error(msg);report.push(msg);};
  let counter=0;const random={getRandomValues(b){b.fill(0);b[0]=++counter;return b;}};
  const used=new Set(),s=schema7Blank(used,random);
  const org=(layer,name,children=[])=>({id:schema7NewId(used,random),layer,name,status:'normal',prevName:'',note:'',children});
  const detail={id:schema7NewId(used,random),layer:6,text:'受付',status:'normal'};
  const task={id:schema7NewId(used,random),layer:5,text:'文書',status:'normal',details:[detail]};
  const direct={id:schema7NewId(used,random),layer:5,text:'直轄',status:'normal',details:[]};
  const team=org(4,'係',[task]),section=org(3,'課',[team,direct]),dept=org(2,'部',[section]);
  const empty=org(3,'空課'),bureau=org(1,'局',[dept,empty]);
  const target=org(3,'新課');target.originId=section.id;
  const rt={id:schema7NewId(used,random),layer:5,text:'文書',status:'normal',details:[],originId:task.id};target.children.push(rt);
  s.current=[bureau];s.revised=[target];
  const link=(relation,fromId,toId)=>({id:schema7NewId(used,random),relation,fromId,toId,color:''});
  s.links=[link('individual',detail.id,rt.id),link('coverage',team.id,rt.id),link('organization',empty.id,target.id)];
  s.notes=[{id:schema7NewId(used,random),targetId:empty.id,text:'組織メモ',color:'yellow'}];
  const before=JSON.stringify(s),I=schema7Validate(s);
  assert(JSON.stringify(s)===before,'#94-A 検証・索引は正本を変更しない');
  assert(I.get(direct.id).parentId===section.id&&I.get(detail.id).parentId===task.id&&I.get(empty.id).layer===3,'#94-A 直轄・詳細・空組織の索引');
  assert(I.get(team.id).list===section.children&&I.get(team.id).position===0&&I.get(direct.id).position===1,'#94-A 格納位置と所属を導出');
  assert(schema7PathFields(I.get(empty.id)).join('|')==='局||空課|||','#94-A 任意省略の6レイヤー経路');
  assert(schema7Scope(I.get(detail.id))===dept&&schema7Scope(I.get(empty.id))===bureau,'#94-A L2優先・最上位の代替');
  assert(schema7ScopeLabels(I).outer==='組織間移管','#94-A L2省略時の名称');
  assert(schema7ScopeLabels(schema7Index({...s,current:[dept],revised:[]})).inner==='部内異動','#94-A L2ありの名称');
  assert(JSON.stringify(schema7Parse('\uFEFF'+before))===before,'#94-A schema7往復・BOM・ID保持');
  const identity=schema7ContentIdentity(s,'current');
  const renamed=JSON.parse(before);renamed.current[0].name='別名';
  assert(schema7ContentIdentity(renamed,'current')!==identity,'#94-A 内容変更の照合');
  const reordered=JSON.parse(before);reordered.current[0]=Object.fromEntries(Object.entries(reordered.current[0]).reverse());
  assert(schema7ContentIdentity(reordered,'current')===identity,'#94-A 内容同一・プロパティ順の差を無視');
  for(const mutate of [
    v=>v.schemaVersion=6,v=>delete v.schemaVersion,v=>v.schemaVersion=8,
    v=>v.current[0].children[0].layer=1,v=>v.current[0].children[0].layer=6,
    v=>v.current[0].children.push({id:'bad',layer:6,text:'bad',status:'normal'}),
    v=>v.current[0].id=v.revised[0].id,v=>v.diagramId=v.current[0].id,
    v=>v.current[0].skip=true,v=>v.current[0].legacySkip=true,v=>v.current[0].tasks=[],
    v=>v.current[0].name={},v=>v.current[0].children=null,
    v=>v.revised[0].originId='missing',v=>v.revised[0].originId=task.id,
    v=>v.current[0].status='abolished',v=>v.revised[0].children[0].status='new',
    v=>v.current[0].originId=v.revised[0].id,
    v=>v.links[0].toId='missing',v=>v.links[0].toId=detail.id,
    v=>v.links[0].relation='organization',v=>v.links[0].fromType='detail',
    v=>v.links.push({...v.links[0],id:'another-link'}),
    v=>v.links[0].color='url(x)',v=>v.notes[0].targetId='missing',
    v=>v.notes[0].id=v.links[0].id,v=>v.meta.settings.visibleLayers=[true],
    v=>v.meta.settings.hidden=['missing'],v=>v.meta.settings.diagramWidths=[112,130,130,236],
    v=>v.current[0].name='x'.repeat(16385)
  ]){
    const invalid=JSON.parse(before);mutate(invalid);let rejected=false;
    try{schema7Parse(JSON.stringify(invalid));}catch(e){rejected=true;}
    assert(rejected,'#94-A 不正形式・階層・参照・設定の拒否');
  }
  assert(JSON.stringify(s)===before,'#94-A 拒否後も元データを保持');
  const keys=schema7StorageKeys('/test'),values=new Map([['otm:autosave:/test','0'],['otm:v1:/test','old']]);
  const storage={getItem:k=>values.get(k)??null};
  assert(keys.data!=='otm:v1:/test'&&!schema7AutosavePreference(storage,'/test'),'#94-A 保存キー分離・旧OFF尊重');
  values.set(keys.autosave,'1');
  assert(schema7AutosavePreference(storage,'/test')&&values.get('otm:v1:/test')==='old'&&values.get('otm:autosave:/test')==='0','#94-A 新設定を優先・旧領域不変');
  return report;
}
report.push(...schema7FoundationScenarios());
function schema7EditScenarios(){
  const report=[],assert=(ok,msg)=>{if(!ok)throw Error(msg);report.push(msg);};
  let counter=0;const random={getRandomValues(b){b.fill(0);b[0]=++counter;return b;}};
  const used=new Set(),s=schema7Blank(used,random),node=(layer,name,status)=>schema7Node(layer,name,used,status,random);
  const root=node(1,'局'),dept=node(2,'部'),empty=node(4,'空係'),direct=node(5,'直轄業務'),detail=node(6,'通常'),abolishedDetail=node(6,'廃止','abolished');
  const finished=node(5,'全部廃止'),finishedDetail=node(6,'廃止','abolished'),abolishedOrg=node(3,'廃止課','abolished');
  direct.details=[detail,abolishedDetail];finished.details=[finishedDetail];dept.children=[empty,direct,finished,abolishedOrg];root.children=[dept];s.current=[root];
  const revised=node(2,'部');revised.originId=dept.id;
  const copiedTask=node(5,'直轄業務');copiedTask.originId=direct.id;revised.children=[copiedTask];s.revised=[revised];
  s.links=[{id:schema7NewId(used,random),fromId:direct.id,toId:copiedTask.id,relation:'individual',color:''}];
  const note={id:schema7NewId(used,random),targetId:empty.id,text:'空組織メモ',color:'yellow'};
  const revisedNote={id:schema7NewId(used,random),targetId:copiedTask.id,text:'改正後',color:'blue'};s.notes=[note,revisedNote];
  s.meta.settings.hidden=[empty.id,revised.id];
  const original=JSON.stringify(s),index=schema7Validate(s),link=s.links[0];
  assert(schema7LinkScope(link,index)==='inner','#94-A 対応IDによる部内判定');
  const renamed=JSON.parse(original);delete renamed.revised[0].originId;
  assert(schema7LinkScope(link,schema7Validate(renamed))==='outer','#94-A 同名だけの部内誤判定を防止');
  const meaning=schema7LinkMeaning({fromId:empty.id,toId:revised.id,relation:'organization'},index);
  assert(meaning.organizationOnly&&!meaning.coversWork&&!meaning.individual,'#94-A 組織リンクは業務包括と区別');
  const copy=schema7PlanCopy(s,random),ci=schema7Validate(copy);
  assert(JSON.stringify(s)===original&&JSON.stringify(copy.current)===JSON.stringify(s.current),'#94-A コピー計画は現行と原本を変更しない');
  const targets=[...ci.values()].filter(e=>e.side==='revised').map(e=>e.node);
  assert(targets.some(n=>n.originId===empty.id&&!n.children.length)&&targets.some(n=>n.originId===detail.id),'#94-A 空組織・直轄詳細をコピー');
  assert(!targets.some(n=>[finished.id,abolishedOrg.id,abolishedDetail.id,finishedDetail.id].includes(n.originId)),'#94-A 廃止指定・全詳細廃止の業務をコピーしない');
  assert(targets.every(n=>!index.has(n.id))&&copy.diagramId===s.diagramId,'#94-A コピーID再発行と図ID維持');
  assert(!copy.links.length&&copy.notes.length===1&&copy.notes[0].id===note.id&&copy.meta.settings.hidden.join()===empty.id,'#94-A 置換で改正後リンク・付箋・表示参照を整理');
  const plan=schema7PlanDelete(s,[dept.id,direct.id]);
  assert(JSON.stringify(s)===original,'#94-A 削除計画は原本を変更しない');
  assert(plan.next.current[0].children.length===0&&plan.removedIds.includes(detail.id)&&plan.removedIds.includes(empty.id),'#94-A 重複選択でも子孫をまとめて削除');
  assert(plan.removedLinks.includes(link.id)&&plan.removedNotes.includes(note.id)&&plan.clearedOrigins.includes(revised.id)&&plan.clearedOrigins.includes(copiedTask.id),'#94-A 組織・業務コピー元とリンク・付箋を整理');
  assert(plan.next.notes.length===1&&plan.next.notes[0].id===revisedNote.id&&plan.next.meta.settings.hidden.join()===revised.id,'#94-A 無関係な付箋・設定を保持');
  const auto=node(5,'自動生成親'),child=node(6,'詳細');auto.autoDetailParent=true;auto.details=[child];s.revised[0].children.push(auto);
  assert(schema7PlanDelete(s,[child.id]).removedIds.includes(auto.id),'#94-A 空の自動生成親を除去');
  s.notes.push({id:schema7NewId(used,random),targetId:auto.id,text:'独自メモ',color:'blue'});
  assert(!schema7PlanDelete(s,[child.id]).removedIds.includes(auto.id),'#94-A 付箋付き自動生成親を保持');
  let rejected=false;try{schema7PlanDelete(s,['missing']);}catch(e){rejected=true;}
  assert(rejected,'#94-A 存在しない削除対象を拒否');
  return report;
}
report.push(...schema7EditScenarios());
function schema7ImportScenarios(){
  const report=[],assert=(ok,msg)=>{if(!ok)throw Error(msg);report.push(msg);};
  let counter=0;const random={getRandomValues(b){b.fill(0);b[0]=++counter;return b;}};
  const s=schema7Blank(new Set(),random),header='L1,L2,L3,L4,L5,L6,状態';
  const csv=[header,'局,部,課,係,業務,詳細,通常','局,部,課,,直轄,,','局,,空課,,,,','別局,,,,,,' ,'局,部,課,係,廃止業務,,廃止','局,部,課,係,業務,別詳細,新設'].join('\n');
  const parsed=schema7ParseImport(csv),plan=schema7PlanImport(parsed,'current','replace',s,random),I=schema7Validate(plan.next);
  assert(!parsed.error&&!parsed.warns.length&&parsed.rows.length===6&&plan.count===3,'#94-A 固定7列・4階層・直轄・空組織の取り込み');
  assert([...I.values()].some(e=>e.node.name==='空課'&&e.parent.layer===1&&!e.node.children.length),'#94-A 空組織と中間省略を実在の親子で保持');
  assert([...I.values()].some(e=>e.node.text==='直轄'&&e.parent.layer===3),'#94-A 直轄業務の親が課');
  assert([...I.values()].some(e=>e.node.text==='別詳細'&&e.node.status==='new'&&e.parent.status==='normal'),'#94-A 状態は最下位要素だけに適用');
  assert(!s.current.length&&!s.revised.length,'#94-A 取り込み計画は元の図を変更しない');
  const tsv=schema7ParseImport('\uFEFF'+header.replace(/,/g,'\t')+'\n\t部\t\t\t"業務,名"\t\t通常');
  assert(!tsv.error&&tsv.rows[0].fields[4]==='業務,名','#94-A TSV・BOM・引用符');
  for(const text of ['部,課,係,業務,状態\n部,課,係,業務,','部,課,係,業務,詳細,状態','局,部,課,係,業務,詳細,通常'])assert(!!schema7ParseImport(text).error,'#94-A 旧形式・見出しなしを拒否');
  const bad=schema7ParseImport([header,'局,部,課,係,業務,詳細,通常','局,部,課,係,業務,詳細,廃止',',,,,業務,,','局,,,,,詳細,','局,,,,,,通常,余分','局,,,,"閉じ忘れ,,','局,,,,,,不明','局,部,課,係,別業務,,'].join('\n'));
  assert(bad.error&&bad.warns.length===6&&!bad.rows.length&&bad.warns[0].includes('3行目と2行目')&&bad.warns[0].includes('業務 / 詳細'),'#94-A 状態矛盾・前行補完禁止・列数・引用符・親欠落');
  const before=JSON.stringify(plan.next);
  for(const mode of ['append','replace']){
    let rejected=false;
    try{schema7PlanImport(bad,'current',mode,plan.next,random);}catch(e){rejected=true;}
    assert(rejected&&JSON.stringify(plan.next)===before,'#94-A 状態矛盾で取り込み全体を中止');
  }
  const added=schema7PlanImport(schema7ParseImport(header+'\n局,部,課,,追加,,'),'current','append',plan.next,random);
  assert(added.next.current[0].id===plan.next.current[0].id&&added.count===1,'#94-A 追加取り込みで既存組織ID維持');
  const left=schema7PlanImport(schema7ParseImport([header,',A部,同名課,,同名業務,,',',B部,同名課,,同名業務,,',',B部,別課,,一意業務,,'].join('\n')),'current','replace',s,random).next;
  const right=schema7PlanImport(schema7ParseImport([header,',B部,同名課,,同名業務,,',',A部,同名課,,同名業務,,',',A部,別課,,一意業務,,'].join('\n')),'revised','replace',left,random);
  assert(right.cont===2&&right.moved===1,'#94-A 所属経路による同名対応と一意な移管');
  const RI=schema7Validate(right.next);
  for(const e of RI.values())if(e.side==='revised'&&e.node.text==='同名業務')assert(schema7Scope(RI.get(e.node.originId)).name===schema7Scope(e).name,'#94-A 同名業務の誤対応防止');
  const ambiguous=schema7PlanImport(schema7ParseImport(header+'\n,C部,同名課,,同名業務,,'),'revised','replace',left,random);
  assert(ambiguous.orgPending.length===1&&ambiguous.rowPending.length===1&&!ambiguous.next.links.length,'#94-A 曖昧な候補を自動確定しない');
  assert(schema7Validate(right.next).size>0,'#94-A 取り込み後の参照検証');
  const used=schema7UsedIds(right.next),unrelated=schema7Node(2,'独自の既存組織',used,'normal',random);
  const custom=schema7Node(5,'独自編集の業務',used,'normal',random);unrelated.children=[custom];right.next.revised.push(unrelated);
  const appended=schema7PlanImport(schema7ParseImport(header+'\n,A部,同名課,,追加,,'),'revised','append',right.next,random);
  assert(JSON.stringify(appended.next.revised.find(n=>n.id===unrelated.id))===JSON.stringify(unrelated),'#94-A 改正後へのCSV追加で入力外の既存状態・対応を保持');
  const replacement=schema7PlanImport(schema7ParseImport(header+'\n新局,,,,新業務,,'),'current','replace',right.next,random);
  assert(!replacement.next.links.length&&[...schema7Validate(replacement.next).values()].every(e=>e.side!=='revised'||!e.node.originId),'#94-A 現行置換時の旧参照を整理');
  return report;
}
report.push(...schema7ImportScenarios());
function schema7SummaryScenarios(){
  const report=[],assert=(ok,msg)=>{if(!ok)throw Error(msg);report.push(msg);};
  let counter=0;const random={getRandomValues(b){b.fill(0);b[0]=++counter;return b;}};
  const used=new Set(),s=schema7Blank(used,random),node=(layer,name,status)=>schema7Node(layer,name,used,status,random);
  const a=node(2,'A部'),b=node(2,'B部'),c=node(2,'A部'),d=node(2,'B部');c.originId=a.id;d.originId=b.id;
  const x=node(3,'課'),y=node(3,'課'),z=node(3,'別課');y.originId=x.id;
  a.children=[x];c.children=[y];d.children=[z];s.current=[a,b];s.revised=[c,d];
  const stay=node(5,'継続'),move=node(5,'移管'),old=node(5,'廃止','abolished'),unmoved=node(5,'未配置'),orgOnly=node(5,'組織リンクでは未配置');
  const rStay=node(5,'継続'),rMove=node(5,'移管'),rNew=node(5,'新設','new'),unknown=node(5,'出所不明');
  rStay.originId=stay.id;rMove.originId=move.id;
  x.children=[stay,move,old,unmoved];y.children=[rStay,rNew];z.children=[rMove,unknown];
  const empty=node(4,'係'),rEmpty=node(4,'係');b.children=[empty];empty.children=[orgOnly];y.children.push(rEmpty);
  const link=(relation,from,to)=>({id:schema7NewId(used,random),relation,fromId:from.id,toId:to.id,color:''});
  s.links=[link('individual',move,rMove),link('organization',empty,rEmpty)];
  const snap=JSON.stringify(s),analysis=schema7Analyze(s),rows=schema7SummaryRows(s,analysis),counts=schema7SummaryCounts(analysis);
  assert(JSON.stringify(s)===snap,'#94-A 集計・チェック・CSVは正本を変更しない');
  assert(analysis.leaks.includes(unmoved.id)&&analysis.leaks.includes(orgOnly.id)&&analysis.orphans.includes(unknown.id),'#94-A 組織リンクのみでは業務の移管済みとしない');
  assert(counts['継続']===1&&counts['他部移管']===1&&counts['廃止']===1&&counts['新設']===1,'#94-A コピー元があっても所属変更を移管として判定・端点組重複なし');
  assert(rows.every(row=>row.length===14)&&rows[0][6]==='区分'&&rows[0][13]==='備考','#94-A 遷移サマリー14列');
  assert(rows.some(row=>row[4]==='移管'&&row[11]==='移管'&&row[6]==='他部移管'),'#94-A サマリーに実際の移管元・移管先');
  assert(schema7SummaryRows(s,analysis,b.id).every((row,i)=>i===0||row[1]==='B部'||row[8]==='B部'),'#94-A 部別サマリーはL2を基準');
  const bureauA=node(1,'旧局'),bureauB=node(1,'新局');bureauA.children=[a];bureauB.children=[c];
  s.current=[bureauA,b];s.revised=[bureauB,d];
  const reparented=schema7Analyze(s);
  assert(reparented.rows.some(r=>r.toId===rStay.id&&r.kind==='継続')&&reparented.rows.some(r=>r.toId===rMove.id&&r.kind==='他部移管'),'#94-A 部の所属変更と業務の所属変更を区別');
  const oldParent=node(5,'文書'),newParent=node(5,'文書受付事務'),detail=node(6,'受付'),rDetail=node(6,'受付'),unrelated=node(6,'別詳細'),rUnrelated=node(6,'不明詳細');
  newParent.originId=oldParent.id;
  oldParent.details=[detail,unrelated];newParent.details=[rDetail,rUnrelated];x.children.push(oldParent);y.children.push(newParent);
  s.links.push(link('coverage',x,y));const coverage=schema7Analyze(s);
  assert(!coverage.leaks.includes(detail.id)&&!coverage.orphans.includes(rDetail.id),'#94-A 包括リンクで一意な詳細の対応を確認');
  assert(coverage.leaks.includes(unrelated.id)&&coverage.orphans.includes(rUnrelated.id),'#94-A 包括リンクだけで曖昧な詳細を対応済みにしない');
  s.links.push(link('individual',detail,rUnrelated));
  const split=schema7Analyze(s);
  assert(split.rows.some(r=>r.fromId===detail.id&&r.toId===rUnrelated.id)&&!split.rows.some(r=>r.fromId===detail.id&&r.toId===rDetail.id),'#94-A 改名済み親の詳細でも明示移管先を名称推測で上書きしない');
  const root=node(1,'局');s.current.push(root);
  assert(schema7Analyze(s).labels.outer==='組織間移管','#94-A L2省略経路のある図で区分名を切替');
  s.meta.headers=['','部','部','係','業務','詳細'];
  assert(new Set(schema7SummaryRows(s)[0]).size===14,'#94-A 見出しの空名・重複を出力上だけ区別');
  return report;
}
report.push(...schema7SummaryScenarios());
function schema7LayoutScenarios(quality7){
  const report=[],assert=(ok,msg)=>{if(!ok)throw Error(msg);report.push(msg);};
  const s=schema7Parse(quality7),I=schema7Index(s),before=JSON.stringify(s);
  const cols=schema7LayoutColumns(s,I);
  assert(cols.layers.join() ==='1,2,3,4,5'&&cols.columnByLayer.get(5)===cols.columnByLayer.get(6),'#94-A 両側共通の列と詳細の業務欄');
  const only={...s,current:[s.current[0].children[1]],revised:[]};
  const reduced=schema7LayoutColumns(only);
  assert(reduced.layers.join()==='3,5'&&reduced.columnByLayer.get(3)===0,'#94-A 存在しない組織レイヤーの列を詰める');
  for(const level of [1,2,3,4]){
    const p=schema7LayoutUnits(s,level,I);
    assert([...I.keys()].every(id=>p.byNode.has(id)),'#94-A 全実在要素が描画単位または祖先に含まれる');
    assert([...I.values()].filter(e=>e.layer>=5).every(e=>p.owner.has(e.node.id)&&p.byNode.get(e.node.id).length===1),'#94-A 業務・詳細は重複配置しない');
  }
  const p=schema7LayoutUnits(s,4,I),u=p.owner.get('c_direct'),empty=p.owner.get('c_empty');
  assert(u.directOnly&&u.n.id==='c_section'&&u.parents.at(-1).id==='c_section'&&u.nodes.map(n=>n.id).join()==='c_direct','#94-A 上位直轄業務を実在親の独立描画単位にする');
  assert(!empty.directOnly&&empty.nodes[0].id==='c_empty'&&!empty.nodes[0].children.length,'#94-A 空組織も実在する描画単位');
  assert(p.owner.get('c_system').scopeIds.join()==='c_bureau','#94-A L2省略経路の範囲は最上位実在組織');
  const edges=schema7StructureEdges(I);
  assert(edges.some(e=>e.fromId==='c_bureau'&&e.toId==='c_independent'&&e.toKind==='organization')&&edges.some(e=>e.fromId==='c_section'&&e.toId==='c_section'&&e.toKind==='work'),'#94-A 中間層を経由しない構造線と直轄業務欄');
  assert(edges.every(e=>I.has(e.fromId)&&I.has(e.toId))&&JSON.stringify(s)===before,'#94-A 描画投影は架空のID・保存変更を生まない');
  return report;
}
report.push(...schema7LayoutScenarios(quality7));
{
  setState(schema7Parse(quality7));
  const I=buildIndex(),original=JSON.stringify(state),rows=JSON.stringify(transitionRows()),checks=JSON.stringify(runChecks());
  const data=()=>JSON.stringify([state.current,state.revised,state.links,state.notes]);
  const before=data(),mask=state.meta.settings.visibleLayers;
  for(const layer of [1,2,3,4,5,6]){
    mask[layer-1]=false;
    const view=buildSvg('export');
    assert(!/NaN|Infinity|undefined/.test(view.svg),'#95 描画座標 L'+layer);
    assert([...I.values()].filter(e=>e.layer===layer||(layer===5&&e.layer===6)).every(e=>!view.anchors.org[e.node.id]&&!view.anchors.task[e.node.id]),'#95 非表示端点 L'+layer);
    assert(data()===before&&JSON.stringify(transitionRows())===rows&&JSON.stringify(runChecks())===checks,'#95 実データ・CSV・品質不変 L'+layer);
    mask[layer-1]=true;
  }
  mask.splice(0,6,false,false,false,false,true,true);
  const work=buildSvg('export');
  assert(schema7LayoutColumns(state,I).layers.join()==='5'&&Object.keys(work.anchors.org).length===0&&!!work.anchors.task.c_direct,'#95 業務のみ');
  assert(schema7NextLayerMask(mask,5,false)===null,'#95 全非表示を拒否');
  mask.splice(0,6,true,false,false,false,false,true);
  const report95={unprojectable:[]},groups=displayLinks(I,undefined,()=>true,e=>schema7LayerEnabled(mask,e.layer),report95);
  assert(groups.every(g=>I.get(g.fromId).layer===1&&I.get(g.toId).layer===1&&g.members.every(id=>state.links.some(l=>l.id===id))),'#95 実在祖先と元リンクID');
  assert(groups.reduce((n,g)=>n+g.members.length,0)+report95.unprojectable.length===state.links.length,'#95 投影不能含む本数保存');
  assert(data()===before&&schema7Parse(JSON.stringify(state)).meta.settings.visibleLayers[5]===true,'#95 L5非表示でもL6設定保存');
  setState(schema7Parse(original));
}
{
  // #95: 同じ投影端点に異なる意味・色が集まり、下位の実在組織も表示される図。
  const s=defaultState(),c=mkNode(1,'架空現行局'),r=mkNode(1,'架空改正後局'),a=mkNode(2,'隠す部'),b=mkNode(2,'隠す部');
  const t=mkNode(4,'表示する係'),u=mkNode(4,'表示する係'),p=mkTask('業務A'),q=mkTask('業務B'),v=mkTask('業務C'),w=mkTask('業務D');
  a.children=[p,q,t];b.children=[v,w,u];c.children=[a];r.children=[b];s.current=[c];s.revised=[r];
  const link=(relation,fromId,toId,color)=>({id:newObjectId(),relation,fromId,toId,color});
  s.links=[link('organization',a.id,b.id,''),link('coverage',a.id,b.id,''),link('individual',p.id,v.id,'#123456'),link('individual',q.id,w.id,'#123456')];
  s.meta.settings.visibleLayers=[true,false,false,true,false,true];s.meta.settings.alignLevel=1;
  setState(s);
  const index=buildIndex(),data=JSON.stringify([state.current,state.revised,state.links,state.notes]),groups=displayLinks(index);
  assert(groups.length===3&&groups.every(g=>g.fromId===c.id&&g.toId===r.id)&&groups.some(g=>g.relation==='individual'&&g.members.length===2),'#95 同一投影端点でも意味別・元リンク本数を維持');
  for(const style of ['curve','elbow','straight']){
    state.meta.settings.arrowStyle=style;const view=buildSvg('edit');
    const hits=[...view.svg.matchAll(/<path class="linkhit" d="([^"]+)"[^>]*>/g)].map(m=>m[1]);
    assert(hits.length===3&&new Set(hits).size===3&&view.projectionPadding.some(n=>n>0)&&!view.legendUsed.has('split')&&!view.legendUsed.has('merge'),'#95 投影経路分離・上位端点迂回・偽の分割統合なし '+style);
    assert(view.projectionLabels.length===3&&view.projectionLabels.every(p=>p.w>0&&p.h>0),'#95 集約ラベル保持 '+style);
    for(const [i,a] of view.projectionLabels.entries())for(const b of view.projectionLabels.slice(i+1))assert(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,'#95 ラベル同士の重複なし '+style);
    assert(view.svg.includes('組織自体 1本')&&view.svg.includes('業務包括 1本')&&view.svg.includes('個別集約 2本')&&!/NaN|Infinity|undefined/.test(view.svg),'#95 投影区分・元本数・有限座標 '+style);
    assert(JSON.stringify([state.current,state.revised,state.links,state.notes])===data,'#95 投影迂回による保存データ変更なし '+style);
  }
  // 同じIDの組織箱と業務箱は別の端点。上位組織の再掲で同頁に両端があれば参照不要。
  const pages=new Map([[printAnchorKey('organization',a.id),[1]],[printAnchorKey('team',a.id),[2]],[printAnchorKey('organization',b.id),[3]],[printAnchorKey('team',b.id),[4]]]);
  const links=[{...s.links[0],fromKind:'organization',toKind:'organization',number:1},{...s.links[1],fromKind:'team',toKind:'team',number:2}];
  const refs=printReferences(pages,links);
  assert(refs.size===4&&refs.get(printAnchorKey('organization',a.id)).ownPage===1&&refs.get(printAnchorKey('team',a.id)).ownPage===2,'#95 同一IDの組織と業務箱の跨ページ参照を分離');
  pages.set(printAnchorKey('organization',a.id),[1,3]);
  assert(printReferences(pages,links).size===2,'#95 祖先再掲で同一ページに両端があれば偽の参照を出さない');
}

{
  // 異なる詳細が親業務を共有するだけで、元リンクに分割・統合はない。
  const s=defaultState(),c=mkNode(4,'現行係'),r=mkNode(4,'改正後係');
  const p=mkTask('現行共通親'),q=mkTask('現行別親'),v=mkTask('改正後共通親'),w=mkTask('改正後別親');
  p.details=[mkDetail('A'),mkDetail('B')];q.details=[mkDetail('C')];v.details=[mkDetail('D'),mkDetail('E')];w.details=[mkDetail('F')];
  c.children=[p,q];r.children=[v,w];s.current=[c];s.revised=[r];
  const link=(fromId,toId)=>({id:newObjectId(),relation:'individual',fromId,toId,color:''});
  s.links=[link(p.details[0].id,v.details[0].id),link(p.details[1].id,w.details[0].id),link(q.details[0].id,v.details[1].id)];
  s.meta.settings.visibleLayers[5]=false;setState(s);
  for(const style of ['curve','elbow','straight']){
    state.meta.settings.arrowStyle=style;const view=buildSvg('export');
    assert(!view.legendUsed.has('split')&&!view.legendUsed.has('merge'),'#95 詳細の共通親だけでは分割統合と表示しない '+style);
  }
}

{
  // #95 独立監査 P2-01：実在しない局の非表示で真の分割・統合を失わない。
  const s=defaultState(),c=mkNode(4,'現行係'),r=mkNode(4,'改正後係');
  const task=(name,details)=>{const t=mkTask(name);t.details=details.map(v=>mkDetail(v));return t;};
  const a=task('分割元',['A']),b=task('統合元1',['B']),d=task('統合元2',['D']);
  const x=task('分割先1',['X']),y=task('分割先2',['Y']),z=task('統合先',['Z']);
  c.children=[a,b,d];r.children=[x,y,z];s.current=[c];s.revised=[r];
  const link=(f,t)=>({id:newObjectId(),relation:'individual',fromId:f.id,toId:t.id,color:''});
  s.links=[link(a.details[0],x.details[0]),link(a.details[0],y.details[0]),link(b.details[0],z.details[0]),link(d.details[0],z.details[0])];
  setState(s);const saved=JSON.stringify([state.current,state.revised,state.links,state.notes]);
  for(const style of ['curve','elbow','straight']){
    state.meta.settings.arrowStyle=style;
    for(const mask of [[true,true,true,true,true,true],[true,true,true,true,true,false],[false,true,true,true,true,false]]){
      state.meta.settings.visibleLayers=mask;const view=buildSvg('export');
      assert(view.legendUsed.has('split')&&view.legendUsed.has('merge')&&!/NaN|Infinity|undefined/.test(view.svg),'#95 真の分割統合を維持 '+style+' '+mask.join());
    }
    state.meta.settings.visibleLayers=[false,false,false,true,false,true];
    const view=buildSvg('export');
    assert(view.projectionLabels.some(p=>p.label.includes('分割')&&p.label.includes('統合')&&p.label.includes('4本')),'#95 同じ投影端点でも真の分割統合を文字で明示 '+style);
    assert(JSON.stringify([state.current,state.revised,state.links,state.notes])===saved,'#95 真の関係の表示は正本を変更しない '+style);
  }
}
{
  // #95 P2-03：実端点が表示されたままの組織自体リンクにも、迂回で失う分割統合を補足する。
  const s=defaultState(),org=name=>mkNode(4,name);
  const a=org('分割元'),b=org('統合元1'),c=org('統合元2'),d=org('単独元'),cw=org('現行業務あり');
  const x=org('分割先1'),y=org('分割先2'),z=org('統合先'),w=org('単独先'),rw=org('改正後業務あり');
  cw.children=[mkTask('通常業務')];rw.children=[cloneTask(cw.children[0],true)];rw.originId=cw.id;
  s.current=[a,b,c,d,cw];s.revised=[x,y,z,w,rw];
  const link=(f,t,color='')=>({id:newObjectId(),relation:'organization',fromId:f.id,toId:t.id,color});
  s.links=[link(a,x,'#123456'),link(a,y,'#654321'),link(b,z),link(c,z),link(d,w)];
  schema7Validate(s);setState(s);
  const data=()=>JSON.stringify([state.current,state.revised,state.links,state.notes,transitionRows(),runChecks()]);
  const before=data(),splitIds=s.links.slice(0,2).map(l=>l.id),mergeIds=s.links.slice(2,4).map(l=>l.id),singleId=s.links[4].id;
  for(const style of ['curve','elbow','straight']){
    state.meta.settings.arrowStyle=style;
    state.meta.settings.visibleLayers=[true,true,true,true,true,true];
    const full=buildSvg('export');
    assert(full.legendUsed.has('split')&&full.legendUsed.has('merge'),'#95 P2-03 全表示の組織分割統合 '+style);
    for(const mask of [[false,true,true,true,true,true],[false,true,true,true,true,false]]){
      state.meta.settings.visibleLayers=mask;
      const groups=displayLinks(buildIndex()),view=buildSvg('export'),labels=new Map(view.projectionLabels.map(p=>[p.id,p.label]));
      assert(groups.length===5&&groups.every(g=>!g.projected&&g.members.length===1)&&view.projectionPadding.some(n=>n>0),'#95 P2-03 非投影の実端点と迂回 '+style);
      assert(splitIds.every(id=>labels.get(id)==='組織自体 1本（分割）')&&mergeIds.every(id=>labels.get(id)==='組織自体 1本（統合）'),'#95 P2-03 迂回で失う組織分割統合の補足 '+style);
      assert(!labels.has(singleId)&&!view.legendUsed.has('split')&&!view.legendUsed.has('merge')&&!/NaN|Infinity|undefined/.test(view.svg),'#95 P2-03 単独リンクに偽の関係を付けない '+style);
      assert(data()===before,'#95 P2-03 保存・CSV・品質不変 '+style);
    }
  }
}
{
  // #95 独立監査 P2-02：投影集約の両端の印刷参照に元リンク本数・種類を保持。
  const s=defaultState(),c=mkNode(2,'現行部'),r=mkNode(2,'改正後部'),cs=mkNode(3,'現行課'),rs=mkNode(3,'改正後課');
  r.originId=c.id;rs.originId=cs.id;c.children=[cs];r.children=[rs];s.current=[c];s.revised=[r];
  const source=mkTask('共通移管');source.details=[mkDetail('元1'),mkDetail('元2')];
  for(let i=0;i<8;i++){
    const a=mkNode(4,'係'+i),b=mkNode(4,'係'+i);b.originId=a.id;cs.children.push(a);rs.children.push(b);
    for(let j=0;j<9;j++){const k=mkTask('定例'+i+'-'+j);a.children.push(k);b.children.push(cloneTask(k,true));}
    if(i===0)a.children.push(source);
    const t=mkTask('移管先'+i);t.details=[mkDetail('先1'),mkDetail('先2')];b.children.push(t);
    for(let j=0;j<2;j++)s.links.push({id:newObjectId(),relation:'individual',fromId:source.details[j].id,toId:t.details[j].id,color:''});
  }
  s.meta.settings.alignLevel=4;s.meta.settings.arrowStyle='elbow';s.meta.settings.visibleLayers[5]=false;setState(s);
  for(const paper of ['A4','A3']){
    state.meta.settings.printPaper=paper;const before=JSON.stringify(state),pages=makePrintPages(),links=displayLinks(buildIndex());
    assert(pages&&pages.length>1,'#95 集約参照の複数頁印刷 '+paper);
    const pageOf=id=>pages.findIndex(p=>p.anchors.task[id]);
    const cross=links.filter(l=>pageOf(l.fromId)!==pageOf(l.toId));
    assert(cross.length>0&&links.every(l=>l.members.length===2),'#95 ページをまたぐ集約を実際に作る '+paper);
    for(const p of pages){
      const expected=cross.filter(l=>[pageOf(l.fromId),pageOf(l.toId)].includes(pages.indexOf(p)));
      const refs=[...p.svg.matchAll(/<g class="print-reference(?: print-reference-detail)?">.*?<\/g>/g)].map(m=>m[0]);
      for(const l of expected)assert(refs.some(v=>v.includes('#'+l.number+'</text>')),'#95 集約参照番号の両端 '+paper+' #'+l.number);
      assert(refs.filter(v=>v.includes('個別集約 2本')).length===expected.length,'#95 集約参照の種類・本数の両端 '+paper);
      assert(!/NaN|Infinity|undefined/.test(p.svg),'#95 集約参照の有限座標 '+paper);
    }
    assert(JSON.stringify(state)===before,'#95 印刷時に正本を変更しない '+paper);
  }
}
{
  const q=schema7Parse(quality7),before=JSON.stringify(q),analysis=schema7Analyze(q),counts=schema7SummaryCounts(analysis);
  assert(!analysis.leaks.length&&!analysis.orphans.length,'#94-A 品質確認用JSON：業務・詳細の漏れ・出所不明なし');
  assert(counts['継続']===4&&counts['組織間移管']===1&&counts['新設']===1&&counts['廃止']===1,'#94-A 品質確認用JSON：分類と重複なし');
  const summary=schema7SummaryRows(q,analysis),orgCounts=schema7SummaryCounts(analysis,null,'organization');
  assert(summary.length===9&&summary.every(row=>row.length===14)&&orgCounts['継続']===1&&
    analysis.rows.some(r=>r.unit==='organization'&&r.fromId==='c_empty'&&r.toId==='r_empty'&&r.kind==='継続'),'#94-A/B 品質確認用JSON：実端点と組織・業務を区別した14列サマリー');
  assert(JSON.stringify(q)===before&&schema7Parse(JSON.stringify(q)).diagramId===q.diagramId,'#94-A 品質確認用JSON：非破壊・保存往復');
}
{
  const d=defaultState(),c=mkNode(1,'旧局'),r=mkNode(1,'新局');
  const dept=mkNode(2,'部'),copy=mkNode(2,'部'),a=mkNode(3,'空の課A'),b=mkNode(3,'空の課B');
  const x=mkNode(3,'空の課X'),y=mkNode(4,'空の係Y'),leak=mkNode(4,'未対応の係'),orphan=mkNode(3,'未対応の課');
  const abolished=mkNode(3,'業務が全廃止の課'),dead=mkTask('全廃止の業務','abolished');abolished.children=[dead];
  const old=mkNode(4,'廃止祖先の空の係'),closed=mkNode(3,'廃止課','abolished');closed.children=[old];
  const newborn=mkNode(4,'新設係','new'),l1=mkNode(1,'空の現行局'),r1=mkNode(1,'空の改正後局');
  const work=mkTask('直轄業務'),rWork=cloneTask(work,true);copy.originId=dept.id;x.originId=a.id;
  dept.children=[a,b,leak,abolished,closed,work];copy.children=[x,y,orphan,newborn,rWork];
  c.children=[dept];r.children=[copy];d.current=[c,l1];d.revised=[r,r1];
  assert(addTransition(d,a.id,x.id,'organization')&&addTransition(d,a.id,y.id,'organization')&&
    addTransition(d,b.id,y.id,'organization')&&addTransition(d,l1.id,r1.id,'organization'),
    '#94-B 空のL1と階層をまたぐ組織対応、分割統合を作成');
  assert(!addTransition(d,a.id,x.id,'organization')&&!addTransition(d,a.id,newborn.id,'organization')&&
    !addTransition(d,abolished.id,orphan.id,'organization')&&!addTransition(d,old.id,y.id,'organization')&&
    !addTransition(d,c.id,r.id,'organization'),'#94-B 重複、新設先、全業務廃止、廃止祖先、非末端を拒否');
  const first=schema7Analyze(d),org=first.rows.filter(row=>row.unit==='organization');
  assert(first.leaks.join()===leak.id&&first.orphans.join()===orphan.id&&
    org.filter(row=>row.fromId===a.id&&row.toId===x.id).length===1&&
    org.some(row=>row.fromId===a.id&&row.toId===y.id&&row.kind==='統合'&&row.note==='分割')&&
    org.some(row=>row.fromId===old.id&&row.kind==='廃止')&&!org.some(row=>row.fromId===abolished.id),
    '#94-B 空組織の品質、端点重複排除、分割と統合の同時成立、廃止祖先');
  assert(org.some(row=>row.fromId===dept.id&&row.toId===copy.id&&row.kind==='組織間移管')&&
    first.rows.some(row=>row.unit==='work'&&row.fromId===work.id&&row.toId===rWork.id&&row.kind==='継続')&&
    schema7SummaryCounts(first,null,'organization')['統合']===2&&
    schema7SummaryRows(d,first,dept.id).every((row,i)=>!i||row.length===14&&(row[1]==='部'||row[8]==='部')),
    '#94-B 部自体の所属局変更と直轄業務の継続、組織集計と部別14列CSVを照合');
  const added=mkTask('後から登録した業務'),rAdded=mkTask('後から登録した業務');a.children=[added];x.children=[rAdded];
  const second=schema7Analyze(d),saved=schema7Parse(JSON.stringify(d));
  assert(second.leaks.includes(added.id)&&second.orphans.includes(rAdded.id)&&saved.links.length===4&&
    !rowLinkIndex(d,second.index).raw.length&&second.rows.some(row=>row.fromId===a.id&&row.toId===x.id&&row.unit==='organization'),
    '#94-B 業務追加後も組織対応を維持し、業務の警告を隠さない');
  d.links=[d.links[0]];assert(addTransition(d,a.id,x.id,'coverage'),'#94-B 同一実端点に業務包括を追加');
  setState(d);state.meta.settings.arrowStyle='elbow';
  const svg=buildSvg('export');
  assert(svg.legendUsed.has('organization-inner')&&svg.legendUsed.has('team-inner')&&
    !svg.legendUsed.has('split')&&!svg.legendUsed.has('merge'),'#94-B 組織対応と業務包括を別の矢印と凡例で表示');
}
const clean=()=>{const c=runChecks(),I=buildIndex();return ![...c.leaks,...c.orphans].some(id=>isRow(I.get(id)));};
// #97 外部入力の境界。正式形式の往復と保存モデルを変更しないCSV処理。
{
  const formal=reloadFixture(JSON.parse(city)),raw=JSON.stringify(formal);
  assert(JSON.stringify(parseSavedJson(raw))===raw,'#97 正式形式のJSON往復');
  assert(csvCell('通常,業務')==='"通常,業務"'&&csvCell('=文字')==='"\'=文字"'&&csvCell('  ＋文字')==='"\'  ＋文字"','#97 CSVセルの安全化');
  const broken=JSON.parse(raw);broken.current[0].children=null;
  let rejected=false;try{parseSavedJson(JSON.stringify(broken));}catch(e){rejected=true;}
  assert(rejected,'#97 JSON構造異常を拒否');
  for(const mutate of [
    s=>{s.revised[0].id=s.current[0].id;},
    s=>{s.links[0].toId='missing_test_id';},
    s=>{s.links[0].toId=s.links[0].fromId;},
    s=>{s.current[0].name={};},
    s=>{s.schemaVersion=SCHEMA_VERSION+1;}
  ]){
    const s=JSON.parse(raw);mutate(s);let rejected=false;try{parseSavedJson(JSON.stringify(s));}catch(e){rejected=true;}
    assert(rejected,'#97 不正な識別子・参照・型・形式を拒否');
  }
  const rows=Array.from({length:1500},(_,i)=>',架空部'+Math.floor(i/150)+',課'+Math.floor(i/30)+',係'+Math.floor(i/10)+',業務'+i+',,').join('\n');
  const large=parseImport('L1,L2,L3,L4,L5,L6,状態\n'+rows),largePlan=importPlan(large,'current','replace',defaultState());
  assert(large.rows.length===1500&&largePlan.count===1500&&parseSavedJson(JSON.stringify(largePlan.next)).current.length===10,'#97 1500業務の正常入力を欠落なく往復');
  assert(splitLine('架空部,課,係,"業務,名",,')[3]==='業務,名'&&splitLine('架空部,課,係,"業務"余分,,')===null,'#97 引用符と区切りの検証');
  assert(parseImport('L1,L2,L3,L4,L5,L6,状態\n,架空部,課,係,業務,,不明').warns.length===1,'#97 CSV状態の異常を警告');
  assert(!!parseImport(' '.repeat(INPUT_LIMITS.csvChars+1)).error,'#97 CSV容量上限');
}
setState(reloadFixture(JSON.parse(city)));
assert(clean(),'既存都市サンプル：漏れ・出所不明0');
assert(transitionRows().every(r=>r.length===14),'既存サンプルCSVの全行14列');
for(const level of [2,3,4])for(const paper of ['A4','A3']){
  state.meta.settings.alignLevel=level;state.meta.settings.printPaper=paper;
  const p=makePrintPages();assert(p&&p.length>0,'既存サンプル印刷 '+level+' '+paper);
}
const currentImport=importPlan(parseImport(currentCsv),'current','replace',defaultState());
assert(currentImport.count===73,'固定7列CSVの現行73業務');
const revisedImport=importPlan(parseImport(revisedCsv),'revised','replace',currentImport.next);
setState(revisedImport.next);assert(revisedImport.cont>0&&revisedImport.moved>0,'固定7列CSVで継続と移管の自動対応');
setState(reloadFixture(fixture));
assert(clean(),'詳細サンプル：漏れ・出所不明0');
const I=buildIndex();
assert(I.get('detail_store').kind==='detail'&&I.get('detail_store').parentTask.id==='task_doc','詳細索引と親ID');
const details=buildSvg('export');
assert(details.anchors.task.detail_store&&details.anchors.task.detail_rstore&&!details.svg.includes('data-kind='),'詳細端点・出力SVGに編集UIなし');
assert(details.svg.includes('stroke-dasharray="6 4"'),'他部移管の破線');
assert(!partialTaskIds(I).has('task_data')&&partialTaskIds(I).has('task_doc')&&partialTaskIds(I).has('task_rbdoc'),'全詳細移管と一部移管の区別');
assert(displayLinks(I).length===8,'詳細表示時は8本');
state.meta.settings.visibleLayers[5]=false;
const hidden=buildSvg('export');
assert(!hidden.anchors.task.detail_store&&hidden.anchors.task.task_doc&&hidden.H<details.H&&hidden.svg.includes('一部'),'詳細非表示：親への矢印・一部・帯高さ');
assert(displayLinks(I).length===5,'集約で8本から5本、分岐を維持');
assert(state.links.length===8,'表示変更は保存リンクを変更しない');
const rows=transitionRows();
assert(rows.every(r=>r.length===14)&&rows[0][5]==='現行_詳細'&&rows[0][12]==='改正後_詳細','CSV詳細列');
assert(rows.filter(r=>r[12]==='台帳・目録').length===2,'CSV統合は移行元ごとの行');
assert(rows.filter(r=>r[5]==='連絡').length===2,'CSV分割は移行先ごとの行');
assert(rows.some(r=>r[5]==='旧帳票'&&r[6]==='廃止')&&rows.some(r=>r[12]==='電子署名'&&r[6]==='新設'),'CSV詳細の廃止・新設');
assert(rows.some(r=>r[4]==='照会対応'&&!r[5]&&r[6]==='継続'),'詳細なし業務の継続');
const loaded=reloadFixture(JSON.parse(JSON.stringify(state)));
assert(loaded.schemaVersion===7&&!loaded.meta.settings.visibleLayers[5]&&loaded.links.length===8,'JSON詳細・リンク・設定を復元');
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
for(const show of [true,false])for(const level of [2,3,4])for(const paper of ['A4','A3']){
  state.meta.settings.visibleLayers[5]=show;state.meta.settings.alignLevel=level;state.meta.settings.printPaper=paper;
  const p=makePrintPages();assert(p&&p.every(v=>!v.svg.includes('data-kind=')),'詳細サンプル印刷 '+show+' '+level+' '+paper);
}
const make=()=>{const d=defaultState(),add=(side,dep,sec,team)=>{let a=d[side].find(x=>x.name===dep);if(!a){a=mkNode(2,dep);d[side].push(a);}let b=a.children.find(x=>x.name===sec);if(!b){b=mkNode(3,sec);a.children.push(b);}const t=mkNode(4,team);b.children.push(t);const I=buildIndex(d);for(const [id,originId] of schema7ResolveOrganizations(I).pairs)I.get(id).node.originId=originId;return t;};return {d,add};};
const {d,add}=make();
const c=add('current','A部','資料課','管理係'),a=add('revised','A部','資料課','管理係'),b=add('revised','B部','移管課','新係');
const parent=mkTask('文書管理');parent.details=[mkDetail('受付'),mkDetail('保存'),mkDetail('送付'),mkDetail('旧帳票','abolished')];c.children.push(parent);
const copied=cloneTask(parent,true);a.children.push(copied);
const plain=mkTask('照会');c.children.push(plain);a.children.push(cloneTask(plain,true));
setState(d);
assert(clean(),'詳細の複製・廃止除外');
assert(rangeIds(parent.details[0].id,parent.details[2].id).length===3,'詳細のShift範囲選択');
selectTask(parent.details[0].id,{ctrl:false,shift:false});selectTask(parent.details[1].id,{ctrl:true,shift:false});
assert(ui.multi.length===2,'詳細のCtrl複数選択');
performLink({type:'detail',id:parent.details[1].id},'team',b.id);
assert(state.links.length===1&&state.links[0].relation==='individual'&&buildIndex().get(state.links[0].toId).layer===6,'詳細の移管操作');
assert(buildIndex().get(copied.id).node.details.length===2&&buildIndex().get(b.id).node.children[0].details.length===1&&clean(),'移動した詳細のコピーだけ削除');
performLink({type:'detail',id:parent.details[2].id},'team',b.id);
assert(buildIndex().get(b.id).node.children.length===1&&buildIndex().get(b.id).node.children[0].details.length===2&&clean(),'同一の親業務へ追加移管');
const movedId=parent.details[1].id,linkId=state.links[0].id;
removeLink(linkId);assert(runChecks().leaks.includes(movedId)&&runChecks().orphans.length===1,'詳細リンク解除で漏れ・出所不明');
undo();assert(clean(),'リンク解除Undo');redo();assert(runChecks().leaks.includes(movedId),'リンク解除Redo');undo();
const cx=buildIndex().get(parent.details[0].id);
moveIn(cx.list,cx.node,1);assert(buildIndex().get(cx.parentTask.id).node.details[1].id===cx.node.id,'詳細並べ替え');
undo();assert(buildIndex().get(cx.parentTask.id).node.details[0].id===cx.node.id,'並べ替えUndo');
const par=buildIndex().get(parent.id);ctxForTask(par).find(v=>v&&v.label==='詳細を追加').fn();
assert(buildIndex().get(parent.id).node.details.length===5,'右クリック相当の詳細追加');
undo();assert(buildIndex().get(parent.id).node.details.length===4,'詳細追加Undo');
const to=buildIndex().get(state.links[0].toId);bulkStatus([to.node.id],'new');
assert(!state.links.some(l=>l.toId===to.node.id)&&runChecks().leaks.includes(movedId),'詳細の新設変更で既存対応を解除');
undo();assert(clean(),'状態変更Undo');
const del=buildIndex().get(state.links[0].toId);removeTasks([del.node.id]);commit();
assert(!buildIndex().has(del.node.id)&&runChecks().leaks.includes(movedId),'詳細削除と関連リンク削除');
undo();assert(clean(),'詳細削除Undo');
const act=make(),ct=act.add('current','A部','課','係'),rt=act.add('revised','B部','課','係');
const mp=mkTask('統合前');mp.details=[mkDetail('甲'),mkDetail('乙')];ct.children.push(mp);
const rp=mkTask('統合後');rp.details=[mkDetail('甲乙')];rt.children.push(rp);
setState(act.d);performMulti(mp.details.map(v=>v.id),'detail',rp.details[0].id);
assert(state.links.length===2&&clean(),'詳細複数選択で統合');
const split=mkTask('分割先');split.details=[mkDetail('甲の一部')];buildIndex().get(rt.id).node.children.push(split);commit();
performLink({type:'detail',id:mp.details[0].id},'detail',split.details[0].id);
assert(state.links.filter(l=>l.fromId===mp.details[0].id).length===2&&clean(),'詳細の分割');
const full=make(),ft=full.add('current','A部','課','係'),fr=full.add('revised','B部','課','係');
const fp=mkTask('全部');fp.details=[mkDetail('一'),mkDetail('二')];ft.children.push(fp);
setState(full.d);performLink({type:'task',id:fp.id},'team',fr.id);
assert(buildIndex().get(fr.id).node.children.length===1&&buildIndex().get(fr.id).node.children[0].details.length===2&&state.links.length===2&&clean(),'親を選んで全詳細移管');
performLink({type:'task',id:fp.id},'team',fr.id);
assert(state.links.length===2&&buildIndex().get(fr.id).node.children[0].details.length===2,'全詳細の二重移管を防止');
const teamCase=make(),tc=teamCase.add('current','A部','課','係'),tr=teamCase.add('revised','B部','課','係');
const tp=mkTask('係全体');tp.details=[mkDetail('一'),mkDetail('二')];tc.children.push(tp);
setState(teamCase.d);performLink({type:'team',id:tc.id},'team',tr.id);
assert(clean()&&buildIndex().get(tr.id).node.children[0].details.length===2,'係ごとの移管でも詳細を複製');
const extra=mkDetail('追加詳細');buildIndex().get(tr.id).node.children[0].details.push(extra);commit();
assert(runChecks().orphans.includes(extra.id),'包括移管でも対応のない詳細を検出');
const importHeader='L1,L2,L3,L4,L5,L6,状態\n';
const L=importPlan(parseImport(importHeader+',A部,資料課,管理係,文書管理,受付,\n,A部,資料課,管理係,文書管理,保存,\n,A部,資料課,管理係,文書管理,旧帳票,廃止\n,A部,資料課,管理係,照会対応,,'),'current','replace',defaultState());
const R=importPlan(parseImport(importHeader+',A部,資料課,管理係,文書管理,受付,\n,A部,資料課,管理係,照会対応,,\n,B部,移管課,新係,文書管理,保存,\n,B部,移管課,新係,文書管理,電子署名,新設'),'revised','replace',L.next);
setState(R.next);assert(R.cont===2&&R.moved===1&&clean(),'詳細の自動対応・新設廃止判定');
// PR #26 レビューの回帰テスト
{
  const m=make(),c=m.add('current','A部','課','元係'),a=m.add('revised','A部','課','元係'),b=m.add('revised','B部','課','先係');
  const p=mkTask('文書管理');p.details=[mkDetail('受付')];c.children.push(p);a.children.push(cloneTask(p,true));
  const q=mkTask('文書管理');const fresh=mkDetail('受付','new');q.details=[fresh];b.children.push(q);
  setState(m.d);const before=JSON.stringify(state);performLink({type:'team',id:c.id},'team',b.id);
  assert(JSON.stringify(state)===before&&!undoStack.length,'係移管：同名新設指定の迂回と複製を防止');
}
{
  const m=make(),c=m.add('current','A部','課','元係'),a=m.add('revised','A部','課','元係'),b=m.add('revised','B部','課','先係');
  const p=mkTask('文書管理');p.details=[mkDetail('受付')];c.children.push(p);a.children.push(cloneTask(p,true));
  const q=mkTask('文書管理');q.details=[mkDetail('受付'),mkDetail('受付')];b.children.push(q);
  setState(m.d);const before=JSON.stringify(state);let msg='';const oldToast=toast;toast=s=>msg=s;
  performLink({type:'team',id:c.id},'team',b.id);toast=oldToast;
  assert(JSON.stringify(state)===before&&msg.includes('個別'),'曖昧な係移管：保存データと元のコピーを変更せず中止');
}
{
  const m=make(),c=m.add('current','A部','課','元係'),a=m.add('revised','A部','課','元係'),b=m.add('revised','B部','課','先係'),bc=m.add('current','B部','課','先係');
  const p=mkTask('文書管理');p.details=[mkDetail('受付'),mkDetail('保存')];c.children.push(p);a.children.push(cloneTask(p,true));
  const plain=mkTask('文書管理');bc.children.push(plain);const cp=cloneTask(plain,true);b.children.push(cp);
  const oi=buildIndex(m.d);for(const [id,origin] of schema7ResolveOrganizations(oi).pairs)oi.get(id).node.originId=origin;
  setState(m.d);performLink({type:'detail',id:p.details[0].id},'team',b.id);
  assert(clean()&&buildIndex().get(b.id).node.children.length===2&&!buildIndex().get(cp.id).node.details.length&&buildIndex().get(cp.id).node.originId===plain.id,'同名の単独業務とその継続関係を維持');
  performLink({type:'detail',id:p.details[1].id},'team',b.id);
  assert(clean()&&buildIndex().get(b.id).node.children.length===2&&buildIndex().get(b.id).node.children[1].details.length===2,'詳細用の親を再利用し重複作成しない');
  assert(transitionRows().some(r=>r[4]==='文書管理'&&!r[5]&&r[6]==='継続'),'既存の単独業務のCSV継続行を維持');
}
{
  const m=make(),c=m.add('current','A部','課','元係'),a=m.add('revised','A部','課','元係'),b=m.add('revised','B部','課','先係');
  const p=mkTask('文書管理');p.details=[mkDetail('受付')];c.children.push(p);
  const cp=cloneTask(p,true);cp.details.push(mkDetail('独自詳細','new'));a.children.push(cp);
  const q=mkTask('文書管理');b.children.push(q);
  setState(m.d);const before=JSON.stringify(state);performLink({type:'team',id:c.id},'team',b.id);
  assert(JSON.stringify(state)===before,'係移管：単独業務を暗黙に親へ変えない');
  performLink({type:'detail',id:p.details[0].id},'team',b.id);
  const chk=runChecks();
  assert(!chk.leaks.length&&chk.orphans.length===1&&chk.orphans[0]===q.id&&buildIndex().get(a.id).node.children.length===1&&buildIndex().get(cp.id).node.details.length===1&&buildIndex().get(cp.id).node.details[0].text==='独自詳細','移動元コピーの独自詳細と既存の未対応警告を保持');
}
{
  const parent=',総務部,総務課,総務係,文書管理,,廃止',detail=',総務部,総務課,総務係,文書管理,受付,通常';
  for(const rows of [[parent,detail],[detail,parent]]){
    const plan=importPlan(parseImport(importHeader+rows.join('\n')),'current','replace',defaultState());
    const p=plan.next.current[0].children[0].children[0].children[0];
    assert(p.status==='abolished'&&p.details[0].status==='normal'&&plan.count===1,'CSV状態は行順にかかわらず最下位要素だけに適用');
    setState(plan.next);assert(transitionRows()[1][6]==='廃止','廃止組織の配下の実効状態を分析');
  }
}
{
  setState(reloadFixture(fixture));state.meta.settings.visibleLayers[5]=false;
  for(const style of ['curve','straight']){
    state.meta.settings.arrowStyle=style;
    const built=buildSvg('export'),a=built.anchors.task.task_split,x=a.x+3,y=a.y;
    const trunk=built.svg.match(new RegExp('<path d="M'+x+','+y+' L([0-9.]+),'+y+'" fill="none" stroke="'+COL.gray+'" stroke-width="2"/>'));
    assert(trunk&&built.svg.includes('<circle cx="'+trunk[1]+'" cy="'+y+'" r="3" fill="'+COL.gray+'"/>'),'混在分岐の共通幹と分岐点 '+style);
    const branches=built.svg.match(new RegExp('<path d="M'+trunk[1]+','+y+'[^"]*"[^>]*>','g'))||[];
    assert(branches.some(s=>s.includes('stroke="'+COL.red+'"')&&!s.includes('stroke-dasharray'))&&branches.some(s=>s.includes('stroke="'+COL.blue+'"')&&s.includes('stroke-dasharray="6 4"')),'混在分岐の各枝の色と線種 '+style);
  }
}
const many=make(),source=mkTask('共通移管');source.details=[mkDetail('移管元')];
const targets=[];
for(let n=0;n<8;n++){
  const l=many.add('current','架空部','架空課','係'+n),r=many.add('revised','架空部','架空課','係'+n);
  r.originId=l.id;
  for(let m=0;m<9;m++){const k=mkTask('定例業務'+n+'-'+m);l.children.push(k);r.children.push(cloneTask(k,true));}
  if(n===0)l.children.push(source);
  const k=mkTask('共通移管'+n);k.details=[mkDetail('移管先'+n)];r.children.push(k);targets.push(k.details[0]);
}
many.d.links=targets.map(v=>({id:newObjectId(),relation:'individual',fromId:source.details[0].id,toId:v.id,color:''}));
setState(many.d);
for(const show of [true,false])for(const paper of ['A4','A3']){
  state.meta.settings.visibleLayers[5]=show;state.meta.settings.alignLevel=4;state.meta.settings.printPaper=paper;
  const pages=makePrintPages();
  assert(pages&&pages.length>1,'複数印刷ページ '+show+' '+paper);
  const endpoint=show?source.details[0].id:source.id;
  const sourcePage=pages.findIndex(p=>p.anchors.task[endpoint]);
  const other=pages.findIndex((p,i)=>i!==sourcePage&&p.svg.includes('#'));
  assert(sourcePage>=0&&other>=0&&pages[sourcePage].svg.includes('#'),'詳細跨ページ参照番号の両端 '+show+' '+paper);
  assert(pages.every(p=>p.contentH+24<=p.H),'ページ番号を含めた印刷高さ '+show+' '+paper);
  assert(pages.at(-1).svg.includes('ページをまたぐ移管（同じ番号）')&&
    pages.slice(0,-1).every(p=>!p.svg.includes('diagram-legend')),'跨ページ参照の凡例は最終ページのみ '+show+' '+paper);
  // #35: 参照番号の実SVG文字・矢じりが業務箱の専用行にあり、中央の分岐線に重ならない。
  let refs=0;
  for(const page of pages){
    const bounds=Object.values(page.anchors.box),rows=Object.values(page.anchors.task).filter(a=>a.printRefY!==undefined);
    for(const m of page.svg.matchAll(/<g class="print-reference">([\s\S]*?)<\/g>/g)){
      const text=m[1].match(/<text x="([^"]+)" y="([^"]+)" font-size="([^"]+)"[^>]*text-anchor="([^"]+)"[^>]*>([^<]*)<\/text>/);
      if(!text)throw Error('#35 参照番号なし');
      const [,xs,ys,fs,align,label]=text,x=+xs,y=+ys-Number(fs)*.36,w=textW(label,+fs,false),edge=x+(align==='end'?26:-26);
      const row=rows.find(a=>Math.abs(a.x-edge)<1e-7&&y>=a.printRefY-1&&Math.abs((y-a.printRefY)%PRINT_REF_LINE_H)<1);
      const box=bounds.find(a=>Math.abs(a.edge-edge)<1e-7&&y>=a.top&&y<a.bottom);
      if(!row||!box||align==='end'&&x-w<edge-diagramMetrics(state,true).colW[3]||align==='start'&&x+w>edge+diagramMetrics(state,true).colW[3])throw Error('#35 参照番号が専用行・箱外');
      refs++;
    }
  }
  assert(refs>0,'#35 全参照番号が業務箱内の専用行にある '+show+' '+paper);
  const projected=displayLinks(buildIndex());
  const across=projected.filter(l=>pages.findIndex(p=>p.anchors.task[l.fromId])!==pages.findIndex(p=>p.anchors.task[l.toId]));
  assert(across.length>0&&across.every(l=>{const token='#'+l.number;const a=pages.find(p=>p.anchors.task[l.fromId]),b=pages.find(p=>p.anchors.task[l.toId]);return a?.svg.includes(token)&&b?.svg.includes(token); }),'同じ参照番号で追える '+show+' '+paper);
}
setState(reloadFixture(fixture));
const counts=transitionCounts(), csvRows=transitionRows().slice(1);
assert(Object.entries(counts).every(([k,v])=>v===csvRows.filter(r=>r[6]===k).length)&&counts['統合']===2,'変更件数とCSVの統合・詳細行が一致');
for(const style of ['curve','elbow','straight']){
  state.meta.settings.arrowStyle=style;
  const p=buildSvg('export');assert(p.legendUsed.has('inner')&&p.legendUsed.has('outer')&&p.legendUsed.has('merge')&&p.legendUsed.has('split'),'動的凡例 '+style);
}
state.meta.settings.showCounts=false;assert(!reloadFixture(JSON.parse(JSON.stringify(state))).meta.settings.showCounts,'件数設定の保存');
assert(!buildSvg('export').svg.includes('変更件数（全体'),'件数非表示');

const review=make(),oldTeam=review.add('current','総務部','総務課','総務係'),
  innerTeam=review.add('revised','総務部','総務課','管理係'),
  outerTeam=review.add('revised','市民部','市民課','窓口係');
for(const t of [oldTeam,innerTeam,outerTeam])t.children.push(mkTask('窓口業務'));
review.d.revised[0].originId=review.d.current[0].id;
review.d.links=[innerTeam,outerTeam].map(t=>({id:newObjectId(),relation:'coverage',fromId:oldTeam.id,toId:t.id,color:'#404040'}));
setState(review.d);
for(const style of ['curve','elbow','straight']){
  state.meta.settings.arrowStyle=style;
  const p=buildSvg('export'), box=p.anchors.box[oldTeam.id], rail=box.edge+box.dir*9;
  const parts=[...p.svg.matchAll(/<path d="([^"]+)" fill="none" stroke="#404040" stroke-width="2"([^>]*)\/>/g)]
    .map(m=>({points:[...m[1].matchAll(/(-?[0-9.]+),(-?[0-9.]+)/g)].map(v=>[Number(v[1]),Number(v[2])]),dash:m[2].includes('6 4')}));
  const atSource=parts.filter(p=>p.points.filter(([x])=>x===rail).length===2);
  const solid=atSource.find(p=>!p.dash),dashed=atSource.find(p=>p.dash);
  assert(atSource.length===2&&solid&&dashed&&Math.max(...solid.points.map(([,y])=>y))<Math.min(...dashed.points.map(([,y])=>y)),
    '同色の部内・他部の係移管は括弧の実線と破線を上下に分離 '+style);
  assert(p.legendUsed.has('team-inner')&&p.legendUsed.has('team-outer'),'混在する係移管の凡例 '+style);
}
const mergeCopy=make(),mc=mergeCopy.add('current','総務部','総務課','係'),mr=mergeCopy.add('revised','総務部','総務課','係');
const reception=mkTask('受付'),dispatch=mkTask('発送'),revisedReception=cloneTask(reception,true);
mc.children=[reception,dispatch];mr.children=[revisedReception];
setState(mergeCopy.d);performLink({type:'task',id:dispatch.id},'task',revisedReception.id);
let actual=transitionRows().slice(1);
assert(actual.length===2&&actual.every(r=>r[6]==='統合'&&r[11]==='受付')&&transitionCounts()['統合']===2,
  'コピー済み業務への統合はコピー元も含め2行');
removeLink(state.links[0].id);
assert(transitionCounts()['継続']===1&&transitionCounts()['統合']===0,'明示リンクを外すと通常の継続に戻る');
performLink({type:'task',id:reception.id},'task',revisedReception.id);
actual=transitionRows().slice(1);
assert(actual.length===2&&actual.filter(r=>r[4]==='受付').length===1&&transitionCounts()['部内異動']===1,
  '同じ組のコピー元と個別リンクを1件にまとめる');
performLink({type:'task',id:dispatch.id},'task',revisedReception.id);
actual=transitionRows().slice(1);
assert(actual.length===2&&actual.every(r=>r[6]==='統合')&&transitionCounts()['統合']===2,'同じ対応を含む統合でも移行元は2件');
{
const dual=make(),dc=dual.add('current','総務部','総務課','係'),dr=dual.add('revised','総務部','総務課','係');
const original=mkTask('文書管理');original.details=[mkDetail('受付')];
const copied=cloneTask(original,true);dc.children=[original];dr.children=[copied];
setState(dual.d);
performLink({type:'team',id:dc.id},'team',dr.id);
performLink({type:'detail',id:original.details[0].id},'detail',copied.details[0].id);
actual=transitionRows().slice(1);
assert(actual.length===1&&actual[0][5]==='受付'&&actual[0][12]==='受付'&&actual[0][6]==='部内異動'&&!actual[0][13],
  '詳細のコピー・係移管・個別リンクが同じIDの組なら個別リンク1行');
}



 // #71・#73: 自動生成親の保存・削除、コピーと個別移管の対応をIDで確認。
{
  const m=make(),c=m.add('current','A部','課','元係'),r=m.add('revised','B部','課','先係');
  const p=mkTask('文書管理');p.details=[mkDetail('受付'),mkDetail('保存')];c.children.push(p);
  setState(m.d);performLink({type:'task',id:p.id},'team',r.id);
  const q=buildIndex().get(r.id).node.children[0],first=q.details[0].id,last=q.details[1].id;
  assert(q.autoDetailParent===true&&clean(),'#71 詳細移管専用親を識別');
  removeTasks([first]);commit();assert(buildIndex().has(q.id)&&buildIndex().has(last),'#71 途中削除で親を保持');
  setState(reloadFixture(JSON.parse(JSON.stringify(state))));
  ui.selected={kind:'task',id:q.id};ui.multi=[q.id];ui.anchor=q.id;
  removeTasks([last]);commit();
  assert(!buildIndex().has(q.id)&&!state.links.length&&!ui.selected&&!ui.anchor&&runChecks().leaks.length===2,'#71 最後の詳細・親・リンク・選択を整理');
  undo();assert(buildIndex().has(q.id)&&buildIndex().has(last),'#71 一回のUndoで復元');
  redo();assert(!buildIndex().has(q.id),'#71 一回のRedoで削除');
}
{
  for(const protect of ['manual','note','rename','link']){
    const m=make(),c=m.add('current','A部','課','元係'),r=m.add('revised','B部','課','先係');
    const p=mkTask('文書管理');p.details=[mkDetail('受付')];c.children.push(p);
    const q=mkTask('文書管理');if(protect==='manual'){q.details=[mkDetail('独自詳細')];r.children.push(q);}
    setState(m.d);if(protect!=='manual')performLink({type:'detail',id:p.details[0].id},'team',r.id);
    const dst=buildIndex().get(r.id).node.children[0];
    if(protect==='note')state.notes.push({id:newObjectId(),targetId:dst.id,text:'独自メモ',color:'yellow'});
    if(protect==='rename')dst.text='独立した業務';
    if(protect==='link')state.links.push({id:newObjectId(),relation:'individual',fromId:p.id,toId:dst.id,color:''});
    commit();removeTasks(dst.details.map(v=>v.id));commit();
    assert(buildIndex().has(dst.id)&&(!state.notes.length||state.notes[0].targetId===dst.id),'#71 独立親の保持 '+protect);
  }
}
{
  const m=make(),c=m.add('current','A部','課','元係'),r=m.add('revised','B部','課','先係');
  const p=mkTask('文書管理');p.details=[mkDetail('受付'),mkDetail('保存')];c.children.push(p);
  const q=cloneTask(p,true);r.children.push(q);q.details[0].text='受付（改正後）';
  setState(m.d);
  performLink({type:'detail',id:p.details[0].id},'team',r.id);
  assert(q.details.length===2&&state.links[0].toId===q.details[0].id,'#73 個別移管で名称変更済みコピーを再利用');
  performLink({type:'team',id:c.id},'team',r.id);
  assert(q.details.length===2&&state.links.length===2&&clean(),'#73 係移管でもコピー元IDと個別リンクを再利用');
  const before=JSON.stringify(state);performLink({type:'team',id:c.id},'team',r.id);
  assert(JSON.stringify(state)===before,'#73 再移管で増殖なし');
  const svg=buildSvg('export');assert(q.details.every(v=>svg.anchors.task[v.id]),'#73 保存IDと出力端点が一致');
  assert(transitionRows().slice(1).filter(row=>row[5]).length===2,'#73 CSVで同一詳細対応を重複しない');
  undo();assert(state.links.length===1,'#73 係移管Undo');redo();assert(state.links.length===2&&clean(),'#73 係移管Redo');
}
{
  const m=make(),c=m.add('current','A部','課','元係'),r=m.add('revised','B部','課','先係');
  const p=mkTask('文書管理');p.details=[mkDetail('受付'),mkDetail('保存')];c.children.push(p);
  setState(m.d);performLink({type:'detail',id:p.details[0].id},'team',r.id);
  const q=buildIndex().get(r.id).node.children[0],id=q.details[0].id;q.text='改正後の文書管理';q.details[0].text='改正後の受付';commit();
  performLink({type:'team',id:c.id},'team',r.id);
  assert(buildIndex().get(r.id).node.children.length===1&&buildIndex().get(q.id).node.details.length===2&&buildIndex().get(q.id).node.details[0].id===id&&clean(),'#73 名称変更済み個別移管の親・詳細を再利用');
  assert(transitionRows().slice(1).filter(row=>row[5]).length===2,'#73 名称変更済み個別・包括対応のCSV整合');
}


{
  const m=make(),c=m.add('current','A部','課','元係'),r=m.add('revised','B部','課','先係'),other=m.add('current','B部','課','先係');
  const p=mkTask('文書管理'),foreign=mkTask('文書管理');p.details=[mkDetail('受付')];foreign.details=[mkDetail('受付')];c.children.push(p);other.children.push(foreign);
  const q=cloneTask(foreign,true);r.children.push(q);setState(m.d);
  const before=JSON.stringify(state);performLink({type:'team',id:c.id},'team',r.id);
  assert(JSON.stringify(state)===before,'#73 同名だがコピー元が違う親への係移管は中止');
  performLink({type:'detail',id:p.details[0].id},'team',r.id);
  assert(buildIndex().get(r.id).node.children.length===2&&q.details.length===1&&buildIndex().get(r.id).node.children[1].details.length===1&&clean(),'#73 個別移管で同名別業務を独立して維持');
}


// #81 同名組織：入力順、所属、予測、保存・行揃えを確認する。
{
  const rows=parseImport(importHeader+',架空A部,総務課,庶務係,文書管理,,\n,架空B部,総務課,庶務係,施設管理,,').rows;
  for(const a of [rows,[...rows].reverse()])for(const b of [rows,[...rows].reverse()]){
    const src=importPlan({rows:a,warns:[]},'current','replace',defaultState()).next;
    const plan=importPlan({rows:b,warns:[]},'revised','replace',src),idx=buildIndex(plan.next);
    assert(plan.orgPending.length===0,'#81 同名組織の保留なし');
    for(const x of idx.values())if(x.side==='revised'&&x.kind==='node'){
      const y=idx.get(x.node.originId);
      assert(y&&pathOf(x)===pathOf(y),'#81 同一所属を優先 '+pathOf(x));
    }
    setState(reloadFixture(JSON.parse(JSON.stringify(plan.next))));
    for(const lv of [2,3,4]){
      const bands=makeBands(lv,buildIndex(),{current:state.current,revised:state.revised});
      assert(bands.flatMap(bandRows).every(row=>row.current&&row.revised&&row.current.n.id===row.revised.n.originId),'#81 行揃え '+lv);
    }
    assert(importTree(plan).every(d=>d.status==='対応済み'),'#81 予測表示');
  }
  const src=importPlan({rows,warns:[]},'current','replace',defaultState()).next;
  const other=parseImport(importHeader+',架空C部,総務課,庶務係,別業務,,').rows;
  const plan=importPlan({rows:other,warns:[]},'revised','replace',src),d=plan.next.revised[0],c=d.children[0],t=c.children[0];
  assert(d.status==='new'&&c.status==='normal'&&!c.originId&&t.status==='normal'&&!t.originId,'#81 新設と曖昧な候補を区別');
  assert(plan.orgPending.length===2,'#81 曖昧な課・係は保留');
  assert(!resolveOrgMatches(buildIndex(plan.next)).pairs.has(c.id),'#81 描画で曖昧候補を確定しない');
}


// #81 既存対応・明示移管・廃止・階層省略・追加取り込みの重点回帰。
{
  const parse=lines=>parseImport(importHeader+lines.split('\n').map(row=>','+row).join('\n'));
  const cur=parse('架空A部,共通課,共通係,業務A,,\n架空B部,共通課,共通係,業務B,,\n架空A部,移動課,移動係,業務C,,\n架空A部,,直轄係,業務D,,');
  const src=importPlan(cur,'current','replace',defaultState()).next;
  const a=src.current[0],b=src.current[1],ac=a.children[0],bc=b.children[0];
  const rev=mkNode(2,'改称A部','renamed');rev.originId=a.id;src.revised.push(rev);
  const p=importPlan(parse('改称A部,共通課,共通係,業務A,,\n架空B部,移動課,移動係,業務C,,\n改称A部,,直轄係,業務D,,'),'revised','append',src);
  const ra=p.next.revised[0],rb=p.next.revised[1];
  assert(ra.originId===a.id&&ra.children[0].originId===ac.id&&ra.children[0].children[0].originId===ac.children[0].id,'#81 確定済み親の改称と所属対応');
  assert(rb.children[0].originId===a.children[1].id&&rb.children[0].children[0].originId===a.children[1].children[0].id,'#81 所属を越える一意の課・係');
  assert(ra.children[1].layer===4&&ra.children[1].originId===a.children[2].id,'#81 課省略の所属対応');
  const original=JSON.stringify(p.next);setState(p.next);
  const more=importPlan(parse('架空B部,共通課,共通係,追加業務,,'),'revised','append',state);
  assert(JSON.stringify(state)===original,'#81 追加予測は保存状態を変更しない');
  state=more.next;commit();const committed=JSON.stringify(state);
  assert(state.revised[1].children[1].originId===bc.id,'#81 追加取り込みの既存対応維持');
  undo();assert(JSON.stringify(state)===original,'#81 追加取り込みUndo');
  redo();assert(JSON.stringify(state)===committed,'#81 追加取り込みRedo');
  assert(JSON.stringify(reloadFixture(JSON.parse(committed)))===JSON.stringify(reloadFixture(state)),'#81 保存再開');
  const retired=importPlan(cur,'current','replace',defaultState()).next;
  retired.current[0].children[0].status='abolished';
  const rp=importPlan(parse('架空B部,共通課,共通係,業務B,,'),'revised','replace',retired);
  assert(rp.next.revised[0].children[0].originId===retired.current[1].children[0].id,'#81 廃止組織を候補外にする');
  const lp=importPlan(cur,'current','replace',defaultState()).next;
  const dest=mkNode(2,'架空B部'),ds=mkNode(3,'共通課'),dt=mkNode(4,'共通係');dest.children.push(ds);ds.children.push(dt);lp.revised.push(dest);
  const from=lp.current[0].children[0].children[0];
  lp.links.push({id:newObjectId(),relation:'coverage',fromId:from.id,toId:dt.id,color:''});
  const matched=schema7PlanAutoMatch(lp).next;
  assert(!buildIndex(matched).get(dt.id).node.originId&&matched.links.length===1&&matched.links[0].fromId===from.id,'#81 明示係移管を名称対応で上書きしない');
}


 // #80 一括ドラッグ：係選択・課計画の原子性、再利用・新設・既存行保持。
 {
   const m=make(),c=m.add('current','架空左部','架空移管課','甲係'),d=m.add('current','架空左部','架空移管課','乙係');
   const a=m.add('revised','架空右部','架空受入課','改称甲係'),unrelated=m.add('revised','架空右部','架空受入課','独立係');
   const other=m.add('revised','架空左部','元の課','元の係');
   const p=mkTask('詳細付き業務');p.details=[mkDetail('受付'),mkDetail('保存')];c.children=[p];d.children=[mkTask('集計')];
   a.originId=c.id;a.children=[cloneTask(p,true),mkTask('独自業務','new')];unrelated.children=[mkTask('無関係','new')];other.children=[cloneTask(d.children[0],true)];
   const from=m.d.current[0].children[0].id,to=m.d.revised[0].children[0].id;
   const saved=JSON.stringify(m.d),reset=()=>setState(JSON.parse(saved));
   reset();let I=buildIndex();
   for(const kind of ['node','taskbox'])for(const dest of ['node','taskbox']){
     assert(dropPlan(I,dragSource(I,kind,c.id,[]),dest,a.id)?.type==='teamTransfer','#80 係の両箱から両箱へ '+kind+dest);
   }
   assert(dropPlan(I,dragSource(I,'task',p.id,[]),'node',a.id)?.type==='transfer','#80 業務行は従来の移管');
   assert(!dropPlan(I,dragSource(I,'node',from,[]),'node',a.id)&&!dropPlan(I,dragSource(I,'node',to,[]),'node',from)&&!dropPlan(I,dragSource(I,'node',m.d.current[0].id,[]),'node',m.d.revised[0].id),'#80 異階層・逆方向・部移管を拒否');
   const choice=requestChoice;let pending=null;requestChoice=(spec,done)=>{pending={spec,done};};
   applyDrop(dropPlan(I,dragSource(I,'taskbox',c.id,[]),'node',a.id));
   assert(pending.spec.choices.map(v=>v.id).join()==='team,rows,cancel'&&JSON.stringify(state)===saved&&!undoStack.length,'#80 1業務の係も3択・選択前不変');
   pending.done('cancel');assert(JSON.stringify(state)===saved&&!undoStack.length,'#80 係移管中止');
   const p80=planSectionTransfer(state,from,to);
   assert(p80&&p80.items.length===2&&p80.items[0].includes('再利用')&&p80.items[1].includes('新設')&&JSON.stringify(state)===saved,'#80 課の計画と確認一覧・状態不変');
   applyDrop(dropPlan(I,dragSource(I,'node',from,[]),'node',to));
   assert(pending.spec.title.includes('課全体')&&JSON.stringify(state)===saved&&!undoStack.length,'#80 課の確認前不変');
   pending.done('cancel');assert(JSON.stringify(state)===saved&&!undoStack.length,'#80 課中止');
   performSectionTransfer(from,to);pending.done('apply');
   assert(pending.spec.safe==='keep'&&JSON.stringify(state)===saved&&!undoStack.length,'#80 残存コピー確認前不変');
   pending.done('delete');
   I=buildIndex();const result=JSON.stringify(state);
   assert(state.links.length===2&&state.links.every(l=>l.relation==='coverage')&&I.get(to).node.children.length===3&&I.get(a.id).node.children.length===2&&I.get(a.id).node.children[0].details.length===2&&I.get(unrelated.id).node.children.length===1&&I.get(other.id).node.children.length===0&&undoStack.length===1,'#80 全体の単一確定・既存詳細保持・残存削除');
   undo();assert(JSON.stringify(state)===saved,'#80 課全体Undo');redo();assert(JSON.stringify(state)===result,'#80 課全体Redo');
   reset();performSectionTransfer(from,to);pending.done('apply');pending.done('keep');
   assert(buildIndex().get(other.id).node.children.length===1&&undoStack.length===1,'#80 残存コピー保持');
   reset();I=buildIndex();I.get(to).node.children.push(mkNode(4,'乙係'),mkNode(4,'乙係'));const ambiguous=JSON.stringify(state);
   assert(!planSectionTransfer(state,from,to)&&JSON.stringify(state)===ambiguous&&!undoStack.length,'#80 2係目が曖昧なら全体中止');
   // 廃止された祖先からのコピー元と包括リンクは解除し、新たな移管対象から除外する。
   reset();
   state.links.push({id:newObjectId(),relation:'coverage',fromId:c.id,toId:a.id,color:''});
   const prior=JSON.stringify(state),retired=schema7PlanStatus(state,[c.id],'abolished');
   assert(JSON.stringify(state)===prior&&retired.removedLinks.length===1&&retired.clearedOrigins.includes(a.id)&&retired.affectedWork.includes(p.id),'#94-A 廃止の参照・配下業務への影響を事前計画');
   const extraPlan=planSectionTransfer(retired.next,from,to);
   assert(extraPlan&&extraPlan.next.links.every(l=>l.fromId!==c.id),'#80 廃止係の業務を移管しない');
   // 残存コピー削除の途中失敗は確定せず、全体を元に戻す。
   reset();const originalRemove=removeTasks;
   performSectionTransfer(from,to);pending.done('apply');
   removeTasks=ids=>{originalRemove(ids);throw Error('模擬削除失敗');};
   pending.done('delete');removeTasks=originalRemove;
   assert(JSON.stringify(state)===saved&&!undoStack.length&&pending.spec.title==='移管を中止しました','#80 残存コピー削除失敗でも全体を復元');
   requestChoice=choice;
 }

// #111 報告条件に近い架空ケース。管理者の操作後JSONとは別の再現候補。
{
  const s=structuredClone(fixture),from=s.revised.find(n=>n.id==='dept_ra'),to=s.revised.find(n=>n.id==='dept_rb');
  const at=from.children.findIndex(n=>n.id==='sec_ra');
  to.children.push(...from.children.splice(at,1));
  s.meta.settings.alignLevel=4;s.meta.settings.arrowStyle='straight';
  schema7Validate(s);setState(s);
  const fingerprint=()=>JSON.stringify([state.current,state.revised,state.links,state.notes,transitionRows(),runChecks()]);
  const original=fingerprint(),I=buildIndex(),changed=changedDepts();
  const vis={current:visibleDepts('current',changed,I),revised:visibleDepts('revised',changed,I)};
  const rows=level=>makeBands(level,I,vis).flatMap(bandRows);
  const teams=rows(4).flatMap(r=>r.revised?[r.revised.n.id]:[]).filter(id=>['team_ra','team_ra2','team_rb'].includes(id));
  const a=teams.indexOf('team_ra'),b=teams.indexOf('team_ra2'),c=teams.indexOf('team_rb');
  assert(teams.length===3&&new Set(teams).size===3&&I.get('team_ra').parentId===I.get('team_ra2').parentId&&I.get('team_ra').parentId!==I.get('team_rb').parentId,'#111 再現候補の所属と描画単位');
  assert(rows(4).some(r=>r.current?.n.id==='team_a'&&r.revised?.n.id==='team_ra'),'#111 直接対応の係行を維持');
  assert(rows(3).some(r=>r.revised?.n.id==='sec_ra')&&rows(3).some(r=>r.revised?.n.id==='sec_rb'),'#111 課揃えの両課を保持');
  assert(fingerprint()===original,'#111 行揃えで正本・CSV・品質を変更しない');
  assert(!(Math.min(a,b)<c&&c<Math.max(a,b)),'#111 同じ課の係の間に別課を挿入しない: '+teams.join(','));
  const edges=schema7StructureEdges(I);
  assert(['team_ra','team_ra2','team_rb'].every(id=>edges.some(e=>e.toKind==='organization'&&e.toId===id&&e.fromId===I.get(id).parentId)),'#111 構造線の接続先は実在親');
  const out=buildSvg('export'),preview=buildSvg('preview');
  assert([...I.values()].every(e=>e.layer<=4?out.anchors.org[e.node.id]:out.anchors.task[e.node.id]),'#111 全組織・業務・詳細の出力アンカー保持');
  assert(JSON.stringify(out.anchors)===JSON.stringify(preview.anchors),'#111 プレビュー・出力の配置一致');
  assert(fingerprint()===original,'#111 SVG出力後も正本・分析を保持');
  // 直接対応と所属連続性が競合する場合は、現行順と左右対応を優先する。
  const conflict=structuredClone(s),org=(id,layer,name,children=[])=>({id,layer,name,status:'normal',prevName:'',note:'',children});
  conflict.current[0].children.push(org('sec_111_conflict',3,'架空課',[org('team_111_b',4,'架空係B'),org('team_111_a2',4,'架空係A2')]));
  const target=conflict.revised.find(n=>n.id==='dept_rb');
  for(const [id,origin] of [['team_rb','team_111_b'],['team_ra2','team_111_a2']]){
    const node=target.children.flatMap(n=>n.children).find(n=>n.id===id);
    node.originId=origin;node.status='normal';
  }
  schema7Validate(conflict);setState(conflict);
  const J=buildIndex(),v={current:visibleDepts('current',changedDepts(),J),revised:visibleDepts('revised',changedDepts(),J)};
  const conflictRows=makeBands(4,J,v).flatMap(bandRows).filter(r=>['team_ra','team_rb','team_ra2'].includes(r.revised?.n.id));
  assert(conflictRows.map(r=>r.revised.n.id).join() === 'team_ra,team_rb,team_ra2'&&conflictRows.every(r=>r.current?.n.id===r.revised.n.originId),'#111 直接対応と競合する所属の分断は許容');

}

// #134 所属移管のoriginIdは明示リンクが空でも描画対象になる。
{
  const d=defaultState(),a=mkNode(2,'架空A部'),b=mkNode(2,'架空B部'),section=mkNode(3,'架空移管課'),team=mkNode(4,'架空係');
  section.children=[team];a.children=[section];d.current=[a,b];
  const before=schema7PlanCopy(d),I=schema7Index(before),target=before.revised.find(n=>n.originId===b.id);
  const moved=planOrganizationTransfer(before,section.id,target.id);
  assert(moved?.next&&moved.next.links.length===0,'#134 既存コピーの所属変更・明示リンクなし');
  const after=moved.next,J=schema7Index(after),copy=[...J.values()].find(e=>e.side==='revised'&&e.node.originId===section.id);
  assert(copy.parentId===target.id&&schema7Analyze(after).rows.some(row=>row.unit==='organization'&&row.fromId===section.id&&row.toId===copy.node.id&&row.kind===schema7Analyze(after).labels.outer),'#134 所属と集計の前提');
  for(const showWork of [false,true])for(const alignLevel of [3,4]){
    const fixture=structuredClone(after);
    Object.assign(fixture.meta.settings,{visibleLayers:[true,true,true,true,showWork,true],alignLevel});
    setState(schema7Parse(JSON.stringify(fixture)));
    const original=JSON.stringify(state),view=buildSvg('preview'),out=buildSvg('export');
    assert(view.interactionLinks.length===1&&view.interactionLinks[0].fromId===section.id&&view.interactionLinks[0].toId===copy.node.id&&view.interactionLinks[0].fromKind==='organization'&&view.interactionLinks[0].toKind==='organization','#134 所属変更した課だけに遷移線（業務表示・行揃え）');
    assert(view.anchors.org[section.id]&&view.anchors.org[copy.node.id]&&out.legendUsed.has('organization-outer'),'#134 実組織端点・出力凡例');
    assert(JSON.stringify(state)===original,'#134 描画は保存データを変更しない');
  }
  // P2-01：保存リンクが空でも、折りたたみで省略する所属変更を数える。
  setState(structuredClone(after));
  state.meta.settings.visibleLayers=[true,true,true,true,true,true];
  const foldedBefore=JSON.stringify(state),F=buildIndex(),previewBefore=buildSvg('preview').svg,exportBefore=buildSvg('export').svg;
  const scopeIds=[a.id,target.id];
  assert(scopeIds.every(id=>deptFoldCounts(F.get(id).node,F).links===1),'#134 P2-01 所属変更の省略件数は両端の所属で各1本');
  assert(deptFoldCounts(F.get(b.id).node,F).links===0,'#134 P2-01 無関係な所属は0本');
  for(const id of scopeIds){
    ui.foldedDepts.add(id);
    const folded=buildSvg('edit');
    assert(folded.svg.includes('遷移リンク 1本（省略）')&&!folded.interactionLinks.some(l=>l.placement),'#134 P2-01 片側・両側折りたたみで実線を省略し件数表示');
  }
  assert(buildSvg('preview').svg===previewBefore&&buildSvg('export').svg===exportBefore&&JSON.stringify(state)===foldedBefore,'#134 P2-01 折りたたみはプレビュー・出力・正本に影響しない');
  ui.foldedDepts.clear();assert(buildSvg('edit').interactionLinks.filter(l=>l.placement).length===1,'#134 P2-01 展開で所属変更線を復元');
  setState(before);assert(!buildSvg('preview').interactionLinks.length,'#134 通常継続には不要な線なし');
  assert(deptFoldCounts(buildIndex().get(a.id).node,buildIndex()).links===0,'#134 P2-01 継続は省略件数に追加しない');
  const hidden=structuredClone(after);hidden.meta.settings.hidden=[target.id];setState(hidden);
  assert(!buildSvg('preview').interactionLinks.length,'#134 非表示の所属に線を描かない');
  const explicit=structuredClone(after);explicit.links=[{id:newObjectId(explicit),fromId:section.id,toId:copy.node.id,relation:'organization',color:''}];
  setState(explicit);assert(buildSvg('preview').interactionLinks.length===1,'#134 同じ組織明示リンクと二重描画しない');
  assert([a.id,target.id].every(id=>deptFoldCounts(buildIndex().get(id).node,buildIndex()).links===1),'#134 P2-01 同じ組織明示リンクとの二重計上なし');
}

// #134 業務混在・同じ端点の異種関係・非表示投影・上位所属変更。
{
  const s=defaultState(),a=mkNode(2,'架空A部'),b=mkNode(2,'架空B部'),sc=mkNode(3,'架空移管課'),tm=mkNode(4,'架空係'),task=mkTask('架空業務'),detail=mkDetail('架空詳細');
  task.details=[detail];tm.children=[task];sc.children=[tm];a.children=[sc];s.current=[a,b];
  const original=schema7PlanCopy(s),target=original.revised.find(n=>n.originId===b.id),plan=planOrganizationTransfer(original,sc.id,target.id);
  const next=plan.next,idx=schema7Index(next),copy=[...idx.values()].find(e=>e.side==='revised'&&e.node.originId===sc.id);
  const rDetail=[...idx.values()].find(e=>e.side==='revised'&&e.node.originId===detail.id);
  // 同じ実組織端点の業務包括と所属変更は異なる意味。個別詳細も保持する。
  next.links.push({id:newObjectId(next),fromId:sc.id,toId:copy.node.id,relation:'coverage',color:''});
  next.links.push({id:newObjectId(next),fromId:detail.id,toId:rDetail.node.id,relation:'individual',color:''});
  setState(structuredClone(next));
  // 移管計画で生成済みの係の業務包括1本、追加の課包括・個別詳細各1本、所属変更1本。
  assert(next.links.length===3&&[a.id,target.id].every(id=>deptFoldCounts(buildIndex().get(id).node,buildIndex()).links===4),'#134 P2-01 既存包括・追加包括・個別詳細・所属変更を別関係として各1本');
  for(const style of ['curve','elbow','straight'])for(const showWork of [true,false]){
    const fixture=structuredClone(next);
    Object.assign(fixture.meta.settings,{arrowStyle:style,visibleLayers:[true,true,true,true,showWork,true]});
    setState(fixture);
    const before=JSON.stringify(state),view=buildSvg('edit'),out=buildSvg('export');
    assert(view.interactionLinks.filter(l=>l.placement).length===1&&view.interactionLinks.filter(l=>!l.placement).length===next.links.length&&out.legendUsed.has('organization-outer'),'#134 業務混在でも所属変更1本と明示リンク保持');
    if(!showWork){
      const pair=view.interactionLinks.filter(l=>l.fromId===sc.id&&l.toId===copy.node.id);
      assert(pair.length===2&&pair.every(l=>l.parallelPlacement)&&pair.every(l=>view.projectionLabels.some(p=>p.id===l.id)),'#134 同じ組織端点の包括と所属変更を並行・区分別表示');
    }
    assert(JSON.stringify(state)===before,'#134 3線種・業務切替で正本不変');
  }
  const projected=structuredClone(next);projected.meta.settings.visibleLayers=[true,true,false,true,false,true];setState(projected);
  let link=buildSvg('preview').interactionLinks.find(l=>l.placement);
  assert(link?.projected&&link.fromId===a.id&&link.toId===target.id,'#134 非表示課は表示中の実在親へ投影');
  projected.meta.settings.visibleLayers=[true,false,false,false,true,true];setState(projected);
  const hidden=buildSvg('preview');assert(!hidden.interactionLinks.some(l=>l.placement)&&hidden.visibilityReport.unprojectable.length===3,'#134 表示可能な祖先なしは線を出さず通知');
  // 部→局：親の変更は部1本、所属が変わらない配下は追加しない。
  const d=defaultState(),l=mkNode(1,'架空局A'),r=mkNode(1,'架空局B'),dept=mkNode(2,'架空部'),leaf=mkNode(4,'架空空係');
  dept.children=[leaf];l.children=[dept];d.current=[l,r];
  const initial=schema7PlanCopy(d),dest=initial.revised.find(n=>n.originId===r.id);
  const moved=planOrganizationTransfer(initial,dept.id,dest.id);
  setState(moved.next);
  const deptArrows=buildSvg('preview').interactionLinks.filter(l=>l.placement);
  assert(deptArrows.length===1&&deptArrows[0].fromId===dept.id,'#134 上位部の移管も配下継続とは区別');
  // 係→部：中間階層省略とレイヤー変更。
  const e=defaultState(),da=mkNode(2,'架空部A'),db=mkNode(2,'架空部B'),sec=mkNode(3,'架空課'),team=mkNode(4,'架空係');
  sec.children=[team];da.children=[sec];e.current=[da,db];
  const ec=schema7PlanCopy(e),dest2=ec.revised.find(n=>n.originId===db.id),m=planOrganizationTransfer(ec,team.id,dest2.id,3);
  setState(m.next);
  link=buildSvg('preview').interactionLinks.find(l=>l.placement);
  assert(link?.fromId===team.id&&buildIndex().get(link.toId).layer===3,'#134 係の所属・レイヤー変更を実在端点に表示');
}

// #136 保護域の直接検証。架空の局所座標で正当な交点と保護域を区別する。
{
  const probe=(obstacles,pieces=[],junctions=[])=>{
    const a={x:100,y:50,top:30,bottom:70,col:0,dir:1};
    const item={l:{fromId:'a',toId:'b',fromKind:'organization',toKind:'organization'},a:{...a,x:180,y:20},b:{x:260,y:20},aAccess:{actual:a,original:a,jog:116}};
    const ctx={accessObstacles:obstacles,anchors:{org:{a},box:{},task:{}},lines:['既存経路'],
      structureGeometry:pieces.length?[{pieces,junctions,safeCut:true,lineIndex:0,bounds:accessBounds(pieces.flatMap(p=>[p.a,p.b,...(p.q?[p.q]:[])]))}]:[]};
    const widths={current:[16,24,24,24,24],revised:[16,24,24,24,24]};
    const plan=planOrganizationAccess(ctx,[item],{positions:{}},{XL:[0],XR:[0],W:[100]},widths,emptyStructureWidths(),false);
    return {plan,y:item.aAccess.actual.y,svg:ctx.lines[0]};
  };
  const obstacle=probe([{rect:[108,48,110,52]}]);
  assert(!obstacle.plan.failed&&Math.abs(obstacle.y-50)>=8,'#136 注記等の保護矩形は切断せず端子回避');
  const bridge=probe([],[{a:[112,36],b:[120,36],q:[116,30]}]);
  assert(bridge.plan.failed&&bridge.svg==='既存経路','#136 Q橋の保護域では既存経路を切らない');
  const branch=probe([],[{a:[104,35],b:[160,35]}],[[116,35]]);
  assert(branch.plan.failed&&branch.svg==='既存経路','#136 真分岐の保護域では切断しない');
  const cross=probe([],[{a:[104,35],b:[160,35]}],[[104,35],[160,35]]);
  assert(!cross.plan.failed&&cross.svg.includes('M104,35 L113,35 M119,35 L160,35'),'#136 非接続直交交点だけ6px切れ目・残枝維持');
}
// #136 P2-01: 独立レビューの実反例。中心線4pxでは矢じりの外縁が接触する。
{
  const tip=accessPort([257,50],'b'),dot=accessPort([103,50],'a');
  assert(accessPortDistance(tip,[247,54],[260,54])===0,'#136 P2 矢じり塗りつぶしと灰線の交差');
  assert(accessPortDistance(dot,[103,54],[110,54])<1.6,'#136 P2 丸と灰線の必要余裕');
  assert(accessPortRect(tip,[248,53,250,54],1),'#136 P2 矢じりと保護矩形');
  assert(accessPortsConflict(tip,accessPort([257,58],'b'),1),'#136 P2 近接する矢じり同士');
  const b={x:260,y:50,top:30,bottom:70,col:0,dir:-1};
  const item={l:{fromId:'a',toId:'b',fromKind:'organization',toKind:'organization'},a:{x:80,y:20},b:{...b,x:180,y:20},bAccess:{actual:b,original:b,jog:244}};
  const pieces=[{a:[247,54],b:[260,54]}];
  const ctx={accessObstacles:[],anchors:{org:{b},box:{},task:{}},lines:['既存経路'],
    structureGeometry:[{pieces,junctions:[],safeCut:true,lineIndex:0,bounds:accessBounds(pieces.flatMap(p=>[p.a,p.b]))}]};
  const widths={current:[16,24,24,24,24],revised:[16,24,24,24,24]};
  const plan=planOrganizationAccess(ctx,[item],{positions:{}},{XL:[0],XR:[260],W:[100]},widths,emptyStructureWidths(),false);
  assert(!plan.failed&&plan.changed&&item.bAccess.actual.y!==50&&ctx.lines[0]==='既存経路'&&
    accessPortDistance(accessPort([257,item.bAccess.actual.y],'b'),pieces[0].a,pieces[0].b)>=1.6,'#136 P2 旧反例を灰線切断なしで回避');
}
// #136 原事象：業務非表示・課揃え、移管課と残留課・受入課。
{
  const d=defaultState(),a=mkNode(2,'架空A部'),b=mkNode(2,'架空B部');
  const section=name=>{const n=mkNode(3,name);n.children=[mkNode(4,'架空係')];return n;};
  const moved=section('架空移管課');a.children=[moved,section('架空残留課')];b.children=[section('架空受入課')];d.current=[a,b];
  const copy=schema7PlanCopy(d),dest=copy.revised.find(n=>n.originId===b.id),src=copy.revised.find(n=>n.originId===a.id);
  const target=src.children.shift();dest.children.unshift(target);
  Object.assign(copy.meta.settings,{visibleLayers:[true,true,true,true,false,true],alignLevel:3,arrowStyle:'curve'});
  setState(schema7Parse(JSON.stringify(copy)));
  const before=JSON.stringify(state);
  const view=buildSvg('edit'),out=buildSvg('export'),left=view.anchors.org[moved.id],right=view.anchors.org[target.id];
  assert(view.interactionLinks.length===1&&view.interactionLinks[0].placement,'#136 原再現の導出線1本');
  const circles=[...out.svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)" r="2.8" fill="([^"]+)"/g)];
  const heads=[...out.svg.matchAll(/<polygon points="([^, ]+),([^ ]+) [^"]+" fill="([^"]+)"/g)];
  assert(circles.some(m=>+m[1]===left.x+3&&Math.abs(+m[2]-left.y)>=8&&m[3]===COL.blue),'#136 原事象の始点丸は階層線の中心から分離');
  assert(heads.some(m=>+m[1]===right.x-3&&Math.abs(+m[2]-right.y)>=8&&m[3]===COL.blue),'#136 原事象の矢じりは階層線の中心から分離');
  assert(out.legendUsed.has('organization-outer')&&JSON.stringify(state)===before,'#136 原端点・凡例・正本を維持');
  for(const style of ['curve','straight','elbow']){
    state.meta.settings.arrowStyle=style;
    const saved=JSON.stringify(state),base=buildSvg('export',{accessBaseline:true}),next=buildSvg('export'),edit=buildSvg('edit'),preview=buildSvg('preview');
    assert(!next.accessFallback&&next.accessPlan?.changed&&next.accessStats.retries<=4,'#136 通常例で復帰なし '+style);
    assert(next.W-base.W<=48&&next.H-base.H<=96&&next.W===edit.W&&next.W===preview.W,'#136 追加予算と表示出力共通幅 '+style);
    assert(next.svg===buildSvg('export').svg&&JSON.stringify(state)===saved,'#136 同一入力の決定性と正本 '+style);
    const print=makePrintPages();assert(print?.length&&!print.some(p=>p.accessFallback),'#136 同頁印刷の通常例 '+style);
  }
  // 全4行揃えと列別・累計・候補数の上限を検査。
  for(const level of [1,2,3,4])for(const style of ['curve','straight','elbow']){
    const s=structuredClone(copy);Object.assign(s.meta.settings,{alignLevel:level,arrowStyle:style});setState(s);
    const saved=JSON.stringify(state),base=buildSvg('export',{accessBaseline:true}),next=buildSvg('export');
    const extra=Object.entries(next.structureWidths).flatMap(([side,values])=>values.map((v,i)=>Math.max(0,v-base.structureWidths[side][i])));
    assert(!next.accessFallback&&next.accessPlan?.changed&&next.accessStats.retries<=4,'#136 4行揃え通常例 '+level+' '+style);
    assert(extra.every(v=>v<=24)&&extra.reduce((a,b)=>a+b,0)<=48&&next.accessStats.attempts<=2*32*(next.accessStats.retries+1),'#136 列別・累計・候補上限 '+level+' '+style);
    assert(next.H===base.H&&JSON.stringify(state)===saved,'#136 帯予算・正本維持 '+level+' '+style);
  }
  // 同じ表示端点の包括と導出線を分離し、明示リンクだけ操作可能にする。
  const mixed=structuredClone(copy),id=newObjectId(mixed);
  mixed.links.push({id,fromId:moved.id,toId:target.id,relation:'coverage',color:''});
  setState(mixed);
  for(const style of ['curve','straight','elbow']){
    state.meta.settings.arrowStyle=style;
    const saved=JSON.stringify(state),base=buildSvg('edit',{accessBaseline:true}),next=buildSvg('edit');
    assert(!next.accessFallback&&next.accessPlan?.changed&&next.interactionLinks.length===2,'#136 明示と導出の通常混在 '+style);
    assert(next.W-base.W<=48&&next.accessStats.retries<=4,'#136 混在時の追加予算 '+style);
    assert(next.svg.includes('data-kind="link" data-id="'+id+'"')&&!next.svg.includes('data-kind="link" data-id="placement-'),'#136 明示のみ編集可能 '+style);
    const out=buildSvg('export');assert(!out.svg.includes('linkhit')&&!out.svg.includes('data-kind=')&&JSON.stringify(state)===saved,'#136 出力と正本保護 '+style);
  }
  // 短い同一端子に6本を集中させ、有限候補では収まらない場合の全体復帰を検証。
  const dense=structuredClone(copy);
  dense.links=[];
  for(let i=0;i<6;i++){
    const n=section('架空密集課'+i);dense.revised.at(-1).children.push(n);
    dense.links.push({id:newObjectId(dense),relation:'organization',fromId:moved.id,toId:n.id,color:''});
  }
  setState(schema7Parse(JSON.stringify(dense)));
  const denseBefore=JSON.stringify(state),denseBase=buildSvg('edit',{accessBaseline:true}),denseOut=buildSvg('edit');
  assert(denseOut.accessFallback&&denseOut.accessStats.retries<=4&&denseOut.svg===denseBase.svg&&denseOut.W===denseBase.W&&denseOut.H===denseBase.H,'#136 密集時は有限回で基準完全描画へ復帰');
  assert(JSON.stringify(state)===denseBefore&&denseOut.interactionLinks.length===denseBase.interactionLinks.length,'#136 密集時も正本・リンク数維持');
  const densePrintBase=makePrintPagesBase(),densePrint=makePrintPages();
  assert(densePrintBase?.length>1&&densePrint?.length===densePrintBase.length&&densePrint.every((p,i)=>p.accessFallback&&p.svg===densePrintBase[i].svg&&p.W===densePrintBase[i].W&&p.H===densePrintBase[i].H),'#136 密集印刷の全頁一括復帰');
  assert(JSON.stringify(state)===denseBefore,'#136 密集印刷でも正本維持');
  // 参照番号関数の模擬ではなく、実際に異なる印刷頁となる組織リンク。
  const many=defaultState();
  for(let i=0;i<16;i++){const p=mkNode(2,'架空部'+i);p.children=[section('架空課'+i)];many.current.push(p);}
  const across=schema7PlanCopy(many),from=many.current[0].children[0].id,to=across.revised.at(-1).children[0].id;
  across.links.push({id:newObjectId(across),relation:'organization',fromId:from,toId:to,color:''});
  Object.assign(across.meta.settings,{visibleLayers:[true,true,true,true,false,true],alignLevel:2,arrowStyle:'curve',printPaper:'A4'});
  setState(schema7Parse(JSON.stringify(across)));
  const pages=makePrintPages(),source=pages.findIndex(p=>p.anchors.org[from]),destination=pages.findIndex(p=>p.anchors.org[to]);
  assert(source>=0&&destination>=0&&source!==destination,'#136 実際の異頁組織端点');
  assert(pages[source].svg.includes((destination+1)+'頁#1')&&pages[destination].svg.includes((source+1)+'頁#1')&&pages.every(p=>p.W===pages[0].W&&p.H===pages[0].H),'#136 両端参照番号と全頁共通寸法');
}

// #136 固定直線とアクセスの中央境界：行揃えで別帯に残る実スキーマ7の合成例。
{
  const d=defaultState();
  const section=name=>{const n=mkNode(3,name),t=mkNode(4,'架空係');t.children=[mkNode(5,'架空業務')];n.children=[t];return n;};
  for(let i=0;i<15;i++){const p=mkNode(2,'架空部'+i);p.children=[section('架空課'+i),section('架空残留課'+i)];d.current.push(p);}
  const s=schema7PlanCopy(d);
  s.revised[2].children.unshift(s.revised[1].children.shift());
  const target=section('架空新規課');s.revised[0].children.push(target);
  s.links.push({id:newObjectId(s),fromId:d.current[14].children[0].children[0].children[0].id,toId:target.children[0].children[0].id,relation:'individual',color:''});
  Object.assign(s.meta.settings,{visibleLayers:[true,true,true,true,true,true],alignLevel:3,arrowStyle:'straight'});
  setState(schema7Parse(JSON.stringify(s)));
  const saved=JSON.stringify(state);
  for(const mode of ['edit','preview','export']){
    const base=buildSvg(mode,{accessBaseline:true}),out=buildSvg(mode);
    assert(out.accessFallback&&out.accessStats.reason==='fixed-boundary'&&out.svg===base.svg&&out.W===base.W&&out.H===base.H,'#136 固定直線の境界競合は全体基準復帰 '+mode);
  }
  assert(JSON.stringify(state)===saved,'#136 固定直線の境界競合でも正本維持');
}

setState(defaultState());assert(!buildSvg('export').legendUsed.size,'空の図の凡例項目なし');
return report;`;

function execute(html,city,currentCsv,revisedCsv,fixture,quality7){
  const stub={addEventListener(){},querySelector(){return stub;},querySelectorAll(){return [];},classList:{add(){},remove(){},toggle(){},contains(){return false;}},style:{},dataset:{},setAttribute(){},append(){},focus(){},select(){},getContext(){return {font:'',measureText(t){const fs=Number(this.font.match(/[\d.]+(?=px)/)?.[0]||12.5);return {width:[...String(t)].reduce((w,c)=>w+fs*(c.charCodeAt(0)>255?1:0.6),0)};}};}};
  const doc={querySelector(){return stub;},querySelectorAll(){return [];},createElement(){return stub;},createTextNode(){return stub;},addEventListener(){},body:stub};
  const storage={getItem(){return null;},setItem(){},removeItem(){}};
  const script=html.split('<script>')[1].split('</script>')[0];
  new Function(script); // HTML中の全JavaScriptの構文検査
  const code=script.split('/* ---------- 起動 ---------- */')[0]+'\nfunction reloadFixture(value){return parseSavedJson(JSON.stringify(value));}\n';
  const run=new Function('document','location','localStorage','window','confirm','city','currentCsv','revisedCsv','fixture','quality7',code+testSource);
  return run(doc,{pathname:'/test'},storage,{addEventListener(){}},()=>true,city,currentCsv,revisedCsv,fixture,quality7);
}
const results=execute(read('org-transition-maker.html'),read('samples/sample-city-reorg.json'),read('samples/sample-city-current.csv'),read('samples/sample-city-revised.csv'),JSON.parse(read('samples/sample-task-details.json')),read('samples/sample-schema7-quality.json'));
for(const result of results)console.log('OK '+result);
console.log(results.length+'項目成功');
