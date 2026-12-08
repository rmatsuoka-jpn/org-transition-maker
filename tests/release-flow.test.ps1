# Run the real release.ps1 entry and flow against a local Git repository and
# in-process gh/curl doubles. No real GitHub writes, tags, or release are made.
$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot '../scripts/release-contract.ps1')
function Reject([scriptblock]$Action) {
    $ok=$false
    try { & $Action | Out-Null } catch { $ok=$true }
    if(!$ok) { throw 'Expected CLI rejection.' }
}
$fixture=Join-Path ([IO.Path]::GetTempPath()) ('otm-flow-test-'+[guid]::NewGuid().ToString('N'))
$envNames=@('GITHUB_REPOSITORY','GITHUB_EVENT_NAME','GITHUB_EVENT_PATH','GITHUB_REF','GITHUB_SHA','GITHUB_RUN_ID','GITHUB_RUN_ATTEMPT','GITHUB_OUTPUT','GH_TOKEN')
$oldEnv=@{}
foreach($k in $envNames){$oldEnv[$k]=[Environment]::GetEnvironmentVariable($k)}
$script:realGit=(Get-Command git -CommandType Application | Select-Object -First 1).Source
$script:stubRepo='rmatsuoka-jpn/org-transition-maker'
try {
    $script:localRepo=Join-Path $fixture 'repo'
    New-Item -ItemType Directory -Path (Join-Path $script:localRepo 'docs/manual') -Force | Out-Null
    Invoke-ReleaseGit $script:localRepo @('init','-q') | Out-Null
    Invoke-ReleaseGit $script:localRepo @('config','user.name','fixture') | Out-Null
    Invoke-ReleaseGit $script:localRepo @('config','user.email','fixture@example.invalid') | Out-Null
    Set-Content -LiteralPath (Join-Path $script:localRepo 'org-transition-maker.html') -Value @('Version 2.0.2',"const APP_VERSION = '2.0.2';",'const SCHEMA_VERSION = 7;',"<meta content=""default-src 'none'; connect-src 'none'"">")
    $pdf=Join-Path $script:localRepo 'docs/manual/manual-v200.pdf'
    Set-Content -LiteralPath $pdf -Value '%PDF-fixture'
    $plan=@{version='2.0.2';schema=7;manualPath='docs/manual/manual-v200.pdf';manualVersion='2.0.0';manualSha256=(Get-FileHash -LiteralPath $pdf -Algorithm SHA256).Hash.ToLowerInvariant();flowContract=2;managementIssue=999;manualReason='unchanged';manualApproval='fixture'}
    Set-Content -LiteralPath (Join-Path $script:localRepo 'docs/release-plan.json') -Value ($plan | ConvertTo-Json -Compress)
    Set-Content -LiteralPath (Join-Path $script:localRepo 'CHANGELOG.md') -Value @('## v2.0.2','fixture change')
    Invoke-ReleaseGit $script:localRepo @('add','.') | Out-Null
    Invoke-ReleaseGit $script:localRepo @('commit','-qm','fixture') | Out-Null
    $script:sha=(Invoke-ReleaseGit $script:localRepo @('rev-parse','HEAD') | Out-String).Trim()
    $blob=(Invoke-ReleaseGit $script:localRepo @('rev-parse','HEAD:docs/release-plan.json') | Out-String).Trim()
    $now=[DateTimeOffset]::UtcNow
    function NewComment($Record,[long]$Id,$Time,[string]$Marker='OTM-RELEASE-APPROVAL'){
        $date=$Time.ToString('o')
        return @{id=$Id;user=@{id=235097729};created_at=$date;updated_at=$date;body=($Marker+[char]10+($Record | ConvertTo-Json -Depth 40 -Compress))}
    }
    $rec=@{type='PREPARE_APPROVED';repo=$script:stubRepo;issue=999;tag='v2.0.2';commit=$script:sha;planBlob=$blob;approvalText='fixture';approvalSource='ai-transcription';recordedBy='rmatsuoka-jpn';approvalTime=$now.AddMinutes(-40).ToString('o');scope='prepare';immutableConfirmed=$true}
    $prepare=NewComment $rec 1 ($now.AddMinutes(-30))
    $script:state=@{comments=@($prepare);release=$null;writes=0;bytes=@{};tag=$false;failedRun=$false;badDownload=$false;artifact=$null;zip=$null}
    $script:runs=@{
        '100'=@{id=100;run_number=1;run_attempt=1;head_sha=$script:sha;head_branch='main';path='.github/workflows/verify.yml';event='push';status='completed';conclusion='success'};
        '101'=@{id=101;run_number=1;run_attempt=1;head_sha=$script:sha;head_branch='main';path='.github/workflows/pages.yml';event='push';status='completed';conclusion='success'};
        '500'=@{id=500;run_number=2;run_attempt=1;head_sha=$script:sha;head_branch='main';path='.github/workflows/release.yml';event='workflow_dispatch';status='completed';conclusion='success';created_at=$now.AddMinutes(-20).ToString('o');updated_at=$now.AddMinutes(-15).ToString('o')}
    }
    # Network doubles reject every unexpected route or method. Git fetch is local-only.
    function git {
        if($args -contains 'fetch'){
            if($args[-1] -cne $script:sha) { throw 'Unexpected fixture fetch.' }
            $global:LASTEXITCODE=0
            return
        }
        & $script:realGit @args
        $global:LASTEXITCODE=$LASTEXITCODE
    }
    function gh {
        $global:LASTEXITCODE=0
        if($args[0] -cne 'api') { throw 'Unexpected gh command.' }
        if($args -contains '--method'){
            if($args[2] -cne 'POST' -or $args[3] -cne "repos/$script:stubRepo/releases" -or $script:state.release) { throw 'Forbidden fixture mutation.' }
            $p=Get-Content -LiteralPath $args[-1] -Raw | ConvertFrom-Json -AsHashtable
            if($p.draft -ne $true -or $p.prerelease -ne $false -or $p.target_commitish -cne $script:sha) { throw 'Unsafe create body.' }
            $script:state.writes++
            $script:state.release=@{id=42;tag_name=$p.tag_name;target_commitish=$p.target_commitish;name=$p.name;body=$p.body;draft=$true;prerelease=$false;immutable=$false;assets=@()}
            return (ConvertTo-Json -InputObject $script:state.release -Depth 40 -Compress)
        }
        $path=[string]$args[-1]
        $prefix="repos/$script:stubRepo/"
        if(!$path.StartsWith($prefix)) { throw 'Unexpected fixture API.' }
        $path=$path.Substring($prefix.Length)
        $data=switch -Regex ($path) {
            '^branches/main$' { @{commit=@{sha=$script:sha}};break }
            '^issues/999$' { @{number=999};break }
            '^issues/999/comments\?' { ,(,@($script:state.comments));break }
            '^releases\?' { if($script:state.release){,(,@($script:state.release))}else{,(,@())};break }
            '^releases/42$' { if(!$script:state.release){throw 'Missing fixture release.'};$script:state.release;break }
            '^releases/42/assets\?' { ,(,@($script:state.release.assets));break }
            '^git/matching-refs/tags/v2\.0\.2$' { if($script:state.tag){,@(@{ref='refs/tags/v2.0.2';object=@{type='commit';sha=$script:sha}})}else{,@()};break }
            '^actions/workflows/(verify|pages)\.yml/runs\?' {
                $id=if($Matches[1] -ceq 'verify'){'100'}else{'101'}
                $run=$script:runs[$id].Clone()
                if($script:state.failedRun){$run.conclusion='failure'}
                ,@(@{workflow_runs=@($run)})
                break
            }
            '^actions/runs/([0-9]+)(/attempts/1)?$' { $script:runs[$Matches[1]];break }
            '^actions/artifacts/600$' { $script:state.artifact;break }
            default { throw "Unexpected fixture API route: $path" }
        }
        ConvertTo-Json -InputObject $data -Depth 50 -Compress
    }
    function curl {
        $global:LASTEXITCODE=0
        $url=[string]$args[-1]
        if($args -contains '--request'){
            if($args[$args.IndexOf('--request')+1] -cne 'POST' -or $url -cnotmatch '^https://uploads\.github\.com/repos/rmatsuoka-jpn/org-transition-maker/releases/42/assets\?name=(org-transition-maker\.html|manual\.pdf)$' -or !$script:state.release.draft){throw 'Forbidden fixture upload.'}
            $name=$Matches[1]
            if($script:state.bytes.ContainsKey($name)){throw 'Duplicate fixture upload.'}
            $file=$args[$args.IndexOf('--data-binary')+1].Substring(1)
            $bytes=[IO.File]::ReadAllBytes($file)
            $asset=@{id=(201+$script:state.bytes.Count);name=$name;state='uploaded';size=$bytes.Length;digest=('sha256:'+[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($bytes)).ToLowerInvariant())}
            $script:state.bytes[$name]=$bytes
            $script:state.release.assets+=@($asset)
            $script:state.writes++
            return (ConvertTo-Json -InputObject $asset -Compress)
        }
        $out=$args[$args.IndexOf('--output')+1]
        if($url -cmatch '^https://rmatsuoka-jpn\.github\.io/org-transition-maker/(org-transition-maker\.html)?$'){
            [IO.File]::Copy((Join-Path $script:localRepo 'org-transition-maker.html'),$out)
        }elseif($url -cmatch '^https://api\.github\.com/repos/rmatsuoka-jpn/org-transition-maker/releases/assets/([0-9]+)$'){
            $id=[long]$Matches[1]
            $a=@($script:state.release.assets | Where-Object {$_.id -eq $id})
            if($a.Count -ne 1){throw 'Missing fixture asset.'}
            if($script:state.badDownload){[IO.File]::WriteAllText($out,'bad')}else{[IO.File]::WriteAllBytes($out,$script:state.bytes[$a[0].name])}
        }elseif($url -ceq "https://api.github.com/repos/$script:stubRepo/actions/artifacts/600/zip"){
            [IO.File]::Copy($script:state.zip,$out)
        }else{throw 'Unexpected fixture download.'}
    }
    $env:GITHUB_REPOSITORY=$script:stubRepo
    $env:GITHUB_EVENT_NAME='workflow_dispatch'
    $env:GITHUB_EVENT_PATH=Join-Path $fixture 'event.json'
    $env:GITHUB_REF='refs/heads/main'
    $env:GITHUB_SHA=$script:sha
    $env:GITHUB_RUN_ID='500'
    $env:GITHUB_RUN_ATTEMPT='1'
    $env:GH_TOKEN='synthetic-token-no-network'
    Set-Content -LiteralPath $env:GITHUB_EVENT_PATH -Value '{}'
    $entry=Join-Path $PSScriptRoot '../scripts/release.ps1'
    function Execute([string]$Stage,[string]$Mode,[long]$Id=0,[string]$Created='',[string]$Evidence=''){
        $env:GITHUB_OUTPUT=Join-Path $fixture ([guid]::NewGuid().ToString('N')+'.out')
        if(!$Evidence){$Evidence=Join-Path $fixture ([guid]::NewGuid().ToString('N')+'-evidence')}
        & $entry -AssetContract TwoFiles -Stage $Stage -Mode $Mode -Commit $script:sha -ReleaseId $Id -CreatedSnapshot $Created -RepoDir $script:localRepo -EvidenceDir $Evidence | Out-Null
        Get-Content -LiteralPath $env:GITHUB_OUTPUT
    }
    Reject { & $entry -Mode Prepare -Version '2.0.2' }
    Reject { & $entry -AssetContract TwoFiles -Mode Prepare -Stage Entry -ExpectedZipSha256 ('a'*64) }
    $env:GITHUB_REF='refs/heads/other'
    Reject { Execute Entry Prepare }
    Reject { Execute Create Prepare }
    $env:GITHUB_REF='refs/heads/main'
    $script:state.comments=@()
    Reject { Execute Create Prepare }
    $script:state.comments=@($prepare)
    $script:state.failedRun=$true
    Reject { Execute Create Prepare }
    $script:state.failedRun=$false
    if($script:state.writes -ne 0 -or 'state=APPLICABLE' -cnotin @(Execute Entry Prepare)){throw 'Entry performed mutation or failed.'}
    $createdLine=@(Execute Create Prepare | Where-Object { $_.StartsWith('created=') })
    if($createdLine.Count -ne 1 -or $script:state.writes -ne 3){throw 'New draft mutation count mismatch.'}
    $created=$createdLine[0].Substring(8)
    Reject { Execute Create Prepare }
    if($script:state.writes -ne 3){throw 'Duplicate create mutated.'}
    $evidence=Join-Path $fixture 'evidence'
    if('state=VERIFIED_DRAFT' -cnotin @(Execute Verify Prepare 0 $created $evidence)){throw 'Prepare verification failed.'}
    if('state=VERIFIED_DRAFT' -cnotin @(Execute Verify VerifyDraft 42)){throw 'Read-only draft verification failed.'}
    $script:state.badDownload=$true
    Reject { Execute Verify VerifyDraft 42 }
    $script:state.badDownload=$false
    if($script:state.writes -ne 3){throw 'Read-only stage mutated.'}
    Write-Output 'PASS CLI new draft only, legacy and unsafe input rejection, read-only draft verification'
    # Publish is simulated by changing only the in-memory fixture, never by the code.
    $script:state.release.draft=$false
    $script:state.release.immutable=$true
    $script:state.release.published_at=$now.AddMinutes(-2).ToString('o')
    $script:state.tag=$true
    Reject { Execute Verify VerifyPublished 42 }
    $manifest=Get-Content -LiteralPath (Join-Path $evidence 'manifest.json') -Raw | ConvertFrom-Json -AsHashtable
    $script:state.zip=Join-Path $fixture 'approved.zip'
    Compress-Archive -Path (Join-Path $evidence '*') -DestinationPath $script:state.zip
    $digest='sha256:'+(Get-FileHash -LiteralPath $script:state.zip -Algorithm SHA256).Hash.ToLowerInvariant()
    $expiry=$now.AddDays(1).ToString('o')
    $script:state.artifact=@{id=600;digest=$digest;workflow_run=@{id=500;head_sha=$script:sha};expired=$false;expires_at=$expiry}
    $audit=NewComment @{result='A';commit=$script:sha;releaseId=42;runId=500;runAttempt=1;artifactId=600;artifactDigest=$digest} 2 ($now.AddMinutes(-10)) 'OTM-RELEASE-AUDIT'
    $publish=$rec.Clone();$publish.type='PUBLISH_APPROVED';$publish.scope='publish';$publish.approvalTime=$now.AddMinutes(-6).ToString('o')
    $publish.releaseId=42;$publish.prepareCommentId=1;$publish.runId=500;$publish.runAttempt=1;$publish.artifactId=600;$publish.artifactDigest=$digest;$publish.artifactExpiresAt=$expiry;$publish.auditCommentId=2;$publish.manifest=$manifest
    $pc=NewComment $publish 3 ($now.AddMinutes(-5))
    $script:state.comments=@($prepare,$audit,$pc)
    $env:GITHUB_RUN_ID='501'
    if('state=VERIFIED_PUBLISHED' -cnotin @(Execute Verify VerifyPublished 42)){throw 'Manual published verification failed.'}
    $script:state.release.immutable=$false
    Reject { Execute Verify VerifyPublished 42 }
    $script:state.release.immutable=$true
    $script:state.artifact.digest='sha256:'+('f'*64)
    Reject { Execute Verify VerifyPublished 42 }
    $script:state.artifact.digest=$digest
    $env:GITHUB_EVENT_NAME='release';$env:GITHUB_REF='refs/tags/v2.0.2'
    $event=@{action='published';repository=@{full_name=$script:stubRepo};release=@{id=42;tag_name='v2.0.2';draft=$false;prerelease=$false}}
    Set-Content -LiteralPath $env:GITHUB_EVENT_PATH -Value ($event | ConvertTo-Json -Depth 10)
    if('state=APPLICABLE' -cnotin @(Execute Entry VerifyPublished) -or 'state=VERIFIED_PUBLISHED' -cnotin @(Execute Verify VerifyPublished)){throw 'Automatic published verification failed.'}
    Reject { Execute Create Prepare }
    $event.release.prerelease=$true;$script:state.release.prerelease=$true
    Set-Content -LiteralPath $env:GITHUB_EVENT_PATH -Value ($event | ConvertTo-Json -Depth 10)
    if('state=NOT_APPLICABLE' -cnotin @(Execute Entry VerifyPublished)){throw 'Excluded release incorrectly classified.'}
    if($script:state.writes -ne 3){throw 'Published read-only path mutated.'}
    Write-Output 'PASS CLI published event and manual verification, approved artifact, immutable and excluded release checks'
} finally {
    foreach($k in $envNames){[Environment]::SetEnvironmentVariable($k,$oldEnv[$k])}
    if(Test-Path -LiteralPath $fixture){Remove-Item -LiteralPath $fixture -Recurse -Force}
}
# Static workflow contract and PowerShell syntax, without dispatching a release workflow.
$root=Join-Path $PSScriptRoot '..'
foreach($file in @('scripts/release.ps1','scripts/release-contract.ps1','scripts/release-flow.ps1')){
    $tokens=$null;$errors=$null
    $null=[System.Management.Automation.Language.Parser]::ParseFile((Join-Path $root $file),[ref]$tokens,[ref]$errors)
    if($errors.Count){throw ($errors | Out-String)}
}
$wf=Get-Content -LiteralPath (Join-Path $root '.github/workflows/release.yml') -Raw
if([regex]::Matches($wf,'(?m)^\s+contents: write\s*$').Count -ne 1 -or
    $wf -cnotmatch '(?ms)^  create:.*?permissions:\s+contents: write' -or
    $wf -cnotmatch '(?m)^  release:\r?\n    types: \[published\]' -or
    $wf -cnotmatch '(?m)^  workflow_dispatch:' -or
    $wf -cnotmatch '(?m)^    if: always\(\)' -or
    $wf -cnotmatch 'NOT_APPLICABLE' -or $wf -cnotmatch 'VERIFIED_PUBLISHED' -or
    $wf -cnotmatch 'cancel-in-progress: false' -or $wf -cnotmatch 'issues: read' -or
    (Test-Path -LiteralPath (Join-Path $root '.github/workflows/release-v201.yml'))){throw 'Release workflow contract mismatch.'}
foreach($match in [regex]::Matches($wf,'(?m)^\s+- (?:id: [^\r\n]+\r?\n\s+)?uses: ([^\r\n ]+)')){
    if($match.Groups[1].Value -cnotmatch '^[A-Za-z0-9_/-]+@[0-9a-f]{40}$'){throw 'Action is not SHA-pinned.'}
}
Write-Output 'PASS release workflow trigger, permissions, legacy retirement and terminal contract'
