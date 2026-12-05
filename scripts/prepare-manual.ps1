#requires -Version 7.0
# Windows + Microsoft Word. Small updates of an approved manual.
# No GitHub writes, no overwrite, no visible GUI.
[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidatePattern('^\d+\.\d+\.\d+$')][string]$FromVersion,
    [Parameter(Mandatory)][ValidatePattern('^\d+\.\d+\.\d+$')][string]$Version,
    [string]$RepoDir = '.',
    [string]$ChangeNotes
)
$ErrorActionPreference = 'Stop'
if (!$IsWindows) { throw 'Manual preparation requires Windows and Microsoft Word.' }
$manualDir = Join-Path (Resolve-Path -LiteralPath $RepoDir).Path 'docs/manual'
$oldStem = 'manual-v' + ($FromVersion -replace '\.','')
$newStem = 'manual-v' + ($Version -replace '\.','')
if ($oldStem -eq $newStem) { throw 'Source and target versions must differ.' }
$source = Join-Path $manualDir ($oldStem + '.docx')
$changes = if ($ChangeNotes) { (Resolve-Path -LiteralPath $ChangeNotes).Path } else { Join-Path $manualDir (('v' + ($Version -replace '\.','')) + '-changes.md') }
$outDocx = Join-Path $manualDir ($newStem + '.docx')
$outPdf = Join-Path $manualDir ($newStem + '.pdf')
if (!(Test-Path -LiteralPath $source) -or !(Test-Path -LiteralPath $changes)) {
    throw 'The original manual or change notes are missing.'
}
if ((Test-Path -LiteralPath $outDocx) -or (Test-Path -LiteralPath $outPdf)) {
    throw 'Candidate already exists. Review it before removing or replacing it.'
}
$tmp = Join-Path ([IO.Path]::GetTempPath()) ("otm-v$Version-" + [guid]::NewGuid().ToString('N'))
[void](New-Item -ItemType Directory -Path $tmp)
$docx = Join-Path $tmp ($newStem + '.docx')
$pdf = Join-Path $tmp ($newStem + '.pdf')
$originalHash = (Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash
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
    # Cover and headers/footers only; preserve historical version references.
    $doc.Repaginate()
    $coverEnd = if ($beforePages -gt 1) { $doc.GoTo(1,1,2).Start } else { $doc.Content.End }
    $ranges = @($doc.Range(0,$coverEnd))
    foreach ($type in @(6,7,8,9,10,11)) {
        try { $story = $doc.StoryRanges.Item($type) } catch { continue }
        while ($null -ne $story) {
            $ranges += $story
            $story = $story.NextStoryRange
        }
    }
    $found = $false
    foreach ($range in $ranges) {
        if ($range.Text.Contains($FromVersion)) {
            $found = $true
            $find = $range.Find
            $find.ClearFormatting()
            $find.Replacement.ClearFormatting()
            [void]$find.Execute($FromVersion,$false,$false,$false,$false,$false,$true,0,$false,$Version,2)
        }
    }
    if (!$found) { throw 'Source version not found on cover or headers/footers. Review manually.' }
    $lines = @(Get-Content -LiteralPath $changes -Encoding UTF8)
    if ([string]::IsNullOrWhiteSpace(($lines -join ''))) { throw 'Change notes are empty.' }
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
            $properties.DocumentElement.version = $Version
            $properties.DocumentElement.lastModifiedBy = ''
            $stream.SetLength(0)
            $properties.Save($stream)
        } finally {
            $stream.Dispose()
        }
    } finally {
        $archive.Dispose()
    }
    if ((Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash -ne $originalHash) { throw 'Source manual changed unexpectedly.' }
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
