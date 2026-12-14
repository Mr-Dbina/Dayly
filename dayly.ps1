# Opens Dayly in its own window. Runs the database and the API, which also serves the built app, until that window is closed.
$ErrorActionPreference = 'Stop'
$mutex = [Threading.Mutex]::new($false, 'Local\Dayly')
try {
    while (-not $mutex.WaitOne(1000)) { # another copy is open, or still closing
        if (Get-Process msedge -ErrorAction Ignore | Where-Object MainWindowTitle -in 'Dayly', 'Opening Dayly') { exit }
    }
} catch [Threading.AbandonedMutexException] { } # the last copy was killed; this one has the lock now

$logs = (New-Item -ItemType Directory -Force "$env:LOCALAPPDATA\Dayly").FullName
$api = $null
$startedDb = $false

function Test-Port($port) { [bool](Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction Ignore) }
function Write-Log($text) { Add-Content "$logs\dayly.log" "$(Get-Date -Format s) $text" }

# True when the app code is newer than the built copy in app/dist.
function Test-Stale {
    $built = Get-Item "$PSScriptRoot\app\dist\.built" -ErrorAction Ignore
    $code = @(Get-ChildItem "$PSScriptRoot\app" -File) + @(Get-ChildItem "$PSScriptRoot\app\src", "$PSScriptRoot\app\public", "$PSScriptRoot\app\assets" -File -Recurse)
    -not $built -or [bool]($code | Where-Object LastWriteTime -gt $built.LastWriteTime)
}

# Starts whatever is not running. Servers that something else started (dev.ps1) are used as they are.
function Start-Missing {
    try {
        if (-not (Test-Port 5435)) {
            Write-Log 'starting database'
            $script:startedDb = $true
            & "$PSScriptRoot\db.ps1"
        }
        if ((Test-Port 4000) -or ($api -and -not $api.HasExited)) { return }
        Write-Log 'starting api'
        $command = 'cargo run'
        if (Test-Stale) { $command = "cd app && npx expo export --platform web && type nul > dist\.built && cd .. && $command" }
        $script:api = Start-Process cmd "/c ($command) > `"$logs\api.log`" 2>&1" -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -PassThru
    } catch { Write-Log "error: $_" } # the next pass tries again
}

try {
    # opening.html goes to the app once the API answers.
    # Its own profile keeps this window separate from normal Edge, so closing it can be noticed.
    $window = Start-Process msedge "--app=`"$([uri]"$PSScriptRoot\opening.html")`" --no-first-run --disable-background-mode --user-data-dir=`"$logs\window`"" -PassThru
    do { Start-Missing } until ($window.WaitForExit(5000))
} catch { Write-Log "error: $_"; throw } finally {
    Write-Log 'closing'
    if ($api -and -not $api.HasExited) { taskkill /T /F /PID $api.Id | Out-Null }
    if ($startedDb) { & 'C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe' stop -m fast -D "$PSScriptRoot\.pgdata" | Out-Null }
    $mutex.ReleaseMutex()
}
