$ErrorActionPreference = 'Stop'
$projectPath = Split-Path -Parent $PSScriptRoot
$outputPath = Join-Path $projectPath '.local\sql-diagnostics.txt'
$lines = @('SQL Engine diagnostics', (Get-Date).ToString('o'))
$lines += (& fsutil fsinfo sectorinfo C: 2>&1 | Out-String)
$log = 'C:\Program Files\Microsoft SQL Server\MSSQL17.MCIEXPRESS\MSSQL\Log\ERRORLOG'
if (Test-Path -LiteralPath $log) { $lines += (Get-Content -LiteralPath $log -Tail 65 | Out-String) }
$lines += (Get-Service -Name 'MSSQL$MCIEXPRESS' -ErrorAction SilentlyContinue | Format-List Name,Status | Out-String)
Set-Content -LiteralPath $outputPath -Value $lines -Encoding utf8
