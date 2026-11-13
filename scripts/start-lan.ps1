$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$config=Get-Content (Join-Path $root '.local\lan\config.json') -Raw|ConvertFrom-Json
$node=(Get-Command node.exe).Source
$listener=Get-NetTCPConnection -State Listen -LocalPort $config.port -ErrorAction SilentlyContinue
if($listener){$process=Get-CimInstance Win32_Process -Filter "ProcessId=$($listener[0].OwningProcess)";if(-not $process.CommandLine.Contains((Join-Path $root 'scripts\lan-server.mjs'))){throw '8443 portunu başka bir uygulama kullanıyor; durdurulmadı.'};Write-Output "MCi ekip erişimi zaten çalışıyor: https://$($config.host):$($config.port)";exit}
Start-Process -FilePath $node -ArgumentList ('"'+(Join-Path $root 'scripts\lan-server.mjs')+'"') -WorkingDirectory $root -WindowStyle Hidden -RedirectStandardOutput (Join-Path $root '.local\lan\server.stdout.log') -RedirectStandardError (Join-Path $root '.local\lan\server.stderr.log')
for($i=0;$i -lt 20;$i++){Start-Sleep -Milliseconds 500;if(Get-NetTCPConnection -State Listen -LocalAddress $config.host -LocalPort $config.port -ErrorAction SilentlyContinue){Write-Output "MCi ekip erişimi başlatıldı: https://$($config.host):$($config.port)";exit}}
throw 'LAN sunucusu açılamadı. .local/lan/server.stderr.log dosyasını kontrol edin.'
