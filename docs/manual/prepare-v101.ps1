# Windows + installed Microsoft Word. No UI interaction, no git push or release.
# Run from the checked-out release branch: powershell -NoProfile -File docs/manual/prepare-v101.ps1
$ErrorActionPreference = 'Stop'
# On the tested Windows host, Word's PDF conversion stalls under Windows PowerShell.
if ($PSVersionTable.PSVersion.Major -lt 7) {
    $pwsh = Get-Command pwsh.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if (!$pwsh) { throw 'PowerShell 7 (pwsh.exe) is required for Word PDF conversion.' }
    & $pwsh.Source -NoProfile -File $PSCommandPath
    exit $LASTEXITCODE
}
$manualDir = $PSScriptRoot
$source = Join-Path $manualDir 'manual-v100.docx'
$changes = Join-Path $manualDir 'v101-changes.md'
$outDocx = Join-Path $manualDir 'manual-v101.docx'
$outPdf = Join-Path $manualDir 'manual-v101.pdf'
if (!(Test-Path -LiteralPath $source) -or !(Test-Path -LiteralPath $changes)) {
    throw 'The original manual or change notes are missing.'
}
if ((Test-Path -LiteralPath $outDocx) -or (Test-Path -LiteralPath $outPdf)) {
    throw 'Candidate already exists. Review it before removing or replacing it.'
}
$tmp = Join-Path ([IO.Path]::GetTempPath()) ('otm-v101-' + [guid]::NewGuid().ToString('N'))
[void](New-Item -ItemType Directory -Path $tmp)
$docx = Join-Path $tmp 'manual-v101.docx'
$pdf = Join-Path $tmp 'manual-v101.pdf'
Copy-Item -LiteralPath $source -Destination $docx
$word = $null
$doc = $null
try {
    $word = New-Object -ComObject Word.Application
    $word.Visible = $false
    $word.DisplayAlerts = 0
    $word.AutomationSecurity = 3
    $doc = $word.Documents.Open($docx, $false, $false, $false)
    $beforePages = $doc.ComputeStatistics(2)
    $found = $false
    # Text and headers/footers, not old screenshot pixels. Append the historical-image note after replacing.
    foreach ($type in @(1,5,6,7,8,9,10,11)) {
        try { $story = $doc.StoryRanges.Item($type) } catch { continue }
        while ($null -ne $story) {
            $next = $story.NextStoryRange
            if ($story.Text.Contains('1.0.0')) {
                $found = $true
                $find = $story.Find
                $find.ClearFormatting()
                $find.Replacement.ClearFormatting()
                [void]$find.Execute('1.0.0',$false,$false,$false,$false,$false,$true,0,$false,'1.0.1',2)
            }
            $story = $next
        }
    }
    if (!$found) { Write-Warning 'Original version text not found. Check the cover and footer.' }
    $lines = @(Get-Content -LiteralPath $changes -Encoding UTF8)
    $headings = @($lines | Where-Object { $_ -match '^#{1,3}\s+' } | ForEach-Object { $_ -replace '^#{1,3}\s+', '' })
    $plain = ($lines | ForEach-Object { $_ -replace '^#{1,3}\s+', '' }) -join ([char]13)
    $tail = $doc.Range($doc.Content.End-1,$doc.Content.End-1)
    $tail.InsertBreak(7)
    $start = $doc.Content.End-1
    $tail = $doc.Range($start,$start)
    $tail.InsertAfter($plain)
    $added = $doc.Range($start,$doc.Content.End-1)
    $added.Style = $doc.Styles.Item(-1)
    $added.Font.Size = 10.5
    $added.Font.Bold = 0
    $added.ParagraphFormat.SpaceBefore = 0
    $added.ParagraphFormat.SpaceAfter = 3
    $added.ParagraphFormat.LineSpacingRule = 0
    foreach ($paragraph in $added.Paragraphs) {
        if ($headings -contains $paragraph.Range.Text.Trim()) {
            $paragraph.Range.Font.Bold = -1
            $paragraph.Range.Font.Size = 13
        }
    }
    $doc.Repaginate()
    $afterPages = $doc.ComputeStatistics(2)
    $doc.Save()
    $doc.Close($false)
    $doc = $null
    # Use a fresh Word session to export the saved candidate.
    $word.Quit()
    [void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($word)
    $word = $null
    $word = New-Object -ComObject Word.Application
    $word.Visible = $false
    $word.DisplayAlerts = 0
    $word.AutomationSecurity = 3
    $doc = $word.Documents.Open($docx, $false, $true, $false)
    $doc.SaveAs2($pdf, 17)
    $doc.Close($false)
    $doc = $null
    if (!(Test-Path -LiteralPath $pdf) -or (Get-Item -LiteralPath $pdf).Length -lt 1024) {
        throw 'PDF was not generated.'
    }
    # Keep the document properties consistent with the cover and the original's anonymity.
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $archive = [IO.Compression.ZipFile]::Open($docx, [IO.Compression.ZipArchiveMode]::Update)
    try {
        $core = $archive.GetEntry('docProps/core.xml')
        $properties = [xml]::new()
        $properties.PreserveWhitespace = $true
        $stream = $core.Open()
        try {
            $properties.Load($stream)
            $properties.DocumentElement.version = '1.0.1'
            $properties.DocumentElement.lastModifiedBy = ''
            $stream.SetLength(0)
            $properties.Save($stream)
        } finally {
            $stream.Dispose()
        }
    } finally {
        $archive.Dispose()
    }
    [IO.File]::Copy($docx, $outDocx)
    [IO.File]::Copy($pdf, $outPdf)
    Write-Host "Manual pages: $beforePages -> $afterPages"
    Get-FileHash -Algorithm SHA256 -LiteralPath $outDocx,$outPdf | Format-Table -AutoSize
    Write-Host 'Candidate files created. Review cover, changed text, appendix, and page count before committing. Original unchanged.'
} finally {
    if ($null -ne $doc) { try { $doc.Close($false) } catch {} }
    if ($null -ne $word) { try { $word.Quit() } catch {} }
    Remove-Item -LiteralPath $docx,$pdf -ErrorAction SilentlyContinue
    if ((Get-ChildItem -LiteralPath $tmp -Force | Measure-Object).Count -eq 0) {
        Remove-Item -LiteralPath $tmp -ErrorAction SilentlyContinue
    }
}
