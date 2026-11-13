param([switch]$SkipRepair)
$ErrorActionPreference = 'Stop'
$projectPath = Split-Path -Parent $PSScriptRoot
$localPath = Join-Path $projectPath '.local'
$envPath = Join-Path $projectPath '.env'
$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = New-Object Security.Principal.WindowsPrincipal($identity)
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Yonetici olarak Windows PowerShell 5.1 ile calistirin.' }
$sectorInfo = (& fsutil fsinfo sectorinfo C: | Out-String)
$physical = [regex]::Match($sectorInfo, 'PhysicalBytesPerSectorForPerformance\s*:\s*(\d+)')
if (-not $physical.Success -or [int64]$physical.Groups[1].Value -gt 4096) { throw 'Disk sektor uyumu hazir degil. nvme-sector-fix.ps1 -Apply ve manuel Windows yeniden baslatma sonrasinda tekrar deneyin.' }
if (-not $SkipRepair) {
  $setup = Join-Path $localPath 'sqlmedia\core\setup.exe'
  if (-not (Test-Path -LiteralPath $setup)) { throw 'SQL Express medyasi bulunamadi.' }
  $process = Start-Process -FilePath $setup -ArgumentList '/ACTION=Repair','/INSTANCENAME=MCIEXPRESS','/Q','/IACCEPTSQLSERVERLICENSETERMS','/SUPPRESSPRIVACYSTATEMENTNOTICE=True' -WindowStyle Hidden -Wait -PassThru
  if ($process.ExitCode -notin @(0,3010)) { throw ('SQL Engine onarimi tamamlanamadi. C:\Program Files\Microsoft SQL Server\170\Setup Bootstrap\Log\Summary.txt kontrol edin. Kod: '+$process.ExitCode) }
  if ($process.ExitCode -eq 3010) { Write-Warning 'SQL onarimi yeniden baslatma bildirdi; otomatik yeniden baslatma yapilmadi.' }
}
$instance = 'MCIEXPRESS'
$instanceNames = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Microsoft SQL Server\Instance Names\SQL'
$instanceId = $instanceNames.$instance
if ($instanceId -ne 'MSSQL17.MCIEXPRESS') { throw 'Beklenen projeye ait SQL instance kimligi dogrulanamadi; ayar degistirilmedi.' }
$sqlKey = 'HKLM:\SOFTWARE\Microsoft\Microsoft SQL Server\MSSQL17.MCIEXPRESS\MSSQLServer'
$tcpKey = Join-Path $sqlKey 'SuperSocketNetLib\Tcp'
# Yalniz yeni MCIEXPRESS instance: uygulama yerel pilot oldugu icin loopback.
Set-ItemProperty -LiteralPath $sqlKey -Name LoginMode -Value 2
Set-ItemProperty -LiteralPath $tcpKey -Name Enabled -Value 1
Set-ItemProperty -LiteralPath $tcpKey -Name ListenOnAllIPs -Value 0
foreach ($key in Get-ChildItem -LiteralPath $tcpKey) {
  if ($key.PSChildName -eq 'IPAll') { Set-ItemProperty -LiteralPath $key.PSPath -Name TcpDynamicPorts -Value ''; Set-ItemProperty -LiteralPath $key.PSPath -Name TcpPort -Value '14330'; continue }
  $ip = Get-ItemProperty -LiteralPath $key.PSPath
  if ($ip.PSObject.Properties.Name -contains 'IpAddress') {
    $enabled = if ($ip.IpAddress -in @('127.0.0.1','::1')) { 1 } else { 0 }
    Set-ItemProperty -LiteralPath $key.PSPath -Name Enabled -Value $enabled
    Set-ItemProperty -LiteralPath $key.PSPath -Name TcpDynamicPorts -Value ''
    Set-ItemProperty -LiteralPath $key.PSPath -Name TcpPort -Value '14330'
  }
}
$serviceName = 'MSSQL$MCIEXPRESS'
$service = Get-Service -Name $serviceName
if ($service.Status -eq 'Running') { Restart-Service -Name $serviceName } else { Start-Service -Name $serviceName }
(Get-Service -Name $serviceName).WaitForStatus('Running',[TimeSpan]::FromSeconds(45))
Add-Type -AssemblyName System.Data
function Open-Connection([string]$database) {
  $connection = New-Object System.Data.SqlClient.SqlConnection
  $connection.ConnectionString = 'Server=localhost\MCIEXPRESS;Database='+$database+';Integrated Security=True;Encrypt=True;TrustServerCertificate=True;Connection Timeout=20'
  $connection.Open(); return $connection
}
function Invoke-Sql($connection,[string]$sql,$parameters=@{}) {
  $command = $connection.CreateCommand(); $command.CommandText=$sql; $command.CommandTimeout=60
  foreach ($entry in $parameters.GetEnumerator()) { $null=$command.Parameters.AddWithValue('@'+$entry.Key,$entry.Value) }
  try { return $command.ExecuteScalar() } finally { $command.Dispose() }
}
$master = Open-Connection 'master'
try {
  $exists = Invoke-Sql $master "SELECT COUNT(*) FROM sys.databases WHERE name=N'MciProductPilot'"
  if ($exists -eq 0) {
    $null = Invoke-Sql $master 'CREATE DATABASE [MciProductPilot] COLLATE Turkish_100_CI_AS'
    $database = Open-Connection 'MciProductPilot'
    try { $null=Invoke-Sql $database "EXEC sys.sp_addextendedproperty @name=N'MciPilotWorkspace', @value=@workspace" @{workspace=$projectPath} } finally { $database.Dispose() }
  } else {
    $database = Open-Connection 'MciProductPilot'
    try { $owner=Invoke-Sql $database "SELECT CONVERT(nvarchar(4000),value) FROM sys.extended_properties WHERE class=0 AND name=N'MciPilotWorkspace'" } finally { $database.Dispose() }
    if ($owner -ne $projectPath) { throw 'Ayni isimde baska bir veritabani var. Mevcut veritabanina mudahale edilmedi.' }
  }
  # Uctan uca SQL testleri pilot urunlerine veri yazmaz; ayri bos test DB.
  $testExists=Invoke-Sql $master "SELECT COUNT(*) FROM sys.databases WHERE name=N'MciProductTest'"
  if ($testExists -eq 0) {
    $null=Invoke-Sql $master 'CREATE DATABASE [MciProductTest] COLLATE Turkish_100_CI_AS'
    $testDb=Open-Connection 'MciProductTest'
    try { $null=Invoke-Sql $testDb "EXEC sys.sp_addextendedproperty @name=N'MciPilotWorkspace', @value=@workspace" @{workspace=$projectPath} } finally {$testDb.Dispose()}
  } else {
    $testDb=Open-Connection 'MciProductTest'
    try {$testOwner=Invoke-Sql $testDb "SELECT CONVERT(nvarchar(4000),value) FROM sys.extended_properties WHERE class=0 AND name=N'MciPilotWorkspace'"} finally {$testDb.Dispose()}
    if ($testOwner -ne $projectPath) {throw 'Test DB baska bir projeye ait; degisiklik yapilmadi.'}
  }
  if (Test-Path -LiteralPath $envPath) {
    Write-Output '.env mevcut; parolalar degistirilmedi. Baglantiyi dogrulamak icin pnpm db:status kullanin.'
  } else {
    function New-Password { $bytes=New-Object byte[] 32; $rng=[Security.Cryptography.RandomNumberGenerator]::Create(); $rng.GetBytes($bytes); $rng.Dispose(); return 'Mci!'+[Convert]::ToBase64String($bytes) }
    $appPassword=New-Password; $migrationPassword=New-Password
    foreach ($item in @(@{name='mci_pilot';password=$appPassword},@{name='mci_migration';password=$migrationPassword})) {
      $null=Invoke-Sql $master "IF EXISTS(SELECT 1 FROM sys.server_principals WHERE name=@login) THROW 51000,'Pilot login adi zaten var; parola degistirilmedi.',1; DECLARE @sql nvarchar(max)=N'CREATE LOGIN '+QUOTENAME(@login)+N' WITH PASSWORD='+QUOTENAME(@password,CHAR(39))+N', CHECK_POLICY=ON, CHECK_EXPIRATION=OFF'; EXEC sys.sp_executesql @sql;" @{login=$item.name;password=$item.password}
    }
    $database=Open-Connection 'MciProductPilot'
    try { $null=Invoke-Sql $database "CREATE USER [mci_pilot] FOR LOGIN [mci_pilot]; ALTER ROLE [db_datareader] ADD MEMBER [mci_pilot]; ALTER ROLE [db_datawriter] ADD MEMBER [mci_pilot]; CREATE USER [mci_migration] FOR LOGIN [mci_migration]; ALTER ROLE [db_owner] ADD MEMBER [mci_migration];" } finally {$database.Dispose()}
    $testDb=Open-Connection 'MciProductTest'
    try {$null=Invoke-Sql $testDb "CREATE USER [mci_pilot] FOR LOGIN [mci_pilot]; ALTER ROLE [db_datareader] ADD MEMBER [mci_pilot]; ALTER ROLE [db_datawriter] ADD MEMBER [mci_pilot]; CREATE USER [mci_migration] FOR LOGIN [mci_migration]; ALTER ROLE [db_owner] ADD MEMBER [mci_migration];"} finally {$testDb.Dispose()}
    @('DB_HOST=127.0.0.1','DB_PORT=14330','DB_NAME=MciProductPilot','DB_USER=mci_pilot',('DB_PASSWORD='+$appPassword),'DB_MIGRATION_USER=mci_migration',('DB_MIGRATION_PASSWORD='+$migrationPassword),'DB_ENCRYPT=true','DB_TRUST_CERTIFICATE=true','API_HOST=127.0.0.1','API_PORT=3100','PILOT_LOCAL_ONLY=true') | Set-Content -LiteralPath $envPath -Encoding ascii
    Write-Output 'Yerel .env hazir. Parolalar ekrana yazilmadi. Uygulama hesabi sysadmin/DDL yetkili degil.'
  }
  Write-Output 'MCIEXPRESS servisi ve MciProductPilot hazir. Simdi proje klasorunde pnpm db:migrate, ardindan pnpm dev calistirin.'
} finally { $master.Dispose() }
