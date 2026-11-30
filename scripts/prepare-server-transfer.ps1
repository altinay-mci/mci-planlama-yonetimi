param([string]$SqlInstance='localhost\MCIEXPRESS',[string]$Database='MciProductPilot',[string]$SqlServiceAccount='NT SERVICE\MSSQL$MCIEXPRESS')
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root=[IO.Path]::GetFullPath((Split-Path -Parent $PSScriptRoot))
$base=Join-Path $root '.local\server-transfer'
$stamp=Get-Date -Format 'yyyyMMdd-HHmmss'
$folder=Join-Path $base $stamp
$payload=Join-Path $folder 'payload'
if(Test-Path -LiteralPath $folder){throw 'Hedef klasör mevcut; üzerine yazılmaz.'}
New-Item -ItemType Directory -Path $payload -Force | Out-Null
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value
& icacls.exe $folder /inheritance:r /grant:r "*$($sid):(OI)(CI)F" '*S-1-5-18:(OI)(CI)F' '*S-1-5-32-544:(OI)(CI)F' | Out-Null
if($LASTEXITCODE -ne 0){throw 'Paket klasörünün erişimi kısıtlanamadı.'}
$conn=New-Object System.Data.SqlClient.SqlConnection "Server=$SqlInstance;Database=master;Integrated Security=True;Encrypt=True;TrustServerCertificate=True;Application Name=MciServerTransfer"
function Read-Sql([string]$sql){$cmd=$conn.CreateCommand();$cmd.CommandTimeout=600;$cmd.CommandText=$sql;$table=New-Object System.Data.DataTable;$ad=New-Object System.Data.SqlClient.SqlDataAdapter $cmd;[void]$ad.Fill($table);return ,$table}
function Exec-Sql([string]$sql){$cmd=$conn.CreateCommand();$cmd.CommandTimeout=600;$cmd.CommandText=$sql;[void]$cmd.ExecuteNonQuery()}
function Literal([string]$v){return "N'"+$v.Replace("'","''")+"'"}
function Ident([string]$v){return '['+$v.Replace(']',']]')+']'}
function Counts([string]$db){$tables=Read-Sql "SELECT s.name s,t.name t FROM $(Ident $db).sys.tables t JOIN $(Ident $db).sys.schemas s ON s.schema_id=t.schema_id ORDER BY s.name,t.name";$result=@();foreach($row in $tables.Rows){$count=Read-Sql "SELECT COUNT_BIG(*) n FROM $(Ident $db).$(Ident $row.s).$(Ident $row.t)";$result+=@{schema=[string]$row.s;table=[string]$row.t;rows=[long]$count.Rows[0].n}};return $result}
$stopped=@();$scratch=$null;$scratchCreated=$false
try{
 $conn.Open()
 $meta=Read-Sql "SELECT DB_ID($(Literal $Database)) id,CONVERT(nvarchar(128),SERVERPROPERTY('ProductVersion')) version,CONVERT(nvarchar(4000),SERVERPROPERTY('InstanceDefaultBackupPath')) backupPath"
 if($meta.Rows[0].id -is [DBNull]){throw 'Kaynak veritabanı bulunamadı.'}
 # Yalnız bu checkout'a ait LAN ve API süreçleri durdurulur. Vite açık kalabilir.
 foreach($relative in @('scripts\lan-server.mjs','apps\api\dist\main.js')){
  $target=Join-Path $root $relative
  $processes=@(Get-CimInstance Win32_Process | Where-Object {$_.Name -eq 'node.exe' -and $_.CommandLine -and $_.CommandLine.Contains($target)})
  foreach($process in $processes){$stopped+=@{relative=$relative;executable=$process.ExecutablePath};Stop-Process -Id $process.ProcessId -ErrorAction Stop}
 }
 Start-Sleep -Seconds 2
 $before=Counts $Database
 $dbFolder=Join-Path $payload 'database';New-Item -ItemType Directory -Path $dbFolder | Out-Null
 # SQL servisine yalnız bu yeni yedek klasöründe yazma izni verilir.
 $sqlSid=(New-Object Security.Principal.NTAccount($SqlServiceAccount)).Translate([Security.Principal.SecurityIdentifier]).Value
 foreach($parent in @($folder,$payload)){& icacls.exe $parent /grant "*$($sqlSid):RX" | Out-Null;if($LASTEXITCODE -ne 0){throw 'SQL yedek geçiş izni verilemedi.'}}
 & icacls.exe $dbFolder /grant "*$($sqlSid):(OI)(CI)M" | Out-Null
 if($LASTEXITCODE -ne 0){throw 'SQL yedek yazma izni verilemedi.'}
 $backup=Join-Path $dbFolder 'application.bak'
 if(Test-Path -LiteralPath $backup){throw 'SQL yedek hedefi zaten mevcut.'}
 Exec-Sql "BACKUP DATABASE $(Ident $Database) TO DISK=$(Literal $backup) WITH COPY_ONLY,CHECKSUM,INIT;"
 Exec-Sql "RESTORE VERIFYONLY FROM DISK=$(Literal $backup) WITH CHECKSUM;"
 # Yeni, benzersiz geçici DB üzerinde gerçek restore ve CHECKDB; mevcut DB'ye dokunulmaz.
 $scratch='MciTransferVerify_'+[guid]::NewGuid().ToString('N')
 if((Read-Sql "SELECT DB_ID($(Literal $scratch)) id").Rows[0].id -isnot [DBNull]){throw 'Doğrulama DB adı kullanımda.'}
 $locations=Read-Sql "SELECT CONVERT(nvarchar(4000),SERVERPROPERTY('InstanceDefaultDataPath')) dataPath,CONVERT(nvarchar(4000),SERVERPROPERTY('InstanceDefaultLogPath')) logPath"
 $list=Read-Sql "RESTORE FILELISTONLY FROM DISK=$(Literal $backup)"
 $moves=@();$n=0
 foreach($file in $list.Rows){$n++;if($file.Type -notin @('D','L')){throw 'Desteklenmeyen yedek dosya türü.'};$dir=if($file.Type -eq 'L'){$locations.Rows[0].logPath}else{$locations.Rows[0].dataPath};$ext=if($file.Type -eq 'L'){'.ldf'}else{'.mdf'};$dest=Join-Path $dir ($scratch+'_'+$n+$ext);$moves+="MOVE $(Literal $file.LogicalName) TO $(Literal $dest)"}
 Exec-Sql "RESTORE DATABASE $(Ident $scratch) FROM DISK=$(Literal $backup) WITH CHECKSUM,RECOVERY,$($moves -join ',');"
 $scratchCreated=$true
 Exec-Sql "DBCC CHECKDB ($(Literal $scratch)) WITH NO_INFOMSGS;"
 $restored=Counts $scratch
 if(($before|ConvertTo-Json -Depth 5 -Compress) -ne ($restored|ConvertTo-Json -Depth 5 -Compress)){throw 'Kaynak ve geri yüklenen tablo sayımları uyuşmuyor.'}
 $local=Join-Path $payload 'local-state';New-Item -ItemType Directory -Path $local | Out-Null
 $included=@()
 foreach($name in @('auth','lan','mikro-api','mikro-sql','offline','planning','planning-actions','view-preferences','accounting','management-sales')){ $source=Join-Path $root ".local\$name";if(Test-Path -LiteralPath $source){Copy-Item -LiteralPath $source -Destination $local -Recurse;$included+=$name}}
 foreach($name in @('stock-card-references.json')){$source=Join-Path $root ".local\$name";if(Test-Path -LiteralPath $source){Copy-Item -LiteralPath $source -Destination $local;$included+=$name}}
 Copy-Item -LiteralPath (Join-Path $root '.env') -Destination (Join-Path $payload 'source.env')
 Copy-Item -LiteralPath (Join-Path $root 'docs\114-sunucudaki-codex-promptu.md') -Destination (Join-Path $payload 'SUNUCUDA-CODEX-PROMPTU.md')
 $commit=(& git -C $root rev-parse HEAD | Out-String).Trim()
 $files=@(Get-ChildItem -LiteralPath $payload -File -Recurse | Sort-Object FullName | ForEach-Object {@{path=[IO.Path]::GetRelativePath($payload,$_.FullName).Replace('\','/');bytes=$_.Length;sha256=(Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant()}})
 $manifest=[ordered]@{format=1;createdAt=(Get-Date).ToUniversalTime().ToString('o');codeCommit=$commit;database=$Database;sqlVersion=[string]$meta.Rows[0].version;verification=@{copyOnly=$true;checksum=$true;restoreVerifyOnly=$true;actualRestore=$true;checkDb=$true;tableCountsMatch=$true};tables=$before;localIncluded=$included;secretsPortable=$false;files=$files;notes=@('source.env ve LAN ayarları gizlidir; GitHub yüklenmez.','Mikro DPAPI sırları yeni Windows hesabında yeniden girilir.','Eski SQL onayları ve LAN runtime bilgisi yalnız arşivdir; yeniden kullanılmaz.','Bu paket yalnız uygulama DB yedeğini içerir; Mikro/WMS veritabanı yedeği değildir.')}
 $manifest|ConvertTo-Json -Depth 10 | Set-Content -LiteralPath (Join-Path $payload 'manifest.json') -Encoding utf8
 $zip=Join-Path $folder 'MCi-Sunucu-Tasima.zip'
 [IO.Compression.ZipFile]::CreateFromDirectory($payload,$zip,[IO.Compression.CompressionLevel]::Optimal,$false)
 # Zip içindeki her dosya bağımsız okunup aynı SHA256 ile doğrulanır.
 $archive=[IO.Compression.ZipFile]::OpenRead($zip)
 try{foreach($file in $files){$entry=$archive.GetEntry($file.path);if(!$entry){throw 'ZIP dosyası eksik.'};$stream=$entry.Open();$sha=[Security.Cryptography.SHA256]::Create();try{$actual=[Convert]::ToHexString($sha.ComputeHash($stream)).ToLowerInvariant();if($actual -ne $file.sha256){throw 'ZIP SHA256 doğrulaması başarısız.'}}finally{$sha.Dispose();$stream.Dispose()}}}finally{$archive.Dispose()}
 $zipHash=(Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLowerInvariant()
 "$zipHash  MCi-Sunucu-Tasima.zip" | Set-Content -LiteralPath (Join-Path $folder 'SHA256SUMS.txt') -Encoding ascii
 $manifest.verification.zipFilesMatch=$true
 $manifest | ConvertTo-Json -Depth 10 | Set-Content -LiteralPath (Join-Path $folder 'verification.json') -Encoding utf8
 Write-Output "Paket: $zip"
 Write-Output "SHA256: $zipHash"
 Write-Output "Doğrulandı: $($before.Count) tablo, gerçek restore, CHECKDB ve ZIP dosya hashleri."
}finally{
 if($scratchCreated){try{Exec-Sql "ALTER DATABASE $(Ident $scratch) SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE $(Ident $scratch);"}catch{Write-Warning "Geçici doğrulama DB temizlenemedi: $scratch"}}
 $conn.Dispose()
 # Kaynak uygulama eski durumuna getirilir; taşınma/canlı geçiş yapılmaz.
 foreach($entry in $stopped){if($entry.relative -eq 'apps\api\dist\main.js' -and ($stopped.relative -contains 'scripts\lan-server.mjs')){continue};$target=Join-Path $root $entry.relative;Start-Process -FilePath $entry.executable -ArgumentList ('"'+$target+'"') -WorkingDirectory $root -WindowStyle Hidden -RedirectStandardOutput (Join-Path $base ($stamp+'-'+[IO.Path]::GetFileName($target)+'.stdout.log')) -RedirectStandardError (Join-Path $base ($stamp+'-'+[IO.Path]::GetFileName($target)+'.stderr.log'))}
}
