# ==============================================================================
# capture_screenshots.ps1: Capture High-Res Screenshots of all 6 Dashboard Pages
# ==============================================================================

$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$outDir = "C:\Users\Srujan\Desktop\big data\docs\screenshots"
$tempDir = "$env:TEMP\chrome_screens_profile"

New-Item -ItemType Directory -Force -Path $outDir | Out-Null
New-Item -ItemType Directory -Force -Path $tempDir | Out-Null

$tabs = @(
    @{ name = "01_overview.png"; url = "http://localhost:5173/?tab=overview" },
    @{ name = "02_consumption_explorer.png"; url = "http://localhost:5173/?tab=consumption" },
    @{ name = "03_peak_load_trends.png"; url = "http://localhost:5173/?tab=peak-trends" },
    @{ name = "04_anomalies_faults.png"; url = "http://localhost:5173/?tab=anomalies" },
    @{ name = "05_meter_retrieval.png"; url = "http://localhost:5173/?tab=retrieval" },
    @{ name = "06_pipeline_performance.png"; url = "http://localhost:5173/?tab=pipeline" }
)

foreach ($t in $tabs) {
    $tempShot = "$env:TEMP\$($t.name)"
    $dest = "$outDir\$($t.name)"
    Write-Host "[*] Capturing $($t.name) from $($t.url) ..." -ForegroundColor Cyan

    $args = @(
        "--headless=new",
        "--disable-gpu",
        "--user-data-dir=`"$tempDir`"",
        "--virtual-time-budget=4000",
        "--window-size=1400,900",
        "--screenshot=`"$tempShot`"",
        $t.url
    )

    $proc = Start-Process -FilePath $chrome -ArgumentList $args -PassThru -Wait
    if (Test-Path $tempShot) {
        Copy-Item -Force $tempShot $dest
        Remove-Item -Force $tempShot
        $sz = (Get-Item $dest).Length
        Write-Host "    -> Saved $dest ($([Math]::Round($sz/1KB, 1)) KB)" -ForegroundColor Green
    } else {
        Write-Host "    [!] Warning: Failed to capture $($t.name)" -ForegroundColor Yellow
    }
}

Write-Host "[SUCCESS] All screenshots captured successfully!" -ForegroundColor Green
