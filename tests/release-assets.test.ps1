# Release/タグを作成せず、実際の配布照合関数だけをASTから読み出して検証する。
$ErrorActionPreference = 'Stop'
$path = Join-Path $PSScriptRoot '../scripts/release.ps1'
$tokens = $null; $errors = $null
$ast = [System.Management.Automation.Language.Parser]::ParseFile($path,[ref]$tokens,[ref]$errors)
if ($errors.Count) { throw 'Release script parse error.' }
$fn = $ast.Find({param($n) $n -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $n.Name -eq 'Assert-ReleaseAssets'},$true)
if (!$fn) { throw 'Missing asset verification function.' }
. ([scriptblock]::Create($fn.Extent.Text))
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
