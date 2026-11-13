param([string]$Server='.',[string]$Database='MikroDesktop_SBACNC')
$ErrorActionPreference='Stop'
$builder=New-Object System.Data.SqlClient.SqlConnectionStringBuilder
$builder['Data Source']=$Server
$builder['Initial Catalog']=$Database
$builder['Integrated Security']=$true
$builder['TrustServerCertificate']=$true
$builder['Connect Timeout']=8
$builder['Application Name']='MciReadOnlyInspection'
$connection=New-Object System.Data.SqlClient.SqlConnection $builder.ConnectionString
function Read-Sql([string]$Sql){
 $command=$connection.CreateCommand();$command.CommandText=$Sql;$command.CommandTimeout=30
 try {$adapter=New-Object System.Data.SqlClient.SqlDataAdapter $command;$table=New-Object System.Data.DataTable;[void]$adapter.Fill($table);return @($table|Select-Object * -ExcludeProperty RowError,RowState,Table,ItemArray,HasErrors)} finally {$command.Dispose()}
}
try{
 $connection.Open()
 # Only SELECT statements and a fixed production-table allowlist are used. No restore,
 # database setting changes, login changes, or writes to Mikro are performed.
 $status=Read-Sql "SELECT DB_NAME() AS databaseName,CONVERT(nvarchar(128),SERVERPROPERTY('ServerName')) AS serverName,CONVERT(nvarchar(128),SERVERPROPERTY('ProductVersion')) AS sqlVersion,CONVERT(nvarchar(128),DATABASEPROPERTYEX(DB_NAME(),'Status')) AS status,CONVERT(nvarchar(128),DATABASEPROPERTYEX(DB_NAME(),'UserAccess')) AS userAccess"
 $metadata=Read-Sql "SELECT t.name AS tableName,c.column_id AS position,c.name AS columnName,ty.name AS dataType,c.max_length AS maxBytes,c.is_nullable AS nullable FROM sys.tables t JOIN sys.schemas s ON s.schema_id=t.schema_id JOIN sys.columns c ON c.object_id=t.object_id JOIN sys.types ty ON ty.user_type_id=c.user_type_id WHERE s.name=N'dbo' AND t.name IN(N'STOKLAR',N'URETIM_OPERASYONLARI',N'IS_MERKEZLERI',N'URUN_ROTALARI',N'URUN_RECETELERI',N'URETIM_OPERASYON_DETAYLARI') ORDER BY t.name,c.column_id"
 $tables=@()
 foreach($name in @('STOKLAR','URETIM_OPERASYONLARI','IS_MERKEZLERI','URUN_ROTALARI','URUN_RECETELERI','URETIM_OPERASYON_DETAYLARI')){
  if(@($metadata|Where-Object {$_.tableName -eq $name}).Count){$count=Read-Sql "SELECT COUNT_BIG(*) AS [rowCount] FROM [dbo].[$name]";$tables+=@{name=$name;rows=$count[0].rowCount}}
 }
 $samples=@{}
 if(@($metadata|Where-Object {$_.columnName -eq 'Op_Kodu'}).Count){$samples.operations=Read-Sql 'SELECT TOP (8) Op_Kodu,Op_Aciklama FROM dbo.URETIM_OPERASYONLARI ORDER BY Op_Kodu'}
 if(@($metadata|Where-Object {$_.columnName -eq 'URt_RotaUrunKodu'}).Count){$samples.routes=Read-Sql 'SELECT TOP (6) URt_RotaUrunKodu,URt_cinsi,URt_SatirNo,URt_ID,URt_BagliRotaID,URt_OpKod,URt_IsmerkeziveyaGrupKod,URt_SabitHazirlikSuresi,URt_DegiskenOperasyonSuresi,URt_UretimMiktari FROM dbo.URUN_ROTALARI ORDER BY URt_RotaUrunKodu,URt_cinsi,URt_SatirNo'}
 $report=[ordered]@{inspectedAt=(Get-Date).ToString('o');access='SELECT only; Windows integrated connection';status=$status;tables=$tables;columns=$metadata;samples=$samples}
 $output=Join-Path (Split-Path -Parent $PSScriptRoot) ('.local\'+$Database+'-readonly-inspection.json')
 $report|ConvertTo-Json -Depth 8|Set-Content -LiteralPath $output -Encoding utf8
 [ordered]@{status=$status;tables=$tables;samples=$samples;report=$output}|ConvertTo-Json -Depth 6
}finally{$connection.Dispose()}


