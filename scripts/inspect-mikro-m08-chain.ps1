$ErrorActionPreference='Stop'
$c=New-Object System.Data.SqlClient.SqlConnection 'Server=.;Database=MikroDesktop_SBACNC;Integrated Security=True;TrustServerCertificate=True;Application Name=MciM08ReadOnlyInspection'
function Read-Sql([string]$sql){$cmd=$c.CreateCommand();$cmd.CommandText=$sql;$cmd.CommandTimeout=30;try{$a=New-Object System.Data.SqlClient.SqlDataAdapter $cmd;$t=New-Object System.Data.DataTable;[void]$a.Fill($t);return @($t|Select-Object * -ExcludeProperty RowError,RowState,Table,ItemArray,HasErrors)}finally{$cmd.Dispose()}}
try{$c.Open();$data=[ordered]@{database='MikroDesktop_SBACNC';at=[DateTimeOffset]::Now.ToString('o');access='SELECT only';finished='180747032080008'}
$data.recipes=Read-Sql "SELECT * FROM dbo.URUN_RECETELERI WHERE rec_anakod IN(N'180747032080008',N'7470-32080008',N'HL-BL-HSS-M08') ORDER BY rec_anakod,rec_cinsi,rec_satirno"
$data.stocks=Read-Sql "SELECT sto_Guid,sto_kod,sto_isim,sto_yabanci_isim,sto_kisa_ismi,sto_cins,sto_birim1_ad,sto_birim1_katsayi,sto_birim2_ad,sto_birim2_katsayi,sto_pasif_fl,sto_iptal FROM dbo.STOKLAR WHERE sto_kod IN(N'180747032080008',N'7470-32080008',N'HL-BL-HSS-M08',N'B-S705-Ø8,7',N'B-S705-Ø8,8') ORDER BY sto_kod"
$data.routes=Read-Sql "SELECT * FROM dbo.URUN_ROTALARI WHERE URt_RotaUrunKodu IN(N'180747032080008',N'7470-32080008',N'HL-BL-HSS-M08') ORDER BY URt_RotaUrunKodu,URt_cinsi,URt_SatirNo"
$data.operations=Read-Sql "SELECT * FROM dbo.URETIM_OPERASYONLARI WHERE Op_Kodu IN(SELECT URt_OpKod FROM dbo.URUN_ROTALARI WHERE URt_RotaUrunKodu IN(N'180747032080008',N'7470-32080008',N'HL-BL-HSS-M08')) ORDER BY Op_Kodu"
$data.operationDetails=Read-Sql "SELECT * FROM dbo.URETIM_OPERASYON_DETAYLARI WHERE Opd_OpKodu IN(SELECT URt_OpKod FROM dbo.URUN_ROTALARI WHERE URt_RotaUrunKodu IN(N'180747032080008',N'7470-32080008',N'HL-BL-HSS-M08')) ORDER BY Opd_OpKodu,Opd_SatirNo"
$data.routeDetails=Read-Sql "SELECT * FROM dbo.URUN_ROTA_DETAYLARI WHERE urd_BagliRota_uid IN(SELECT URt_Guid FROM dbo.URUN_ROTALARI WHERE URt_RotaUrunKodu IN(N'180747032080008',N'7470-32080008',N'HL-BL-HSS-M08'))"
$data.workCenters=Read-Sql "SELECT IsM_Kodu AS code,IsM_Aciklama AS name,IsM_GrupKodu1 AS group1,IsM_GrupKodu2 AS group2,IsM_GrupKodu3 AS group3,IsM_GrupKodu4 AS group4,IsM_GrupKodu5 AS group5 FROM dbo.IS_MERKEZLERI ORDER BY IsM_Kodu"
$data.workCenterGroups=Read-Sql "SELECT imgr_kod AS code,imgr_isim AS name FROM dbo.ISMERKEZI_GRUPLARI ORDER BY imgr_kod"
$data.functions=Read-Sql "SELECT o.name,m.definition FROM sys.objects o JOIN sys.sql_modules m ON m.object_id=o.object_id WHERE o.name IN(N'fn_RotaOperasyonu',N'fn_RotaYonetimi',N'fn_UrunTahminiUretimSuresi')"
$data|ConvertTo-Json -Depth 9|Set-Content .local/MikroDesktop_SBACNC-M08-chain.json -Encoding utf8
[ordered]@{stocks=$data.stocks;recipeRows=$data.recipes.Count;routeRows=$data.routes.Count;functionDefinitions=$data.functions}|ConvertTo-Json -Depth 5
}finally{$c.Dispose()}
