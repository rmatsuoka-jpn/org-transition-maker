# Release/タグを作成せず、実際の配布照合関数だけをASTから読み出して検証する。
$ErrorActionPreference = 'Stop'
$path = Join-Path $PSScriptRoot '../scripts/release.ps1'
$tokens = $null; $errors = $null
$ast = [System.Management.Automation.Language.Parser]::ParseFile($path,[ref]$tokens,[ref]$errors)
if ($errors.Count) { throw ($errors | Out-String) }
foreach ($name in @('Run','Hash','Assert-Blob','Assert-Zip','Assert-ReleaseAssets','Assert-DownloadedAssets')) {
    $fn = $ast.Find({param($n) $n -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $n.Name -eq $name},$true)
    if (!$fn) { throw "Missing function: $name" }
    . ([scriptblock]::Create($fn.Extent.Text))
}
function Must-Reject([scriptblock]$Action) {
    $rejected = $false
    try { & $Action | Out-Null } catch { $rejected = $true }
    if (!$rejected) { throw 'Expected rejection.' }
}
$commit = 'a' * 40
$zip = 'sample.zip'
$zipHash = 'b' * 64
foreach ($count in @(3,4)) {
    $expected = @{'org-transition-maker.html'=('c'*64);'manual.pdf'=('d'*64)}
    if ($count -eq 4) { $expected['org-transition-json-converter.html'] = 'e'*64 }
    $all = $expected.Clone(); $all[$zip] = $zipHash
    $release = [pscustomobject]@{assets=@($all.Keys | ForEach-Object { [pscustomobject]@{name=$_;state='uploaded';digest=('sha256:'+$all[$_])} });body=(($all.Keys | ForEach-Object { '- '+$_+'  '+$all[$_] }) -join "`n") + "`nCommit: $commit"}
    $result = Assert-ReleaseAssets $release $expected $zip $zipHash $commit
    if ($result.Count -ne $count) { throw 'Incorrect asset count.' }
    Must-Reject { Assert-ReleaseAssets $release $expected $zip ('f'*64) $commit }
    Must-Reject { Assert-ReleaseAssets $release $expected $zip $zipHash ('f'*40) }
    $original = $release.body; $release.body = $release.body.Replace('manual.pdf','other.pdf')
    Must-Reject { Assert-ReleaseAssets $release $expected $zip $zipHash $commit }; $release.body=$original
    $originalAssets=$release.assets; $release.assets=@($release.assets | Select-Object -Skip 1)
    Must-Reject { Assert-ReleaseAssets $release $expected $zip $zipHash $commit };$release.assets=$originalAssets
    $release.assets[0].digest='sha256:'+('f'*64)
    Must-Reject { Assert-ReleaseAssets $release $expected $zip $zipHash $commit }
    Write-Output "PASS $count assets / missing, notes, commit, digest and ZIP mismatch rejected"
}

# 旧版本文の2表記は新規の厳格本文チェックを適用せず、旧経路を維持。
$legacyExpected = @{'org-transition-maker.html'=('c'*64);'manual.pdf'=('d'*64)}
$legacyAll = $legacyExpected.Clone(); $legacyAll[$zip] = $zipHash
$legacyAssets = @($legacyAll.Keys | ForEach-Object { [pscustomobject]@{name=$_;state='uploaded';digest=('sha256:'+$legacyAll[$_])} })
foreach ($style in @(0,1)) {
    $body = ($legacyAll.Keys | ForEach-Object { if ($style -eq 0) {$legacyAll[$_]+'  '+$_} else {'- '+[char]96+$_+[char]96+'  '+[char]96+$legacyAll[$_]+[char]96} }) -join [Environment]::NewLine
    $legacy = [pscustomobject]@{assets=$legacyAssets;body=$body}
    if ((Assert-ReleaseAssets $legacy $legacyExpected $zip $zipHash $commit -LegacyNotes).Count -ne 3) { throw 'Legacy mismatch.' }
}
$RepoDir = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$Commit = (Run 'git' @('-C',$RepoDir,'rev-parse','HEAD') | Out-String).Trim()
$tmp = Join-Path ([IO.Path]::GetTempPath()) ('otm-release-test-'+[guid]::NewGuid().ToString('N'))
try {
    New-Item -ItemType Directory -Path $tmp | Out-Null
    $archive = Join-Path $tmp 'source.zip'
    Run 'git' @('-C',$RepoDir,'-c','core.autocrlf=false','archive','--format=zip',"--output=$archive",$Commit,'org-transition-maker.html','org-transition-json-converter.html')
    $src = Join-Path $tmp 'src'; Expand-Archive -LiteralPath $archive -DestinationPath $src
    $html = Join-Path $src 'org-transition-maker.html'; $converter = Join-Path $src 'org-transition-json-converter.html'
    Assert-Blob $html 'org-transition-maker.html'; Assert-Blob $converter 'org-transition-json-converter.html'
    $pdf = Join-Path $src 'manual.pdf'; Set-Content -LiteralPath $pdf -Value 'test PDF bytes'
    $zipPath = Join-Path $src 'release.zip'
    Compress-Archive -LiteralPath $html,$pdf -DestinationPath $zipPath
    $zipExpected = @{'org-transition-maker.html'=(Hash $html);'manual.pdf'=(Hash $pdf)}
    Assert-Zip $zipPath $zipExpected
    $badZip = Join-Path $tmp 'bad.zip'; Compress-Archive -LiteralPath $html,$pdf,$converter -DestinationPath $badZip
    Must-Reject { Assert-Zip $badZip $zipExpected }
    $downloadExpected = $zipExpected.Clone();$downloadExpected['release.zip']=Hash $zipPath;$downloadExpected['org-transition-json-converter.html']=Hash $converter
    Assert-DownloadedAssets $src $downloadExpected
    Add-Content -LiteralPath $converter -Value 'modified'
    Must-Reject { Assert-Blob $converter 'org-transition-json-converter.html' }
    Must-Reject { Assert-DownloadedAssets $src $downloadExpected }
    Remove-Item -LiteralPath $converter
    $downloadExpected.Remove('org-transition-json-converter.html')
    Assert-DownloadedAssets $src $downloadExpected
    Set-Content -LiteralPath (Join-Path $src 'extra.txt') -Value 'extra'
    Must-Reject { Assert-DownloadedAssets $src $downloadExpected }
    Write-Output 'PASS legacy note formats; real Git blob, two-entry ZIP, downloaded hashes, 3/4 file sets and mismatch rejection'
} finally { if (Test-Path $tmp) { Remove-Item -LiteralPath $tmp -Recurse -Force } }
