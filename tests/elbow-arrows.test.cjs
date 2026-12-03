// #23 重点関数テスト（Node.js標準機能のみ。DOMと文字幅を模擬する）
const fs=require('node:fs');
const path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');

function scenarios(){
  renderDiagram=()=>{};renderToolbar=()=>{};renderPanel=()=>{};toast=()=>{};
  const report=[],assert=(cond,msg)=>{if(!cond)throw Error(msg);report.push(msg);};
  const styles=['curve','elbow','straight'];
  assert(defaultState().meta.settings.arrowStyle==='curve','既定は曲線');
  for(const style of [...styles,'bad',null,undefined]){
    const d=defaultState();d.meta.settings.arrowStyle=style;
    assert(normalize(JSON.parse(JSON.stringify(d))).meta.settings.arrowStyle===(styles.includes(style)?style:'curve'),'設定の正規化 '+style);
  }
  setState(defaultState());
  for(const style of ['elbow','straight']){
    state.meta.settings.arrowStyle=style;commit({panel:false});
    assert(JSON.parse(localStorage.getItem(STORE_KEY)).meta.settings.arrowStyle===style,'自動保存 '+style);
    assert(normalize(JSON.parse(JSON.stringify(state))).meta.settings.arrowStyle===style,'JSON往復 '+style);
  }
  undo();assert(state.meta.settings.arrowStyle==='elbow','Undo 折れ線');
  undo();assert(state.meta.settings.arrowStyle==='curve','Undo 曲線');
  redo();assert(state.meta.settings.arrowStyle==='elbow','Redo 折れ線');
  redo();assert(state.meta.settings.arrowStyle==='straight'&&JSON.parse(localStorage.getItem(STORE_KEY)).meta.settings.arrowStyle==='straight','Redo 直線・保存');

  const points=d=>d.match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi).map(Number).reduce((a,v,i)=>{if(i%2)a.at(-1).push(v);else a.push([v]);return a;},[]);
  const close=(a,b)=>Math.abs(a-b)<1e-7;
  const overlap=(a,b)=>Math.max(Math.min(...a),Math.min(...b))<=Math.min(Math.max(...a),Math.max(...b));
  const verifyLanes=(intervals,lo,hi)=>{
    const plan=allocateElbowLanes(intervals,lo,hi);
    for(let i=0;i<intervals.length;i++){
      if(intervals[i][0]===intervals[i][1]){assert(plan.xs[i]===null,'水平線はレーン不要 '+i);continue;}
      assert(plan.xs[i]>=lo-1e-7&&plan.xs[i]<=hi+1e-7,'レーン範囲 '+i);
      for(let j=0;j<i;j++)if(intervals[j][0]!==intervals[j][1]&&overlap(intervals[i],intervals[j])){
        if(close(plan.xs[i],plan.xs[j]))throw Error('縦区間が重複 '+i+' '+j);
      }
    }
    assert(JSON.stringify(plan)===JSON.stringify(allocateElbowLanes(intervals,lo,hi)),'レーン割り当てが安定');
    return plan;
  };
  const intervals=[[0,40],[60,90],[40,60],[35,5],[20,20]];
  const plan=verifyLanes(intervals,10,110);
  assert(plan.count===2&&plan.xs[0]===plan.xs[1],'端点接触は分離・離れた区間は再利用');
  const dense=Array.from({length:50},(_,i)=>[i,120-i]);
  const dp=verifyLanes(dense,28,52);
  assert(dp.count===50&&dp.extraWidth===172,'極端な密集で必要な追加幅を算出');
  const expanded=verifyLanes(dense,28,52+dp.extraWidth);
  assert(expanded.spacing>=4&&expanded.extraWidth===0,'拡張後は最小4pxの間隔');
  assert(elbowPath(0,10,80,10,null)==='M0,10 L80,10','水平線');
  for(const y of [0,20]){
    const p=points(elbowPath(0,10,80,y,40));
    assert(JSON.stringify(p)===JSON.stringify([[0,10],[40,10],[40,y],[80,y]]),'上下の直角経路 '+y);
  }

  const hits=svg=>[...svg.matchAll(/<path class="linkhit" d="([^"]+)" fill="none" stroke="transparent" stroke-width="([^"]+)" data-kind="link" data-id="([^"]+)"\/>/g)];
  const invariant=()=>JSON.stringify([state.links,runChecks(),transitionRows(),[...changedDepts()]]);
  function inspect(layout,editing){
    const I=buildIndex(), anchor=(type,id)=>type==='team'?layout.anchors.box[id]:layout.anchors.task[id];
    const links=displayLinks(I).filter(l=>anchor(l.fromType,l.fromId)&&anchor(l.toType,l.toId));
    const style=l=>linkColor(l,I)+'|'+linkScope(l,I), branches=[];
    for(const l of links){
      const a=anchor(l.fromType,l.fromId),b=anchor(l.toType,l.toId);
      const split=links.filter(v=>v.fromId===l.fromId).length>1;
      const merge=links.filter(v=>v.toId===l.toId&&style(v)===style(l)).length>1;
      const x1=a.x+3,y1=a.y,x2=b.x-3,y2=b.y,sx=x1+(split?12:0),ex=x2-(merge?20:ARROW_HEAD);
      branches.push({l,a,b,split,merge,x1,y1,x2,y2,sx,ex});
    }
    const turn=branches.filter(b=>b.y1!==b.y2);
    const lower=turn.length?Math.max(...turn.map(b=>b.sx))+4:0,upper=turn.length?Math.min(...turn.map(b=>b.ex))-4:0;
    const alloc=allocateElbowLanes(branches.map(b=>[b.y1,b.y2]),lower,upper);
    const h=hits(layout.svg),actual=[];
    assert(editing?h.length===links.length:!/(?:data-kind=|data-id=|class="linkhit")/.test(layout.svg),'編集用要素 '+editing);
    for(let i=0;i<branches.length;i++){
      const {l,a,b,split,merge,x1,y1,x2,y2,sx,ex}=branches[i],col=linkColor(l,I),dash=linkScope(l,I)==='outer'?' stroke-dasharray="6 4"':'';
      const d=elbowPath(sx,y1,ex,y2,alloc.xs[i]);
      const hit=editing?h.find(m=>m[3]===l.id):null;
      const p=points(editing?hit?.[1]||'':d);
      if(editing)assert(hit&&hit[1]===d&&(+hit[2]<=16)&&(y1===y2||+hit[2]<=alloc.spacing),'描画と当たり判定の一致 '+l.id);
      assert(layout.svg.includes('<path d="'+d+'" fill="none" stroke="'+col+'" stroke-width="2"'+dash+'/>'),'描画枝・色・線種 '+l.id);
      assert(close(p[0][0],sx)&&p[0][1]===y1&&close(p.at(-1)[0],ex)&&p.at(-1)[1]===y2,'始終点 '+l.id);
      if(y1===y2){assert(p.length===2,'水平枝 '+l.id);}
      else{
        assert(p.length===4&&p[0][1]===p[1][1]&&p[1][0]===p[2][0]&&p[2][1]===p[3][1]&&p[0][0]<p[1][0]&&p[2][0]<p[3][0],'水平・垂直・水平 '+l.id);
        actual.push({x:p[1][0],interval:[p[1][1],p[2][1]]});
      }
      const head=x2+','+y2+' '+(x2-ARROW_HEAD)+','+(y2-ARROW_HEAD/2)+' '+(x2-ARROW_HEAD)+','+(y2+ARROW_HEAD/2);
      assert(layout.svg.includes('<polygon points="'+head+'" fill="'+col+'"/>'),'矢じりは右向き '+l.id);
      if(merge){
        assert(layout.svg.includes('<circle cx="'+ex+'" cy="'+y2+'" r="3" fill="'+col+'"/>'),'合流点 '+l.id);
        assert(x2-ARROW_HEAD-(ex+3)>=7,'合流点と矢じりの間隔7px以上 '+l.id);
        assert(layout.svg.includes('<path d="M'+ex+','+y2+' L'+(x2-ARROW_HEAD)+','+y2+'" fill="none" stroke="'+col+'" stroke-width="2"'+dash+'/>'),'合流幹 '+l.id);
      }
      if(split)assert(layout.svg.includes('<circle cx="'+sx+'" cy="'+y1+'" r="3"'),'分岐点 '+l.id);
      for(const [type,v] of [[l.fromType,a],[l.toType,b]])if(type==='team'){
        const x0=v.edge+v.dir*2,x=v.edge+v.dir*9,t=v.top+5,bt=v.bottom-5;
        assert(layout.svg.includes('<path d="M'+x0+','+t+' L'+x+','+t+' L'+x+','+bt+' L'+x0+','+bt+'"'),'係括弧 '+l.id);
      }
    }
    assert(actual.every((a,i)=>actual.slice(0,i).every(b=>!overlap(a.interval,b.interval)||Math.abs(a.x-b.x)>=4-1e-7)),'描画した縦区間の間隔4px以上');
    return {links,actual};
  }

  setState(normalize(sample));
  const baseline=invariant();
  assert(runChecks().leaks.length===0&&runChecks().orphans.length===0,'比較サンプルのチェック0件');
  for(const style of styles){
    state.meta.settings.arrowStyle=style;
    const e=buildSvg('edit'),o=buildSvg('export');
    const d=hits(e.svg).map(m=>m[1]);
    assert(d.length===21&&d.some(v=>style==='curve'?v.includes(' C'):style==='elbow'?points(v).length===4:points(v).length===2),'切り替え '+style);
    assert(!o.svg.includes('data-kind=')&&!o.svg.includes('linkhit')&&o.svg.includes('凡例'),'純粋SVG・凡例 '+style);
    assert(invariant()===baseline,'リンク・CSV・チェック・変更判定不変 '+style);
  }
  state.meta.settings.arrowStyle='elbow';
  for(const gap of [80,170,420]){
    state.meta.settings.centerGap=gap;
    const e=buildSvg('edit'),o=buildSvg('export');
    const a=inspect(e,true);inspect(o,false);
    assert(a.actual.length>=12,'密集サンプルの縦区間 '+gap);
    assert(e.svg===buildSvg('edit').svg&&o.svg===buildSvg('export').svg,'安定したSVG '+gap);
    assert(state.meta.settings.centerGap===gap&&e.centerGap>=gap&&o.centerGap>=gap,'保存設定を変えず必要幅を確保 '+gap);
    if(gap===420)assert(e.centerGap===gap&&o.centerGap===gap,'十分な幅なら拡張しない');
  }
  state.meta.settings.centerGap=170;
  const selected=state.links.find(l=>l.id==='elbow_link1');
  ui.selected={kind:'link',id:selected.id};
  const sel=buildSvg('edit'),hit=hits(sel.svg).find(m=>m[3]===selected.id);
  assert(sel.svg.includes('<path d="'+hit[1]+'" fill="none" stroke="'+COL.red+'" stroke-width="3.5"'),'選択強調');
  assert(ctxForLink(selected).some(v=>v?.label==='リンクを解除'),'既存右クリック操作');
  ui.selected=null;removeLink(selected.id);assert(!state.links.some(l=>l.id===selected.id),'リンク解除');undo();assert(state.links.some(l=>l.id===selected.id),'リンク解除Undo');
  setState(normalize(sticky));
  for(const note of [false,true])for(const show of [false,true])for(const level of [0,1,2]){
    state.meta.settings.arrowStyle='elbow';state.meta.settings.includeNotes=note;state.meta.settings.showDetails=show;state.meta.settings.alignLevel=level;
    const o=buildSvg('export');inspect(o,false);
    assert(!!o.noteIds.length===note,'付箋出力設定 '+note+' '+show+' '+level);
    assert(displayLinks(buildIndex()).length===(show?8:5),'詳細集約 '+show+' '+level);
    for(const paper of ['A4','A3']){
      state.meta.settings.printPaper=paper;
      const pages=makePrintPages();
      assert(pages&&pages.length&&pages.every(p=>!p.svg.includes('data-kind=')&&!p.svg.includes('linkhit')&&p.contentH+24<=p.H),'印刷 '+note+' '+show+' '+level+' '+paper);
      for(const page of pages)inspect(page,false);
    }
  }
  setState(normalize(sample));
  state.meta.settings.arrowStyle='elbow';
  for(const style of styles)for(const paper of ['A4','A3']){
    state.meta.settings.arrowStyle=style;state.meta.settings.printPaper=paper;
    const pages=makePrintPages();
    assert(pages&&pages.every(p=>!p.svg.includes('data-kind=')&&!p.svg.includes('linkhit')),'比較サンプル印刷 '+style+' '+paper);
  }

  // PR #28レビュー再現：34業務の逆順1対1、中央幅80px。
  function densityFixture(n,fan=0){
    const d=defaultState(),c=mkNode(0,'架空密集部'),r=mkNode(0,'架空密集部'),cs=mkNode(1,'課'),rs=mkNode(1,'課'),a=mkNode(2,'旧係'),b=mkNode(2,'新係');
    r.originId=c.id;rs.originId=cs.id;c.children=[cs];r.children=[rs];cs.children=[a];rs.children=[b];d.current=[c];d.revised=[r];
    d.meta.settings.arrowStyle='elbow';d.meta.settings.centerGap=80;
    const k=(team,i,st='normal')=>{const t=mkTask('業務'+i,st);team.tasks.push(t);return t;};
    const link=(x,y)=>d.links.push({id:uid('link'),fromType:'task',fromId:x.id,toType:'task',toId:y.id,color:''});
    if(!fan){
      for(let i=0;i<n;i++){k(a,i);k(b,n-1-i);}
      a.tasks.forEach((v,i)=>link(v,b.tasks[n-1-i]));
    }else{
      for(let i=0;i<fan;i++)k(a,i);
      for(let i=0;i<fan+2;i++)k(b,i,'new');
      const dest=Array.from({length:n},(_,i)=>k(b,i+fan+2));
      a.tasks.forEach(v=>dest.forEach(w=>link(v,w)));
    }
    return d;
  }
  setState(densityFixture(34));
  const denseEdit=buildSvg('edit'),denseOut=buildSvg('export');
  assert(denseEdit.centerGap===155&&denseOut.centerGap===155&&state.meta.settings.centerGap===80,'34本・80pxの再現：必要な155pxへ拡張');
  for(const v of [denseEdit,denseOut]){
    assert(v.elbowSpacing>=4&&v.elbowRequiredGap===v.centerGap,'実効レーン間隔4px以上');
    inspect(v,v===denseEdit);
  }
  // 期待経路を組み立てる補助関数とは独立に、出力SVGの実際の線幅・座標を抽出する。
  const drawn=[...denseOut.svg.matchAll(/<path d="([^"]+)" fill="none" stroke="([^"]+)" stroke-width="([^"]+)"[^>]*\/>/g)]
    .filter(m=>m[2]===COL.red&&Number(m[3])===2&&/^M[^L]+ L[^L]+ L[^L]+ L[^L]+$/.test(m[1]))
    .map(m=>({p:points(m[1]),sw:Number(m[3])}));
  assert(drawn.length===34&&drawn.every((a,i)=>drawn.slice(0,i).every(b=>Math.abs(a.p[1][0]-b.p[1][0])-(a.sw+b.sw)/2>=2-1e-7)),'出力SVGの34本の線の外縁間隔2px以上');
  const measured=hits(denseEdit.svg).map(m=>points(m[1])).filter(p=>p.length===4);
  assert(measured.length===34&&measured.every((p,i)=>measured.slice(0,i).every(q=>Math.abs(p[1][0]-q[1][0])>=4-1e-7)),'実際の34本の当たり判定中心間隔');
  const normalW=denseOut.W;
  state.meta.settings.arrowStyle='curve';assert(buildSvg('export').W===normalW-75,'曲線に戻すと拡張を解除');
  state.meta.settings.arrowStyle='elbow';
  addNote(state.current[0].children[0].children[0].tasks[0].id);
  state.meta.settings.includeNotes=true;const withNote=buildSvg('export');
  assert(withNote.noteIds.length===1&&withNote.elbowSpacing>=4&&withNote.W>normalW,'付箋ありでも密集レーンを確保');
  inspect(withNote,false);
  state.meta.settings.includeNotes=false;
  // 新デザインの20px行高では34行がA4にも収まる。
  const printLayout=buildSvg('export',{print:true});
  assert(printLayout.centerGap===170&&printLayout.elbowSpacing>=4,'34本は通常印刷幅で縦区間を分離');
  state.meta.settings.printPaper='A4';let reason='';
  const compact=makePrintPages(v=>{reason=v;});assert(compact&&compact.every(p=>p.contentH+24<=p.H)&&reason==='','34本は新しい行高でA4に収まる');
  state.meta.settings.printPaper='A3';
  const large=makePrintPages();assert(large&&large.every(p=>p.centerGap===170&&p.elbowSpacing>=4),'34本のA3ページ生成');
  for(const p of large)inspect(p,false);
  setState(densityFixture(42));state.meta.settings.arrowStyle='curve';state.meta.settings.printPaper='A4';
  assert(makePrintPages()===null,'単独の係が用紙高さを超える場合は中止');

  // 40本の合流・分岐と独立した帯を組み合わせ、ページ間の倍率も確認する。
  const fan40=densityFixture(10,4);
  const extra=densityFixture(20);
  extra.current[0].name=extra.revised[0].name='架空別部';
  fan40.current.push(...extra.current);fan40.revised.push(...extra.revised);fan40.links.push(...extra.links);
  setState(fan40);
  for(const paper of ['A4','A3']){
    state.meta.settings.printPaper=paper;
    const pages=makePrintPages();assert(pages&&pages.length>1&&pages.every(p=>p.centerGap===202&&p.W===pages[0].W&&p.H===pages[0].H&&p.elbowSpacing>=4),'40本の分岐・合流は全ページを必要幅だけ拡張 '+paper);
    for(const page of pages)inspect(page,false);
  }
  setState(densityFixture(10,5));
  assert(buildSvg('export').elbowSpacing>=4,'50本の画面・SVGは間隔確保');
  for(const paper of ['A4','A3']){
    state.meta.settings.printPaper=paper;let failure='';
    assert(makePrintPages(reason=>{failure=reason;})===null&&failure==='elbow','上限を超える印刷は中止 '+paper);
  }

  // 大きな帯の分割と参照番号は、矢印の形によらず同じ。
  const d=defaultState(),c=mkNode(0,'架空部'),r=mkNode(0,'架空部'),cs=mkNode(1,'課'),rs=mkNode(1,'課');
  r.originId=c.id;rs.originId=cs.id;c.children=[cs];r.children=[rs];d.current=[c];d.revised=[r];
  const source=mkTask('共通移管');source.details=[mkDetail('移管元')];
  for(let i=0;i<8;i++){
    const a=mkNode(2,'係'+i),b=mkNode(2,'係'+i);b.originId=a.id;cs.children.push(a);rs.children.push(b);
    for(let j=0;j<9;j++){const k=mkTask('定例'+i+'-'+j);a.tasks.push(k);b.tasks.push(cloneTask(k,true));}
    if(i===0)a.tasks.push(source);
    const t=mkTask('移管先'+i);t.details=[mkDetail('移管先')];b.tasks.push(t);
    d.links.push({id:'across'+i,fromType:'detail',fromId:source.details[0].id,toType:'detail',toId:t.details[0].id,color:''});
  }
  setState(d);state.meta.settings.alignLevel=2;
  for(const show of [true,false])for(const paper of ['A4','A3']){
    let previous=null;
    for(const style of styles){
      state.meta.settings.showDetails=show;state.meta.settings.printPaper=paper;state.meta.settings.arrowStyle=style;
      const pages=makePrintPages();assert(pages&&pages.length>1,'複数ページ '+style+' '+show+' '+paper);
      const pageOf=id=>pages.findIndex(p=>p.anchors.task[id]),projected=displayLinks(buildIndex());
      const mapping=projected.map(l=>[pageOf(l.fromId),pageOf(l.toId)]);
      assert(previous===null||JSON.stringify(mapping)===previous,'形によらず改ページ不変 '+style);previous=JSON.stringify(mapping);
      const across=projected.filter(l=>pageOf(l.fromId)!==pageOf(l.toId));
      assert(across.length>0&&across.every(l=>pages[pageOf(l.fromId)]?.svg.includes('#'+l.number)&&pages[pageOf(l.toId)]?.svg.includes('#'+l.number)),'参照番号両端 '+style+' '+show+' '+paper);
    }
  }
  return report;
}
function execute(html,sample,sticky){
  const stub={addEventListener(){},querySelector(){return stub;},querySelectorAll(){return [];},classList:{add(){},remove(){},toggle(){},contains(){return false;}},style:{},dataset:{},setAttribute(){},append(){},focus(){},select(){},getContext(){return {font:'',measureText(t){const fs=Number(this.font.match(/[\d.]+(?=px)/)?.[0]||12.5);return {width:[...String(t)].reduce((w,c)=>w+fs*(c.charCodeAt(0)>255?1:0.6),0)};}};}};
  const doc={querySelector(){return stub;},querySelectorAll(){return [];},createElement(){return stub;},createTextNode(){return stub;},addEventListener(){},body:stub};
  const cache=new Map(),storage={getItem(k){return cache.get(k)??null;},setItem(k,v){cache.set(k,v);},removeItem(k){cache.delete(k);}};
  const script=html.split('<script>')[1].split('</script>')[0];
  new Function(script);
  const code=script.split('/* ---------- 起動 ---------- */')[0];
  const run=new Function('document','location','localStorage','window','confirm','sample','sticky','CSS',code+'\nreturn ('+scenarios.toString()+')();');
  return run(doc,{pathname:'/test'},storage,{addEventListener(){}},()=>true,sample,sticky,{escape:s=>String(s)});
}
const html=read('org-transition-maker.html');
if(!html.includes('<button data-v="elbow">折れ線</button>'))throw Error('折れ線の選択肢がない');
const results=execute(html,JSON.parse(read('samples/sample-elbow-arrows.json')),JSON.parse(read('samples/sample-sticky-notes.json')));
for(const result of results)console.log('OK '+result);
console.log(results.length+'項目成功');
