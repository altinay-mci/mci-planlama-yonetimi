$ErrorActionPreference='Stop'
$c=New-Object System.Data.SqlClient.SqlConnection 'Server=.;Database=MikroDesktop_SBACNC;Integrated Security=True;TrustServerCertificate=True;Application Name=MciReadOnlyRecipePlanning'
function Read-Sql([string]$sql){$cmd=$c.CreateCommand();$cmd.CommandText=$sql;$cmd.CommandTimeout=60;try{$a=New-Object System.Data.SqlClient.SqlDataAdapter $cmd;$t=New-Object System.Data.DataTable;[void]$a.Fill($t);return @($t|Select-Object * -ExcludeProperty RowError,RowState,Table,ItemArray,HasErrors)}finally{$cmd.Dispose()}}
try{$c.Open();$data=[ordered]@{database='MikroDesktop_SBACNC';access='SELECT only';at=[DateTimeOffset]::Now.ToString('o')}
$data.recipeFields=Read-Sql 'SELECT rec_Guid,rec_tarih,rec_aciklama,rec_satir_acik,rec_depono,rec_baslama_tarihi,rec_bitis_tarihi,rec_alt_tukkod1,rec_alt_1_katsayi,rec_alt_tukkod2,rec_alt_2_katsayi,rec_alt_tukkod3,rec_alt_3_katsayi,rec_alt_tukkod4,rec_alt_4_katsayi,rec_alt_tukkod5,rec_alt_5_katsayi,rec_alt_tukbirim1,rec_alt_tukbirim2,rec_alt_tukbirim3,rec_alt_tukbirim4,rec_alt_tukbirim5,rec_PlanlamaTipi,rec_eklenme_sarti,rec_miktar_fonksiyon_adi FROM dbo.URUN_RECETELERI'
$data.routeSettings=Read-Sql 'SELECT URt_OperasyonSureCarpani AS multiplier,URt_OperasyonTekrarSayisi AS repeats,URt_CikisPartiMiktari AS batch,COUNT_BIG(*) AS total FROM dbo.URUN_ROTALARI GROUP BY URt_OperasyonSureCarpani,URt_OperasyonTekrarSayisi,URt_CikisPartiMiktari'
$data.recipeRevisionTables=Read-Sql "SELECT t.name,p.rows FROM sys.tables t JOIN sys.partitions p ON p.object_id=t.object_id AND p.index_id IN(0,1) WHERE t.name LIKE '%RECETE%REV%'"
$data|ConvertTo-Json -Depth 8 -Compress|Set-Content .local/MikroDesktop_SBACNC-recipe-extra.json -Encoding utf8
[ordered]@{recipeExtraRows=$data.recipeFields.Count;routeSettings=$data.routeSettings;revisionTables=$data.recipeRevisionTables}|ConvertTo-Json -Depth 6
}finally{$c.Dispose()}
