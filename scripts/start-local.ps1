param([switch]$OpenBrowser)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$node=(Get-Command node.exe -ErrorAction Stop).Source
$lanStart=Join-Path $PSScriptRoot 'start-lan.ps1'
$ps=Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$config=Get-Content (Join-Path $root '.local\lan\config.json') -Raw | ConvertFrom-Json
$lanReady=$false
if(Get-NetIPAddress -AddressFamily IPv4 -IPAddress $config.host -ErrorAction SilentlyContinue){
 $lan=Start-Process -FilePath $ps -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File',('"'+$lanStart+'"') -WorkingDirectory $root -WindowStyle Hidden -PassThru
 $lan.WaitForExit()
 if($lan.ExitCode -eq 0){$lanReady=$true}else{Write-Warning 'Ekip erisimi baslatilamadi; yerel uygulama acilmaya devam ediyor.'}
}else{Write-Output 'Sirket agi bagli degil; uygulama bu bilgisayarda aciliyor.'}
if(-not(Get-NetTCPConnection -LocalPort 3100 -State Listen -ErrorAction SilentlyContinue)){
 $api=Join-Path $root 'apps\api\dist\main.js'
 Start-Process -FilePath $node -ArgumentList ('"'+$api+'"') -WorkingDirectory $root -WindowStyle Hidden -RedirectStandardOutput (Join-Path $root '.local\api.stdout.log') -RedirectStandardError (Join-Path $root '.local\api.stderr.log') | Out-Null
}
$vite=Join-Path $root 'apps\web\node_modules\vite\bin\vite.js'
if(-not(Test-Path -LiteralPath $vite)){throw 'Vite kurulumu eksik.'}
$listener=Get-NetTCPConnection -LocalPort 5173 -State Listen -ErrorAction SilentlyContinue
if(-not $listener){
 Start-Process -FilePath $node -ArgumentList ('"'+$vite+'"'),'--host','127.0.0.1','--port','5173','--strictPort' -WorkingDirectory (Join-Path $root 'apps\web') -WindowStyle Hidden -RedirectStandardOutput (Join-Path $root '.local\lan\web.stdout.log') -RedirectStandardError (Join-Path $root '.local\lan\web.stderr.log') | Out-Null
}
$ready=$false
for($i=0;$i -lt 30;$i++){
 try{$health=Invoke-RestMethod 'http://127.0.0.1:3100/api/health' -TimeoutSec 2;$web=Invoke-WebRequest 'http://127.0.0.1:5173/' -UseBasicParsing -TimeoutSec 2;if($health.status -eq 'ok' -and $web.StatusCode -eq 200){$ready=$true;break}}catch{}
 Start-Sleep -Milliseconds 500
}
if(-not $ready){throw 'Uygulama acilamadi. .local/lan altindaki server ve web hata kayitlarini kontrol edin.'}
$config=Get-Content (Join-Path $root '.local\lan\config.json') -Raw | ConvertFrom-Json
Write-Output 'Bu bilgisayar: http://127.0.0.1:5173/'
if($lanReady){Write-Output ('Ekip erisimi: https://'+$config.host+':'+$config.port)}else{Write-Output 'Ekip erisimi icin sirket agina baglanip baslaticiyi yeniden calistirin.'}
if($OpenBrowser){Start-Process 'http://127.0.0.1:5173/'}
