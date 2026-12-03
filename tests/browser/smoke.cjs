// #68 配布HTMLを変更せず実ブラウザで主要操作を確認する。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');
const root = path.resolve(__dirname, '../..');
const out = path.join(root, 'artifacts');
const report = { head: process.env.EXPECTED_HEAD || null, checks: [], errors: [], network: [], csp: [], dialogs: [] };
const pass = name => { report.checks.push(name); console.log('PASS', name); };
async function main() {
  await fs.mkdir(out, { recursive: true });
  assert(process.env.BROWSER_BIN, 'BROWSER_BIN が必要');
  const browser = await chromium.launch({ executablePath: process.env.BROWSER_BIN, headless: true });
  let page;
  try {
    report.browser = browser.version();
    const context = await browser.newContext({ offline: true, viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    await context.addInitScript(() => {
      window.__ciCsp = [];
      addEventListener('securitypolicyviolation', e => window.__ciCsp.push(e.violatedDirective + ': ' + e.blockedURI));
    });
    await context.route(/^https?:/i, route => route.abort());
    context.on('request', req => { if (/^(https?|wss?):/i.test(req.url())) report.network.push(req.url()); });
    page = await context.newPage();
    page.on('websocket', ws => report.network.push(ws.url()));
    page.on('pageerror', e => report.errors.push(e.message));
    page.on('console', msg => { if (msg.type() === 'error') report.errors.push(msg.text()); });
    page.on('dialog', async d => {
      report.dialogs.push({ type: d.type(), message: d.message() });
      if (d.type() === 'confirm' && /コピーが残っています/.test(d.message())) await d.accept();
      else { report.errors.push('予期しないダイアログ: ' + d.message()); await d.dismiss(); }
    });
    page.setDefaultTimeout(15000);
    const click = s => page.locator(s).click();
    const value = () => page.locator('#titleInput').inputValue();
    const snapshot = () => page.evaluate(() => JSON.parse(JSON.stringify(state)));
    const menu = async (m, s) => { await click('[data-menu="' + m + '"]'); await click(s); };
    const snap = async name => {
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: path.join(out, name + '.png'), animations: 'disabled' });
    };
    const download = async (m, s, name) => {
      const [d] = await Promise.all([page.waitForEvent('download'), menu(m, s)]);
      await d.saveAs(path.join(out, name));
      assert.equal(await d.failure(), null);
      return fs.readFile(path.join(out, name));
    };
    const assertDiagram = async () => {
      await page.locator('#diagram').waitFor({ state: 'visible' });
      const b = await page.locator('#diagram').boundingBox();
      assert(b && b.width > 100 && b.height > 100);
      assert(await page.locator('#diagram text').count() > 0);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'ページ全体の横溢れ');
    };
    await page.goto(pathToFileURL(path.join(root, 'org-transition-maker.html')).href);
    await page.locator('#newProjectDlg[open]').waitFor();
    for (const id of ['welcomeTutorial', 'projectSample', 'projectBlank']) assert(await page.locator('#' + id).isVisible());
    await snap('01-welcome');
    await click('#welcomeTutorial');
    await page.locator('#tutorial').waitFor({ state: 'visible' });
    await snap('02-tutorial');
    await click('#tutorialNext');
    await click('#tutorialEnd');
    assert(!(await page.locator('#tutorial').isVisible()));
    await assertDiagram();
    await snap('03-sample-edit');
    pass('初回案内・チュートリアル・内蔵見本');
    const original = await value();
    await page.locator('#titleInput').fill('【架空】CI確認');
    await page.locator('#titleInput').press('Tab');
    assert.equal((await snapshot()).meta.title, '【架空】CI確認');
    await click('#btnUndo'); assert.equal(await value(), original);
    await click('#btnRedo'); assert.equal(await value(), '【架空】CI確認');
    pass('タイトル編集・Undo/Redo');
    const before = await snapshot();
    const source = before.current[0].children[0].children[0].tasks.find(t => t.text === '公印の管理');
    const target = before.revised[0].children[0].children[1].tasks[0];
    assert(source && target);
    await click('#btnLink');
    await click('#diagram .hitrow[data-id="' + source.id + '"]');
    await click('#diagram .hitrow[data-id="' + target.id + '"]');
    if (await page.locator('#btnLinkGo').isVisible()) await click('#btnLinkGo');
    await page.waitForFunction(({ from, to }) => state.links.some(l => l.fromId === from && l.toId === to), { from: source.id, to: target.id });
    const after = await snapshot();
    assert(after.links.length > before.links.length);
    await click('#btnUndo'); assert.deepEqual(await snapshot(), before);
    await click('#btnRedo'); assert.deepEqual(await snapshot(), after);
    pass('業務紐づけ・Undo/Redo');
    const json = await download('mFile', '#btnSave', 'sample-saved.json');
    assert.deepEqual(JSON.parse(json), after);
    await page.locator('#fileInput').setInputFiles(path.join(root, 'samples/sample-city-reorg.json'));
    await page.waitForFunction(() => document.querySelector('#titleInput').value.includes('サンプル市'));
    await assertDiagram();
    await snap('04-city-edit');
    await click('#segPreview');
    await assertDiagram();
    await snap('05-city-preview');
    await click('#segEdit');
    await page.locator('#fileInput').setInputFiles(path.join(out, 'sample-saved.json'));
    await page.waitForFunction(() => document.querySelector('#titleInput').value === '【架空】CI確認');
    assert.deepEqual(await snapshot(), after);
    pass('JSON保存・都市サンプル読込・プレビュー・再読込');
    const svg = (await download('mExport', '#btnSvg', 'sample.svg')).toString('utf8');
    assert(svg.includes('<svg') && svg.includes('公印の管理'));
    assert(!/data-kind=|context-add|linkhit|tutorial-target/.test(svg));
    const png = await download('mExport', '#btnPng', 'sample.png');
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert(png.readUInt32BE(16) > 100 && png.readUInt32BE(20) > 100);
    report.pngSize = [png.readUInt32BE(16), png.readUInt32BE(20)];
    assert.deepEqual(await snapshot(), after);
    pass('PNG/SVG実ダウンロード・保存状態不変');

    // #71・#73: 架空データで実ブラウザの詳細描画と保存・再読込を確認する。
    const detailCase = await page.evaluate(() => {
      const s=defaultState();
      const add=(side,name)=>{
        const d=mkNode(0,name+'部'),sec=mkNode(1,name+'課'),team=mkNode(2,name+'係');
        sec.children.push(team);d.children.push(sec);s[side].push(d);return team;
      };
      const c=add('current','現行架空'),r=add('revised','改正後架空');
      const p=mkTask('CI詳細移管');p.details=[mkDetail('CI受付'),mkDetail('CI保存')];c.tasks.push(p);
      s.meta.title='【架空】詳細移管CI';
      setState(s);renderAll();
      performLink({type:'detail',id:p.details[0].id},'team',r.id);
      const q=r.tasks[0];
      return {sourceTeam:c.id,team:r.id,parent:q.id,detail:q.details[0].id};
    });
    const detailBefore=await snapshot();
    const detailJson=await download('mFile','#btnSave','detail-saved.json');
    assert.deepEqual(JSON.parse(detailJson),detailBefore);
    await page.evaluate(()=>{setState(defaultState());renderAll();});
    assert.equal(await page.evaluate(id=>buildIndex().has(id),detailCase.parent),false);
    await page.locator('#fileInput').setInputFiles(path.join(out,'detail-saved.json'));
    await page.waitForFunction(id=>buildIndex().get(id)?.task.autoDetailParent===true,detailCase.parent);
    assert.deepEqual(await snapshot(),detailBefore);
    await page.evaluate(({detail})=>{removeTasks([detail]);commit();},detailCase);
    assert.equal(await page.evaluate(id=>buildIndex().has(id),detailCase.parent),false);
    assert.equal(await page.locator('#diagram .hitrow[data-id="'+detailCase.parent+'"]').count(),0);
    await click('#btnUndo');assert.deepEqual(await snapshot(),detailBefore);
    await click('#btnRedo');assert.equal(await page.evaluate(id=>buildIndex().has(id),detailCase.parent),false);
    await click('#btnUndo');
    await page.evaluate(({sourceTeam,team,detail})=>{
      renameValue(detail,'CI受付（改正後）');
      performLink({type:'team',id:sourceTeam},'team',team);
    },detailCase);
    const detailResult=await page.evaluate(({parent,detail,team})=>{
      const I=buildIndex(),q=I.get(parent).task;
      return {parents:I.get(team).node.tasks.length,ids:q.details.map(v=>v.id),kept:q.details[0].id===detail,checks:runChecks()};
    },detailCase);
    assert.equal(detailResult.parents,1);
    assert.equal(detailResult.ids.length,2);
    assert(detailResult.kept);
    assert.deepEqual(detailResult.checks,{leaks:[],orphans:[]});
    for(const id of detailResult.ids)assert.equal(await page.locator('#diagram .hitrow[data-id="'+id+'"]').count(),1);
    await snap('07-detail-transfer');
    const detailSvg=(await download('mExport','#btnSvg','detail.svg')).toString('utf8');
    assert(detailSvg.includes('CI受付（改正後）')&&detailSvg.includes('CI保存'));
    const detailPng=await download('mExport','#btnPng','detail.png');
    assert.equal(detailPng.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    pass('詳細移管・自動生成親削除・保存再読込・Undo/Redo・係単位再利用・SVG/PNG');
    await page.setViewportSize({ width: 1024, height: 768 });
    await assertDiagram();
    await snap('06-narrow');
    pass('狭幅・ページ全体の横溢れなし');
    report.csp = await page.evaluate(() => window.__ciCsp || []);
    assert.deepEqual(report.errors, [], 'ブラウザエラー');
    assert.deepEqual(report.network, [], '外部通信の試行');
    assert.deepEqual(report.csp, [], 'CSP違反');
    pass('外部通信・CSP違反・例外なし');
  } catch (err) {
    report.failure = String(err.stack || err);
    if (page) await page.screenshot({ path: path.join(out, 'failure.png') }).catch(() => {});
    throw err;
  } finally {
    if (page) report.csp = await page.evaluate(() => window.__ciCsp || []).catch(() => ['CSP記録取得失敗']);
    await browser.close();
    await fs.writeFile(path.join(out, 'browser-result.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report));
  }
}
main().catch(err => { console.error(err); process.exitCode = 1; });
