# Run from PowerShell with ./tests/run.ps1
$ErrorActionPreference = 'Stop'
$chrome = Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'
if (!(Test-Path -LiteralPath $chrome)) { throw "Chrome was not found at $chrome" }

$source = Get-Content -Raw -Encoding utf8 (Join-Path $PSScriptRoot '../dist/index.html')
$source = $source.Replace('<head>', '<head><base href="../dist/">')
$source = $source.Replace('</body>', '<script src="../tests/showcase.js"></script></body>')
$page = Join-Path $PSScriptRoot ("local-test-" + [guid]::NewGuid() + '.html')
try {
    Set-Content -LiteralPath $page -Value $source -Encoding utf8
    $url = ([uri]$page).AbsoluteUri
    foreach ($width in 540,1150) {
        $output = & $chrome --headless --no-first-run --disable-background-networking --disable-extensions --disable-sync --force-prefers-reduced-motion --virtual-time-budget=3000 "--window-size=$width,840" --dump-dom $url 2>$null | Out-String
        $result = [regex]::Match($output, 'data-results="([^"]+)"').Groups[1].Value
        if (!$result.StartsWith('PASS')) { throw "Demo checks failed at width $width. $result" }
        Write-Output "$width px | $result"
    }
} finally {
    if (Test-Path -LiteralPath $page) { Remove-Item -LiteralPath $page }
}
