'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const {parseTap,parseRelease,parseBrowser,assess,evidence,verifyLight,finalState,releaseLines,stages}=require('./ci/verification-report.cjs');
const head='a'.repeat(40),tap='TAP version 13\nok 1 - example\n1..1\n# tests 1\n# suites 0\n# pass 1\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n# duration_ms 1.2\n';
const browser={head,browser:'123.0.0',checks:['外部通信・CSP違反・例外なし'],errors:[],network:[],csp:[],dialogs:[]};
const out=Object.fromEntries(stages.map(k=>[k,'success']));
const proof={unit:{state:'valid',value:parseTap(tap)},release:{state:'valid',value:{groups:3}},browser:{state:'valid',value:parseBrowser(browser,head)}};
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
test('PowerShell実PASS契約',()=>{assert.equal(parseRelease(releaseLines.join('\n')).groups,3);assert.throws(()=>parseRelease(releaseLines.slice(0,2).join('\n')));assert.throws(()=>parseRelease([...releaseLines,releaseLines[0]].join('\n')));});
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
