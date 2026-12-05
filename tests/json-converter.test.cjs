const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const html=read('org-transition-json-converter.html'),main=read('org-transition-maker.html');
const js=html.match(/<script>([\s\S]*?)<\/script>/)[1].split('const $=id=>')[0];
const ctx=vm.createContext({crypto:require('node:crypto').webcrypto});vm.runInContext(js,ctx);
const plan=s=>ctx.planConversion(JSON.stringify(s));
const org=(id,children=[],skip=false,name=id)=>({id,name,status:'normal',prevName:'',note:'',skip,children});
const team=(id,tasks=[],skip=false,name=id)=>{const n=org(id,[],skip,name);delete n.children;n.tasks=tasks;return n;};
const task=id=>({id,text:id,status:'normal',details:[]});
const fixture=()=>({schemaVersion:6,meta:{title:'架空',headers:['部名','課名','係名','業務'],settings:{diagramSize:'medium',diagramWidths:[112,130,130,236],autoTaskWidth:false,centerGap:170,arrowStyle:'curve',showLegend:true,showCounts:true,onlyChanged:false,hidden:[],alignLevel:1,collapseUnchanged:false,omitUnchangedTasks:false,showDetails:true,printPaper:'A4',includeNotes:false}},current:[org('a',[org('b',[team('c',[task('d')])])])],revised:[org('e',[org('f',[team('g',[task('h')])])])],links:[{id:'l',fromType:'team',fromId:'c',toType:'team',toId:'g',color:'#123456'}],notes:[{id:'n',targetId:'d',text:'<img src=x>',color:'yellow'}]});
test('本体の検証契約の転記が一致',()=>{
 for(const [a,b] of [['const INPUT_LIMITS=','function parseSavedJson'],['function schema7Record(','function schema7HasOmittedL2('],['function schema7Active(','function schema7PruneRelations(']]){
   const i=main.indexOf(a),j=main.indexOf(b,i+1);assert.ok(i>=0&&j>i);assert.ok(js.includes(main.slice(i,j).trimEnd()));
 }
});
test('通常変換・原本不変・参照と設定保持',()=>{
 const s=fixture(),before=JSON.stringify(s),p=plan(s),n=JSON.parse(p.json);
 assert.equal(JSON.stringify(s),before);assert.equal(n.schemaVersion,7);assert.match(n.diagramId,/^[0-9a-f]{32}$/);
 assert.deepEqual(n.links,[{id:'l',fromId:'c',toId:'g',relation:'coverage',color:'#123456'}]);
 assert.deepEqual(n.notes,s.notes);assert.equal(n.current[0].children[0].children[0].children[0].id,'d');
 assert.deepEqual(n.meta.headers,['局',...s.meta.headers,'詳細']);assert.equal(n.meta.settings.alignLevel,3);
});
test('skip解消・名称付き候補・参照付き拒否',()=>{
 const s=fixture();s.links=[];const b=s.current[0].children[0],c=b.children[0];
 b.name='';b.skip=true;c.name='';c.skip=true;
 let p=plan(s),n=JSON.parse(p.json);assert.equal(p.removed.length,2);assert.equal(n.current[0].children[0].id,'d');
 c.name='実在確認';p=plan(s);assert.equal(p.named.length,1);
 c.name='';s.notes.push({id:'n2',targetId:'c',text:'参照',color:'blue'});assert.throws(()=>plan(s),/無名skip/);
});
test('不正入力を拒否',()=>{
 const changes=[s=>s.schemaVersion=7,s=>s.current[0].unknown=true,s=>s.current[0].id='e',s=>s.links[0].toId='missing',s=>s.current[0].status='abolished',s=>s.revised[0].originId='missing',s=>s.meta.settings.hidden=['c'],s=>s.notes[0].text='x'.repeat(16385)];
 for(const change of changes){const s=fixture();change(s);assert.throws(()=>plan(s));}assert.throws(()=>ctx.planConversion('{'));
});

test('旧包括の表現不能な状態・参照付きskipを拒否',()=>{
 const s=fixture();s.links[0].toId='h';s.links[0].toType='task';s.revised[0].children[0].children[0].tasks[0].status='new';assert.throws(()=>plan(s));
 const v=fixture();const t=v.current[0].children[0].children[0];t.skip=true;t.name='';assert.throws(()=>plan(v),/無名skip/);
 const w=fixture();w.links=[];const q=w.current[0].children[0];q.skip=true;q.name='';w.revised[0].children[0].originId=q.id;assert.throws(()=>plan(w),/無名skip/);
 assert.throws(()=>ctx.planConversion(' '.repeat(32*1024*1024+1)),/容量/);
});

test('省略の兄弟順・空組織・名称付き参照・件数境界',()=>{
 const s=fixture(),parent=s.current[0],skipped=org('sk',[team('skt',[task('skw')],true,'')],true,'');
 parent.children.splice(0,0,skipped);parent.children.push(org('emptySkip',[],true,''));
 const p=plan(s),n=JSON.parse(p.json);assert.deepEqual(n.current[0].children.map(x=>x.id),['skw','b']);assert.equal(p.removed.length,3);
 const t=fixture();t.current[0].children[0].children[0].skip=true;
 const v=plan(t),out=JSON.parse(v.json);assert.equal(v.named.length,1);assert.equal(out.links[0].fromId,'c');assert.equal(out.current[0].children[0].children[0].id,'c');
 const max=fixture();max.current[0].children[0].children[0].tasks=Array.from({length:100001},(_,i)=>task('limit_'+i));
 assert.throws(()=>plan(max),/件数/);
 const total=fixture();total.current[0].children[0].children[0].tasks=Array.from({length:99996},(_,i)=>task('limit_'+i));
 assert.throws(()=>plan(total),/件数/);
});
