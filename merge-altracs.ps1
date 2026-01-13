Write-Host "=== EZFLEET + ALTRACS MERGE SCRIPT START ===" -ForegroundColor Cyan

# Paths
$altracs = "altracs-temp"
$ez = "ezFleet"
$log = "merge-log.txt"

# Ensure log file resets
"" | Out-File $log

function SafeCopy($source, $dest) {
    if (!(Test-Path $source)) {
        Write-Host "[SKIP] Source missing: $source" -ForegroundColor Yellow
        Add-Content $log "SKIP: $source (missing)"
        return
    }

    $isDir = Test-Path $source -PathType Container

    if ($isDir) {
        if (!(Test-Path $dest)) {
            mkdir $dest | Out-Null
        }

        Get-ChildItem -Recurse $source | ForEach-Object {
            $rel = $_.FullName.Substring($source.Length)
            $target = Join-Path $dest $rel

            if (Test-Path $target) {
                Write-Host "[SKIP] Exists: $target" -ForegroundColor Yellow
                Add-Content $log "EXISTS: $target"
            }
            else {
                Copy-Item $_.FullName -Destination $target -Recurse
                Write-Host "[COPY] $target" -ForegroundColor Green
                Add-Content $log "COPY: $target"
            }
        }
    }
    else {
        if (Test-Path $dest) {
            Write-Host "[SKIP] Exists: $dest" -ForegroundColor Yellow
            Add-Content $log "EXISTS: $dest"
        }
        else {
            Copy-Item $source -Destination $dest
            Write-Host "[COPY] $dest" -ForegroundColor Green
            Add-Content $log "COPY: $dest"
        }
    }
}

# === MERGE SECTIONS ===

Write-Host "Merging pages..." -ForegroundColor Cyan
SafeCopy "$altracs/src/pages" "$ez/src/pages"

Write-Host "Merging hooks..." -ForegroundColor Cyan
SafeCopy "$altracs/src/hooks" "$ez/src/hooks"

Write-Host "Merging lib..." -ForegroundColor Cyan
SafeCopy "$altracs/src/lib" "$ez/src/lib"

Write-Host "Merging services..." -ForegroundColor Cyan
SafeCopy "$altracs/src/services" "$ez/src/services"

Write-Host "Merging integrations..." -ForegroundColor Cyan
SafeCopy "$altracs/src/integrations" "$ez/src/integrations"

Write-Host "Merging CustomerPortal page..." -ForegroundColor Cyan
SafeCopy "$altracs/src/pages/CustomerPortal" "$ez/src/pages/CustomerPortal"

Write-Host "Merging Supabase functions..." -ForegroundColor Cyan
SafeCopy "$altracs/supabase/functions" "$ez/supabase/functions"

Write-Host "=== MERGE COMPLETE ===" -ForegroundColor Green
Write-Host "See merge-log.txt for details"
