$ErrorActionPreference='Stop'
$c=New-Object System.Data.SqlClient.SqlConnection 'Server=.;Database=MikroDesktop_SBACNC;Integrated Security=True;TrustServerCertificate=True;Application Name=MciConsumableReadOnly'
function Read-Sql([string]$sql){$cmd=$c.CreateCommand();$cmd.CommandText=$sql;$cmd.CommandTimeout=30;try{$a=New-Object System.Data.SqlClient.SqlDataAdapter $cmd;$t=New-Object System.Data.DataTable;[void]$a.Fill($t);return @($t|Select-Object * -ExcludeProperty RowError,RowState,Table,ItemArray,HasErrors)}finally{$cmd.Dispose()}}
try{$c.Open();$data=[ordered]@{database='MikroDesktop_SBACNC';at=[DateTimeOffset]::Now.ToString('o');access='SELECT only';stockType=7;officialDescription='Tüketim Malzemesi'}
$data.rows=Read-Sql 'SELECT sto_Guid AS guid,sto_kod AS code,sto_isim AS name,sto_cins AS stockType,sto_birim1_ad AS unit1,sto_birim1_katsayi AS factor1,sto_birim2_ad AS unit2,sto_birim2_katsayi AS factor2,sto_birim3_ad AS unit3,sto_birim3_katsayi AS factor3,sto_birim4_ad AS unit4,sto_birim4_katsayi AS factor4,sto_pasif_fl AS inactive,sto_iptal AS cancelled FROM dbo.STOKLAR WHERE sto_cins=7 ORDER BY sto_kod'
$data.otherClass=Read-Sql 'SELECT sto_kod AS code,sto_isim AS name,sto_cins AS stockType,sto_birim1_ad AS unit FROM dbo.STOKLAR WHERE sto_cins=6 ORDER BY sto_kod'
$data.recipeUsage=Read-Sql 'SELECT COUNT_BIG(*) AS [rows] FROM dbo.URUN_RECETELERI r JOIN dbo.STOKLAR s ON s.sto_kod=r.rec_tuketim_kod WHERE s.sto_cins=7 AND r.rec_tuketim_tur=0'
$data.operationRecipeUsage=Read-Sql 'SELECT COUNT_BIG(*) AS [rows] FROM dbo.OPERASYON_RECETELERI r JOIN dbo.STOKLAR s ON s.sto_kod=r.opr_tuketim_kodu WHERE s.sto_cins=7'
$data|ConvertTo-Json -Depth 7|Set-Content .local/MikroDesktop_SBACNC-consumable-catalog.json -Encoding utf8
[ordered]@{total=$data.rows.Count;active=@($data.rows|Where-Object {-not $_.inactive -and -not $_.cancelled}).Count;units=@($data.rows|Group-Object unit1|Select-Object Name,Count);otherClass=$data.otherClass;recipeUsage=$data.recipeUsage;operationRecipeUsage=$data.operationRecipeUsage;samples=@($data.rows|Select-Object -First 12 code,name,unit1)}|ConvertTo-Json -Depth 6
}finally{$c.Dispose()}
