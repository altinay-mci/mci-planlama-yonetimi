$ErrorActionPreference='Stop'
$projectPath=Split-Path -Parent $PSScriptRoot
$localPath=Join-Path $projectPath '.local'
$setup=Join-Path $localPath 'sqlmedia\core\setup.exe'
$dataPath='C:\Program Files\Microsoft SQL Server\MSSQL17.MCIEXPRESS\MSSQL\DATA'
$summary=Get-Content -LiteralPath 'C:\Program Files\Microsoft SQL Server\170\Setup Bootstrap\Log\Summary.txt' -Raw
if ($summary -notmatch '0x84B40002' -or $summary -notmatch 'MCIEXPRESS') {throw 'Beklenen basarisiz kurulum durumu yok; islem yapilmadi.'}
if (Test-Path -LiteralPath (Join-Path $projectPath '.env')) {throw '.env var; otomatik sifir kurulum yapilmaz.'}
$instance=Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Microsoft SQL Server\Instance Names\SQL'
if ($instance.MCIEXPRESS -ne 'MSSQL17.MCIEXPRESS') {throw 'Instance kimligi farkli.'}
$files=@(Get-ChildItem -LiteralPath $dataPath -File -ErrorAction Stop)
$allowed=@('master.mdf','mastlog.ldf','model.mdf','modellog.ldf','MSDBData.mdf','MSDBLog.ldf','tempdb.mdf','templog.ldf','model_replicatedmaster.mdf','model_replicatedmaster.ldf','model_msdbdata.mdf','model_msdblog.ldf','Entropy.bin')
$unknown=@($files | Where-Object {$_.Extension -in @('.mdf','.ndf','.ldf') -and $_.Name -notin $allowed -and $_.Name -notmatch '^tempdb_mssql_\d+\.ndf$'})
if ($unknown.Count) {throw ('Bilinmeyen DB dosyalari var; kaldirma yapilmadi: '+($unknown.Name -join ', '))}
$backup=Join-Path $localPath ('failed-sql-system-data-'+(Get-Date -Format 'yyyyMMdd-HHmmss'))
New-Item -ItemType Directory -Path $backup | Out-Null
$files | Copy-Item -Destination $backup
Write-Output ('Yalniz sistem DB dosyalari dogrulandi ve yedeklendi. Dosya sayisi: '+$files.Count)
$p=Start-Process -FilePath $setup -ArgumentList '/Q','/ACTION=Uninstall','/INSTANCENAME=MCIEXPRESS','/FEATURES=SQLENGINE' -WindowStyle Hidden -Wait -PassThru
Write-Output ('UninstallExitCode='+$p.ExitCode)
if ($p.ExitCode -notin @(0,3010)) {throw 'Yarim kurulum kaldirilamadi.'}
$config=Join-Path $localPath 'sqlmedia\mci-setup.ini'
$p=Start-Process -FilePath $setup -ArgumentList ('/CONFIGURATIONFILE="'+$config+'"') -WindowStyle Hidden -Wait -PassThru
Write-Output ('InstallExitCode='+$p.ExitCode)
if ($p.ExitCode -notin @(0,3010)) {throw 'Yeni kurulum basarisiz; Summary.txt incelenmeli.'}
& (Join-Path $PSScriptRoot 'complete-sql-setup.ps1') -SkipRepair
