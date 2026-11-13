$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$config=Get-Content (Join-Path $root '.local\lan\config.json') -Raw|ConvertFrom-Json
$listener=Get-NetTCPConnection -State Listen -LocalAddress $config.host -LocalPort $config.port -ErrorAction SilentlyContinue
if(-not $listener){Write-Output 'MCi ağ paylaşımı zaten kapalı.';exit}
$process=Get-CimInstance Win32_Process -Filter "ProcessId=$($listener[0].OwningProcess)"
$target=Join-Path $root 'scripts\lan-server.mjs'
if($process.Name -ne 'node.exe' -or -not $process.CommandLine.Contains($target)){throw 'İşlem MCi LAN sunucusu olarak doğrulanamadı; durdurulmadı.'}
Stop-Process -Id $process.ProcessId
Write-Output 'Yalnız MCi LAN paylaşımı durduruldu. Yerel geliştirme ve SQL Server korunur. Windows kullanıcı girişinde otomatik açılış halen etkindir.'
