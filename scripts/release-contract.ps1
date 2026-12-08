# Pure checks for the new two-asset release contract. No remote mutations.
# Dot-source from the release entry point and the non-destructive tests.
function Read-ReleasePlan([string]$Json) {
    $doc = [System.Text.Json.JsonDocument]::Parse($Json)
    try {
        if ($doc.RootElement.ValueKind -ne [System.Text.Json.JsonValueKind]::Object) { throw 'Release plan must be an object.' }
        $keys = @('version','schema','manualPath','manualVersion','manualSha256','flowContract','managementIssue','manualReason','manualApproval')
        $seen = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
        foreach ($p in $doc.RootElement.EnumerateObject()) {
            if ($keys -cnotcontains $p.Name -or !$seen.Add($p.Name)) { throw 'Unknown or duplicate release plan key.' }
            $numeric = $p.Name -cin @('schema','flowContract','managementIssue')
            if ($numeric) {
                if ($p.Value.ValueKind -ne [System.Text.Json.JsonValueKind]::Number) { throw 'Invalid numeric plan field.' }
                $n = 0
                if (!$p.Value.TryGetInt32([ref]$n) -or $n -lt 1) { throw 'Invalid numeric plan value.' }
            } elseif ($p.Value.ValueKind -ne [System.Text.Json.JsonValueKind]::String -or [string]::IsNullOrWhiteSpace($p.Value.GetString())) {
                throw 'Invalid string plan field.'
            }
        }
        if ($seen.Count -ne $keys.Count) { throw 'Incomplete release plan.' }
    } finally { $doc.Dispose() }
    $plan = ConvertFrom-Json -InputObject $Json -AsHashtable
    if ($plan.version -cnotmatch '^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$' -or
        $plan.manualVersion -cnotmatch '^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$' -or
        $plan.manualPath -cnotmatch '^docs/manual/[A-Za-z0-9_-]+\.pdf$' -or
        $plan.manualSha256 -cnotmatch '^[0-9a-f]{64}$' -or $plan.flowContract -ne 2) { throw 'Invalid release plan value.' }
    return $plan
}
function Get-TextSha256([string]$Value) {
    [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes($Value))).ToLowerInvariant()
}
function Assert-TwoAssets($Release,[hashtable]$Expected,[string]$BodyHash,[string]$Title) {
    $names = @('org-transition-maker.html','manual.pdf')
    if ($Expected.Count -ne 2 -or @($Expected.Keys | Where-Object { $_ -cnotin $names }).Count -ne 0) { throw 'Invalid expected asset set.' }
    if ($BodyHash -cnotmatch '^[0-9a-f]{64}$' -or (Get-TextSha256 ([string]$Release.body)) -cne $BodyHash -or $Release.name -cne $Title) { throw 'Release body/title mismatch.' }
    $assets = @($Release.assets)
    if ($assets.Count -ne 2) { throw 'Expected exactly two assets.' }
    $seen = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
    $ids = [System.Collections.Generic.HashSet[long]]::new()
    $snapshot = [ordered]@{}
    foreach ($asset in $assets) {
        $name = [string]$asset.name
        if ($name -cnotin $names -or !$seen.Add($name) -or $asset.state -cne 'uploaded' -or
            $asset.id -le 0 -or !$ids.Add([long]$asset.id) -or $asset.size -le 0 -or
            $asset.digest -cnotmatch '^sha256:[0-9a-f]{64}$') { throw 'Unexpected asset metadata.' }
        $digest = $asset.digest.Substring(7)
        if ($Expected[$name] -cnotmatch '^[0-9a-f]{64}$' -or $digest -cne $Expected[$name]) { throw 'Asset differs from approved bytes.' }
        $snapshot[$name] = [ordered]@{ id=[long]$asset.id; size=[long]$asset.size; digest=$asset.digest }
    }
    return $snapshot
}
function Assert-CandidateAssets($Actual,$Approved) {
    foreach ($name in @('org-transition-maker.html','manual.pdf')) {
        if (!$Actual[$name] -or !$Approved[$name] -or $Actual[$name].id -ne $Approved[$name].id -or
            $Actual[$name].size -ne $Approved[$name].size -or $Actual[$name].digest -cne $Approved[$name].digest) { throw 'Candidate asset changed.' }
    }
}
function Select-LatestSuccessfulRun($Runs,[string]$Commit,[string]$Path,[switch]$AllowManual) {
    $events = @('push')
    if ($AllowManual) { $events += 'workflow_dispatch' }
    $matching = @($Runs | Where-Object { $_.head_sha -ceq $Commit -and $_.head_branch -ceq 'main' -and $_.path -ceq $Path -and $_.event -cin $events })
    if (!$matching.Count) { throw 'Missing matching workflow run.' }
    # run_number is monotonic within a workflow; attempt is monotonic within a run.
    foreach ($run in $matching) {
        if ($run.id -le 0 -or $run.run_number -le 0 -or $run.run_attempt -le 0) { throw 'Incomplete run identity.' }
    }
    $ordered = @($matching | Sort-Object -Property @{Expression='run_number';Descending=$true},@{Expression='run_attempt';Descending=$true})
    $latest = $ordered[0]
    if (@($matching | Where-Object { $_.run_number -eq $latest.run_number -and $_.run_attempt -eq $latest.run_attempt }).Count -ne 1) { throw 'Ambiguous latest workflow run.' }
    if ($latest.status -cne 'completed' -or $latest.conclusion -cne 'success') { throw 'Latest matching run not successful.' }
    return $latest
}
