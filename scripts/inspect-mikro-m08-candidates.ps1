$ErrorActionPreference='Stop'
$c=New-Object System.Data.SqlClient.SqlConnection 'Server=.;Database=MikroDesktop_SBACNC;Integrated Security=True;TrustServerCertificate=True;Application Name=MciM08ReadOnlyInspection'
function Read-Sql([string]$sql){$cmd=$c.CreateCommand();$cmd.CommandText=$sql;$cmd.CommandTimeout=30;try{$a=New-Object System.Data.SqlClient.SqlDataAdapter $cmd;$t=New-Object System.Data.DataTable;[void]$a.Fill($t);return @($t|Select-Object * -ExcludeProperty RowError,RowState,Table,ItemArray,HasErrors)}finally{$cmd.Dispose()}}
try{$c.Open();$data=[ordered]@{database='MikroDesktop_SBACNC';at=[DateTimeOffset]::Now.ToString('o');access='SELECT only'}
$data.candidates=Read-Sql "SELECT TOP (30) f.rec_anakod AS finishedCode,s.sto_isim AS finishedName,f.rec_tuketim_kod AS semiCode,b.rec_tuketim_kod AS blankCode FROM dbo.URUN_RECETELERI f JOIN dbo.URUN_RECETELERI b ON b.rec_anakod=f.rec_tuketim_kod AND b.rec_cinsi=0 AND b.rec_iptal=0 JOIN dbo.STOKLAR s ON s.sto_kod=f.rec_anakod WHERE b.rec_tuketim_kod=N'HL-BL-HSS-M08' AND f.rec_cinsi=0 AND f.rec_iptal=0 AND s.sto_iptal=0 AND s.sto_pasif_fl=0 AND f.rec_anakod LIKE '180%' ORDER BY CASE WHEN s.sto_isim LIKE '%6HX%' THEN 0 ELSE 1 END,f.rec_anakod"
$data.functions=Read-Sql "SELECT SCHEMA_NAME(schema_id) AS schemaName,name,type_desc,OBJECTPROPERTY(object_id,'IsEncrypted') AS encrypted FROM sys.objects WHERE type IN ('FN','IF','TF','V','P') AND (name LIKE '%Rota%' OR name LIKE '%Operasyon%Sure%' OR name LIKE '%Uretim%Sure%') ORDER BY name"
$data|ConvertTo-Json -Depth 7|Set-Content .local/MikroDesktop_SBACNC-M08-candidates.json -Encoding utf8
$data|ConvertTo-Json -Depth 7
}finally{$c.Dispose()}
