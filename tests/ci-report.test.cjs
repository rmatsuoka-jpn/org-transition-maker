'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {execFileSync,spawnSync}=require('node:child_process'),{createHash}=require('node:crypto');
const {parseTap,parseRelease,parseBrowser,assess,evidence,verifyLight,finalState,releaseLines,stages}=require('./ci/verification-report.cjs');
const head='a'.repeat(40),tap='TAP version 13\nok 1 - example\n1..1\n# tests 1\n# suites 0\n# pass 1\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n# duration_ms 1.2\n';
const browser={head,browser:'123.0.0',checks:['外部通信・CSP違反・例外なし'],errors:[],network:[],csp:[],dialogs:[]};
const out=Object.fromEntries(stages.map(k=>[k,'success']));
const proof={unit:{state:'valid',value:parseTap(tap)},release:{state:'valid',value:{groups:releaseLines.length}},browser:{state:'valid',value:parseBrowser(browser,head)}};
test('実Node TAPの階層planとtestsを区別',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ci-tap-'));
  try{const file=path.join(dir,'nested.test.cjs');fs.writeFileSync(file,"const {test}=require('node:test'); test('parent',async t=>{await t.test('child',()=>{});});\n");const env={...process.env};delete env.NODE_TEST_CONTEXT;const p=parseTap(execFileSync(process.execPath,['--test','--test-reporter=tap',file],{encoding:'utf8',env}));assert.equal(p.topLevel,1);assert.equal(p.tests,2);}finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('TAP 末尾・件数・重複・途中・偽集計拒否',()=>{assert.equal(parseTap(tap).pass,1);for(const s of [tap.replace('# pass 1','# pass 2'),tap.replace('# fail 0\n',''),tap.replace('ok 1','ok 2'),tap.replace('1..1','1..2'),tap.replace('# tests 1','# tests 1\n# tests 1'),tap+'# tests 1\n',tap.replace('# pass 1','    # pass 1')])assert.throws(()=>parseTap(s));});
test('複数ファイルの実出力番号混在を受理し集計重複は拒否',()=>{
  // run 47992055137のNode v24出力: 個別通番とファイル番号が混在。
  const mixed='TAP version 13\nok 1 - first\nok 2 - second\nok 2 - tests/elbow-arrows.test.cjs\nok 4 - fourth\nok 4 - tests/sticky-notes.test.cjs\n1..5\n# tests 5\n# suites 0\n# pass 5\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n# duration_ms 9\n';
  assert.equal(parseTap(mixed).tests,5);
  assert.throws(()=>parseTap(mixed.replace('ok 4 - tests/sticky-notes.test.cjs','ok 2 - tests/elbow-arrows.test.cjs')));
  assert.throws(()=>parseTap(mixed.replace('# tests 5','# tests 4').replace('# pass 5','# pass 4')));
});
test('PowerShell実PASS契約',()=>{assert.equal(parseRelease(releaseLines.join('\n')).groups,releaseLines.length);assert.throws(()=>parseRelease(releaseLines.slice(0,2).join('\n')));assert.throws(()=>parseRelease([...releaseLines,releaseLines[0]].join('\n')));});
test('ブラウザ欠測・不正・finally異常を区別',()=>{assert.equal(parseBrowser(browser,head).complete,true);assert.throws(()=>parseBrowser({...browser,head:'b'.repeat(40)},head));assert.throws(()=>parseBrowser({...browser,dialogs:null},head));assert.equal(parseBrowser({...browser,csp:['取得失敗']},head).csp,1);assert.equal(parseBrowser({...browser,checks:[]},head).complete,false);});
test('全outcome・証跡・件数・HEADが必要',()=>{
  assert.equal(assess(out,proof,true,[]),true);
  for(const k of stages)for(const v of ['skipped','failure','cancelled','unknown'])assert.equal(assess({...out,[k]:v},proof,true,[]),false);
  assert.equal(assess(out,proof,false,[]),false);assert.equal(assess(out,proof,true,['sample.png']),false);assert.equal(assess(out,{...proof,unit:{state:'missing',value:null}},true,[]),false);
  for(const k of ['skipped','todo','cancelled','fail'])assert.equal(assess(out,{...proof,unit:{state:'valid',value:{...proof.unit.value,[k]:1}}},true,[]),false);
  for(const k of ['errors','network','csp','dialogs','failure'])assert.equal(assess(out,{...proof,browser:{state:'valid',value:{...proof.browser.value,[k]:1}}},true,[]),false);
});
test('詳細欠落・破損・リンクと軽量余分ファイル・ハッシュ不一致',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ci-evidence-'));
  try{assert.throws(()=>evidence(dir,'sample.png'));fs.writeFileSync(path.join(dir,'sample.png'),'not PNG');assert.throws(()=>evidence(dir,'sample.png'));fs.writeFileSync(path.join(dir,'real.json'),'{"schemaVersion":7}');fs.symlinkSync(path.join(dir,'real.json'),path.join(dir,'sample-saved.json'));assert.throws(()=>evidence(dir,'sample-saved.json'));fs.rmSync(dir,{recursive:true});fs.mkdirSync(dir);
    const names=['org-transition-maker.html','sample-city-reorg.json','verification-summary.json','README.txt'];for(const n of names)fs.writeFileSync(path.join(dir,n),n);
    fs.writeFileSync(path.join(dir,'SHA256SUMS.txt'),names.map(n=>createHash('sha256').update(n).digest('hex')+'  '+n+'\n').join(''));verifyLight(dir);
    fs.writeFileSync(path.join(dir,'README.txt'),'changed');assert.throws(()=>verifyLight(dir));fs.writeFileSync(path.join(dir,'README.txt'),'README.txt');fs.writeFileSync(path.join(dir,'extra'),'x');assert.throws(()=>verifyLight(dir));
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('報告・詳細・軽量失敗とID不一致、旧attemptを拒否',()=>{
  const repo='rmatsuoka-jpn/org-transition-maker',run='123',prefix='https://github.com/'+repo+'/actions/runs/'+run+'/artifacts/';
  const e={GITHUB_REPOSITORY:repo,GITHUB_RUN_ID:run,GITHUB_RUN_ATTEMPT:'2',EXPECTED_HEAD:head,REPORT_OUT:'success',DETAIL_OUT:'success',PREPARE_OUT:'success',DEVELOPMENT_OUT:'success',DETAIL_ID:'10',DETAIL_URL:prefix+'10',DEVELOPMENT_ID:'11',DEVELOPMENT_URL:prefix+'11'};
  const r={schemaVersion:1,verification:'candidate',report:'generated',stages:out,evidence:proof,invalidOrMissing:[],metadata:{expected:head,actual:head,repo,run,attempt:'2',event:'pull_request',pr:'149',runnerOS:'Linux',runnerArch:'X64',node:'v24',npm:'11'}};
  assert.equal(finalState(e,r).ready,true);for(const k of ['REPORT','DETAIL','PREPARE','DEVELOPMENT'])for(const v of ['failure','skipped','cancelled',''])assert.equal(finalState({...e,[k+'_OUT']:v},r).ready,false);
  assert.equal(finalState({...e,DETAIL_ID:''},r).ready,false);assert.equal(finalState({...e,DEVELOPMENT_URL:prefix+'10'},r).ready,false);assert.equal(finalState({...e,GITHUB_RUN_ATTEMPT:'3'},r).ready,false);assert.equal(finalState(e,null).ready,false);
});

test('P2-01 階層のない過大集計と診断内の偽結果行を拒否',()=>{
  const inflated=tap.replace('# tests 1','# tests 2').replace('# pass 1','# pass 2');
  assert.throws(()=>parseTap(inflated));
  const diagnostic=inflated.replace('1..1\n','  ---\n  message: |\n    ok 1 - fake\n  ...\n1..1\n');
  assert.throws(()=>parseTap(diagnostic));
  assert.throws(()=>parseTap(tap.replace('# suites 0','# suites 1')));
});
test('実Node TAPの入れ子suiteと複数階層の件数',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ci-suite-'));
  try{
    const file=path.join(dir,'suite.test.cjs');
    fs.writeFileSync(file,"const {test,describe,it}=require('node:test');test('parent',async t=>{await t.test('child',async c=>{await c.test('grandchild',()=>{});});});describe('suite',()=>{it('one',()=>{});describe('nested',()=>it('two',()=>{}));});");
    const env={...process.env};delete env.NODE_TEST_CONTEXT;
    const log=execFileSync(process.execPath,['--test','--test-reporter=tap',file],{encoding:'utf8',env});
    const p=parseTap(log);assert.equal(p.tests,5);assert.equal(p.suites,2);assert.equal(p.topLevel,2);
    assert.throws(()=>parseTap(log.replace('# tests 5','# tests 6').replace('# pass 5','# pass 6')));
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('実CLI: 成功outcomeでも代表証跡欠落を拒否し、Summary書込み不能は非ゼロ終了',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ci-cli-')), script=path.resolve(__dirname,'ci/verification-report.cjs');
  try{
    const git=(...args)=>execFileSync('git',args,{cwd:dir,encoding:'utf8',stdio:['ignore','pipe','pipe']});
    git('init','-q');git('-c','user.name=CI fixture','-c','user.email=fixture@example.invalid','commit','--allow-empty','-qm','fixture');
    const sha=git('rev-parse','HEAD').trim(), artifacts=path.join(dir,'artifacts');fs.mkdirSync(artifacts);
    const put=(n,b)=>fs.writeFileSync(path.join(artifacts,n),b);
    put('unit-test.txt',tap);put('release-assets.txt',releaseLines.join('\n')+'\n');
    put('browser-result.json',JSON.stringify({...browser,head:sha}));
    const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64');
    for(const n of ['01-welcome.png','03-sample-edit.png','04-city-edit.png','05-city-preview.png'])put(n,png);
    put('sample-saved.json','{"schemaVersion":7}');put('sample.svg','<svg></svg>');put('134-result.json','{"count":1,"from":"a","to":"b","paths":["p"],"summary":[{}]}');put('134-print.pdf','%PDF-1.4\n%%EOF\n');
    const repo='rmatsuoka-jpn/org-transition-maker',run='123',prefix='https://github.com/'+repo+'/actions/runs/'+run+'/artifacts/';
    const env={...process.env,EXPECTED_HEAD:sha,GITHUB_EVENT_NAME:'pull_request',GITHUB_REPOSITORY:repo,GITHUB_RUN_ID:run,GITHUB_RUN_ATTEMPT:'1',PR_NUMBER:'149',RUNNER_OS:'Linux',RUNNER_ARCH:'X64',GITHUB_OUTPUT:path.join(dir,'output'),GITHUB_STEP_SUMMARY:path.join(dir,'summary'),...Object.fromEntries(stages.map(k=>['OUT_'+k.toUpperCase(),'success'])),DETAIL_ID:'10',DETAIL_URL:prefix+'10',DEVELOPMENT_ID:'11',DEVELOPMENT_URL:prefix+'11',REPORT_OUT:'success',DETAIL_OUT:'success',PREPARE_OUT:'success',DEVELOPMENT_OUT:'success'};
    delete env.NODE_TEST_CONTEXT;
    const cli=(cmd,e=env)=>spawnSync(process.execPath,[script,cmd],{cwd:dir,env:e,encoding:'utf8'});
    const summaryPath=path.join(artifacts,'verification-summary.json');
    assert.equal(cli('report').status,1);let r=JSON.parse(fs.readFileSync(summaryPath,'utf8'));
    assert.equal(r.verification,'not-passed');assert.equal(r.report,'evidence-error');assert.deepEqual(r.invalidOrMissing,['sample.png']);assert.equal(fs.readFileSync(env.GITHUB_OUTPUT,'utf8'),'candidate=false\n');
    assert.equal(cli('prepare').status,1);assert(!fs.existsSync(path.join(dir,'development-artifact')));assert(fs.existsSync(path.join(artifacts,'unit-test.txt')));
    fs.unlinkSync(summaryPath);put('sample.png',png);
    assert.equal(cli('report').status,0);r=JSON.parse(fs.readFileSync(summaryPath,'utf8'));assert.equal(r.verification,'candidate');
    assert.equal(cli('summary').status,0);assert.match(fs.readFileSync(env.GITHUB_STEP_SUMMARY,'utf8'),/証跡生成まで成功候補/);
    assert.equal(cli('summary',{...env,GITHUB_STEP_SUMMARY:dir}).status,1);assert(fs.existsSync(summaryPath));
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
