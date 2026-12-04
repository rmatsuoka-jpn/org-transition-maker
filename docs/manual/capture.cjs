// #78 マニュアル専用の実画面取得。配布HTMLは変更しない。
// 開発用playwright-coreとChromeを使用。外部AIには接続しない。
'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('../../tests/browser/node_modules/playwright-core');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'artifacts');
(async()=>{
 await fs.mkdir(out,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.BROWSER_BIN,headless:true});
 const ctx=await browser.newContext({offline:true,viewport:{width:1440,height:900},acceptDownloads:true});
 await ctx.route(/^https?:/i,r=>r.abort());
 const page=await ctx.newPage();page.setDefaultTimeout(10000);
 const snap=async n=>{await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:path.join(out,n+'.png'),animations:'disabled'});};
 const click=s=>page.locator(s).click();
 const rect=(kind,id)=>page.locator('#diagram rect[data-kind="'+kind+'"][data-id="'+id+'"]:not(.hitpad)');
 const pt=async l=>{const b=await l.boundingBox();assert(b);return{x:b.x+b.width/2,y:b.y+b.height/2}};
 const drag=async (a,b,n)=>{let p=await pt(a),q=await pt(b);await page.mouse.move(p.x,p.y);await page.mouse.down();await page.mouse.move(q.x,q.y,{steps:15});await snap(n);await page.mouse.up();};
 const choose=async id=>{const l=page.locator('#actionChoices [data-choice="'+id+'"]');if(await l.isVisible())await l.click();};
 const csv=await fs.readFile(path.join(root,'samples/manual/current.csv'),'utf8');
 try{
  await page.goto(pathToFileURL(path.join(root,'org-transition-maker.html')).href);
  await click('#projectBlank');
  await click('#guideAiPrompt');
  await page.locator('#impCopyPrompt').scrollIntoViewIfNeeded();await snap('manual-ai-copy');
  await click('#impCancel');
  await page.evaluate(()=>openImport(false,'current'));
  await page.locator('#impText').fill(csv);
  await page.locator('#impTree').scrollIntoViewIfNeeded();await snap('manual-current-preview');
  await page.locator('#impTree').screenshot({path:path.join(out,'manual-current-tree.png')});
  await click('#impRun');await choose('confirm');await page.waitForFunction(()=>state.current.length===2);await snap('manual-current');
  await click('#btnCopy');await choose('confirm');await page.waitForFunction(()=>state.revised.length===2);await snap('manual-copy');
  const ids=await page.evaluate(()=>{
   const I=buildIndex(),get=(side,name)=>[...I.values()].find(x=>x.side===side&&(x.node?.name===name||x.task?.text===name));
   const contract=get('revised','契約管財課').node;contract.prevName=contract.name;contract.name='契約課';contract.status='renamed';
   const d=mkNode(0,'DX推進部','new'),c=mkNode(1,'デジタル推進課','new'),t=mkNode(2,'DX推進係','new');d.children=[c];c.children=[t];t.tasks=[mkTask('業務のデジタル化推進','new')];state.revised.push(d);commit();setZoom(.45);
   return {a:get('current','物品の調達').task.id,b:get('current','職員研修').task.id,team:get('current','情報政策係').node.id,old:get('revised','情報政策係').node.id,office:get('revised','総務係').node.id,plan:get('revised','企画係').node.id,dx:t.id};
  });
  await snap('manual-before-transfer');
  await drag(rect('task',ids.a),rect('node',ids.office),'manual-drag');
  if(await page.locator('#actionDlg[open]').isVisible()){await snap('manual-leftover');await choose('delete');}
  await drag(rect('task',ids.b),rect('node',ids.plan),'manual-drag-training');await choose('delete');
  await drag(rect('node',ids.team),rect('node',ids.dx),'manual-drag-team');
  if(await page.locator('#actionDlg[open]').isVisible()){await snap('manual-team-choice');await choose('team');}
  await choose('delete');
  // 元の改正後側の情報政策係は空になったことを確認してから削除。
  const result=await page.evaluate(({old})=>{const x=buildIndex().get(old);if(x&&x.node.tasks.length===0)deleteNode(x,true);return runChecks();},ids);
  await snap('manual-completed-edit');assert.deepEqual(result,{leaks:[],orphans:[]});
  await click('[data-menu="mFile"]');await snap('manual-file-menu');
  let [dl]=await Promise.all([page.waitForEvent('download'),click('#btnSave')]);await dl.saveAs(path.join(out,'manual-completed.json'));
  await click('#segPreview');await snap('manual-completed-preview');
  await click('[data-menu="mExport"]');await snap('manual-output-menu');
  [dl]=await Promise.all([page.waitForEvent('download'),click('#btnPng')]);await dl.saveAs(path.join(out,'manual-completed.png'));
 }catch(e){await snap('manual-capture-error');throw e}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
