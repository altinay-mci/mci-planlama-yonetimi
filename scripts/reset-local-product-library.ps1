param([Parameter(Mandatory=$true)][string]$VerifiedBackupFolder)
$ErrorActionPreference='Stop'
$root=[IO.Path]::GetFullPath((Split-Path -Parent $PSScriptRoot))
$backup=[IO.Path]::GetFullPath($VerifiedBackupFolder)
$expectedBase=Join-Path $root '.local\server-transfer\'
if(!$backup.StartsWith($expectedBase,[StringComparison]::OrdinalIgnoreCase)){throw 'Yedek çalışma alanının doğrulanmış yedek klasöründe olmalı.'}
$verification=Get-Content -LiteralPath (Join-Path $backup 'verification.json') -Raw | ConvertFrom-Json
if($verification.database -ne 'MciProductPilot' -or !$verification.verification.actualRestore -or !$verification.verification.checkDb -or !$verification.verification.zipFilesMatch){throw 'Geri yüklemesi doğrulanmış uygulama yedeği gerekli.'}
$zip=Join-Path $backup 'MCi-Sunucu-Tasima.zip'
$expectedHash=(Get-Content -LiteralPath (Join-Path $backup 'SHA256SUMS.txt') -Raw).Split(' ')[0].Trim()
if((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLowerInvariant() -ne $expectedHash){throw 'Yedek hash değeri değişti.'}
$archive=Join-Path $root ('.local\catalog-reset\'+(Get-Date -Format 'yyyyMMdd-HHmmss'))
New-Item -ItemType Directory -Path $archive | Out-Null
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value
& icacls.exe $archive /inheritance:r /grant:r "*$($sid):(OI)(CI)F" '*S-1-5-18:(OI)(CI)F' '*S-1-5-32-544:(OI)(CI)F' | Out-Null
if($LASTEXITCODE -ne 0){throw 'Arşiv erişim izni uygulanamadı.'}
$conn=New-Object System.Data.SqlClient.SqlConnection 'Server=localhost\MCIEXPRESS;Database=MciProductPilot;Integrated Security=True;Encrypt=True;TrustServerCertificate=True;Application Name=MciLocalCatalogReset'
$stopped=@();$committed=$false
try{
 foreach($relative in @('scripts\lan-server.mjs','apps\api\dist\main.js')){
  $target=Join-Path $root $relative
  foreach($process in @(Get-CimInstance Win32_Process | Where-Object {$_.Name -eq 'node.exe' -and $_.CommandLine -and $_.CommandLine.Contains($target)})){
   $stopped+=@{relative=$relative;executable=$process.ExecutablePath};Stop-Process -Id $process.ProcessId -ErrorAction Stop
  }
 }
 $conn.Open();$cmd=$conn.CreateCommand();$cmd.CommandTimeout=120
 $cmd.CommandText=@'
SET XACT_ABORT ON;
IF DB_NAME()<>N'MciProductPilot' THROW 50000,N'Yanlış veritabanı.',1;
BEGIN TRANSACTION;
DECLARE @r int;
EXEC @r=sys.sp_getapplock @Resource=N'MCI_PRODUCT_WRITE',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=15000;
IF @r<0 THROW 50000,N'Ürün kayıt kilidi alınamadı.',1;
IF EXISTS(SELECT 1 FROM ProductionRecipe r JOIN ProductionCard o ON o.id=r.outputCardId JOIN ProductionCard c ON c.id=r.componentId WHERE o.stage='raw' AND c.stage IN('semi','blank')) THROW 50000,N'Hammadde reçetesinde üretim kartı bağımlılığı var; işlem iptal edildi.',1;
DECLARE @counts TABLE(kind nvarchar(60),removed int);
DELETE l FROM ProductionRecipeLine l JOIN ProductionRecipe r ON r.id=l.recipeId LEFT JOIN ProductionCard c ON c.id=r.outputCardId WHERE r.outputProductId IS NOT NULL OR c.stage IN('semi','blank');
INSERT @counts VALUES(N'RecipeLines',@@ROWCOUNT);
DELETE r FROM ProductionRoute r LEFT JOIN ProductionCard c ON c.id=r.outputCardId WHERE r.outputProductId IS NOT NULL OR c.stage IN('semi','blank');
INSERT @counts VALUES(N'Routes',@@ROWCOUNT);
DELETE FROM ProductionLink;
INSERT @counts VALUES(N'Links',@@ROWCOUNT);
DELETE r FROM ProductionRecipe r LEFT JOIN ProductionCard c ON c.id=r.outputCardId WHERE r.outputProductId IS NOT NULL OR c.stage IN('semi','blank');
INSERT @counts VALUES(N'Recipes',@@ROWCOUNT);
DELETE t FROM ProductionTemplate t JOIN ProductionCard c ON c.id=t.componentId WHERE c.stage IN('semi','blank');
INSERT @counts VALUES(N'Templates',@@ROWCOUNT);
UPDATE ChangeLog SET productId=NULL WHERE productId IS NOT NULL;
DELETE FROM GenerationBatch;
INSERT @counts VALUES(N'GenerationBatches',@@ROWCOUNT);
INSERT @counts SELECT N'Finished',COUNT(*) FROM Product;
INSERT @counts SELECT N'Semi',COUNT(*) FROM ProductionCard WHERE stage='semi';
INSERT @counts SELECT N'Blank',COUNT(*) FROM ProductionCard WHERE stage='blank';
DELETE FROM Product;
DELETE FROM ProductionCard WHERE stage IN('semi','blank');
DELETE FROM ProductFamily;
INSERT @counts VALUES(N'Families',@@ROWCOUNT);
DELETE FROM ProductionExternalStock WHERE kind IN('stock-semi','stock-blank');
INSERT @counts VALUES(N'ExternalStockCache',@@ROWCOUNT);
DECLARE @details nvarchar(max)=(SELECT kind,removed FROM @counts FOR JSON PATH);
INSERT ChangeLog(id,productId,role,action,detailsJson,createdAt) VALUES(NEWID(),NULL,N'planlama',N'LOCAL_CATALOG_RESET',@details,SYSUTCDATETIME());
COMMIT TRANSACTION;
SELECT kind,removed FROM @counts;
SELECT (SELECT COUNT(*) FROM Product) finished,(SELECT COUNT(*) FROM ProductionCard WHERE stage='semi') semi,(SELECT COUNT(*) FROM ProductionCard WHERE stage='blank') blank,(SELECT COUNT(*) FROM ProductionCard WHERE stage='raw') raw,(SELECT COUNT(*) FROM ProductionReference) referenceCount;
'@
 $dataset=New-Object System.Data.DataSet;$adapter=New-Object System.Data.SqlClient.SqlDataAdapter $cmd;[void]$adapter.Fill($dataset);$committed=$true
 $removed=@($dataset.Tables[0].Rows | ForEach-Object {@{kind=[string]$_.kind;removed=[int]$_.removed}})
 $after=$dataset.Tables[1].Rows[0];$report=@{backup=$zip;sha256=$expectedHash;removed=$removed;remaining=@{finished=[int]$after.finished;semi=[int]$after.semi;blank=[int]$after.blank;raw=[int]$after.raw;references=[int]$after.referenceCount};mikroChanged=$false}
 foreach($name in @('planning','planning-actions','offline')){
  $source=[IO.Path]::GetFullPath((Join-Path $root ".local\$name"));$destination=[IO.Path]::GetFullPath((Join-Path $archive $name))
  if(!$source.StartsWith((Join-Path $root '.local\'),[StringComparison]::OrdinalIgnoreCase) -or !$destination.StartsWith($archive+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Arşiv hedefi doğrulanamadı.'}
  if(Test-Path -LiteralPath $source){Move-Item -LiteralPath $source -Destination $destination}
 }
 $report|ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $archive 'result.json') -Encoding utf8
 $report|ConvertTo-Json -Depth 8
}finally{
 $conn.Dispose()
 foreach($entry in $stopped){if($entry.relative -eq 'apps\api\dist\main.js' -and ($stopped.relative -contains 'scripts\lan-server.mjs')){continue};$target=Join-Path $root $entry.relative;Start-Process -FilePath $entry.executable -ArgumentList ('"'+$target+'"') -WorkingDirectory $root -WindowStyle Hidden -RedirectStandardOutput (Join-Path $archive ([IO.Path]::GetFileName($target)+'.stdout.log')) -RedirectStandardError (Join-Path $archive ([IO.Path]::GetFileName($target)+'.stderr.log'))}
 if(!$committed){Write-Warning 'Katalog temizliği tamamlanmadı; işlem geri alındı.'}
}
