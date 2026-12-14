# Creates (first run only) and starts a PostgreSQL database used by this project alone, on port 5435.
$ErrorActionPreference = 'Stop'
$bin = 'C:\Program Files\PostgreSQL\18\bin'
$data = Join-Path $PSScriptRoot '.pgdata'
$envFile = Join-Path $PSScriptRoot '.env'

if (-not (Test-Path $data)) {
    $password = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(24))
    $pwFile = New-TemporaryFile
    try {
        Set-Content $pwFile $password -NoNewline
        & "$bin\initdb.exe" -D $data -U budget -A scram-sha-256 --pwfile=$pwFile -E UTF8 --locale=C
        if ($LASTEXITCODE) { throw 'initdb failed' }
    } finally { Remove-Item $pwFile }
    Add-Content "$data\postgresql.conf" "port = 5435`nlisten_addresses = '127.0.0.1'"
    Set-Content $envFile "DATABASE_URL=postgres://budget:$password@127.0.0.1:5435/postgres"
}

& "$bin\pg_ctl.exe" status -D $data | Out-Null
if ($LASTEXITCODE) {
    # Its own hidden console: closing the terminal must not stop the database. (-Wait would wait for the database too.)
    $start = Start-Process "$bin\pg_ctl.exe" "start -w -D `"$data`" -l `"$data\server.log`"" -WindowStyle Hidden -PassThru
    $start.WaitForExit()
    if ($start.ExitCode) { throw "PostgreSQL did not start. See $data\server.log" }
}
