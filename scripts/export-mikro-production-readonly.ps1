param([string]$Server='.',[string]$Database='MikroDesktop_SBACNC')
$ErrorActionPreference='Stop'
if($Database -ne 'MikroDesktop_SBACNC'){throw 'Bu inceleme yalnız doğrulanan Mikro test kopyası içindir.'}
$b=New-Object System.Data.SqlClient.SqlConnectionStringBuilder
$b['Data Source']=$Server;$b['Initial Catalog']=$Database;$b['Integrated Security']=$true;$b['TrustServerCertificate']=$true;$b['Connect Timeout']=8;$b['Application Name']='MciProductionReadOnlyAnalysis'
$c=New-Object System.Data.SqlClient.SqlConnection $b.ConnectionString
function Read-Sql([string]$sql){$cmd=$c.CreateCommand();$cmd.CommandText=$sql;$cmd.CommandTimeout=45;try{$a=New-Object System.Data.SqlClient.SqlDataAdapter $cmd;$t=New-Object System.Data.DataTable;[void]$a.Fill($t);return @($t|Select-Object * -ExcludeProperty RowError,RowState,Table,ItemArray,HasErrors)}finally{$cmd.Dispose()}}
try{
 $c.Open();$data=[ordered]@{at=(Get-Date).ToString('o');database=$Database;access='SELECT only; production allowlist; no credentials exported'}
 $queries=[ordered]@{
 stocks='SELECT sto_kod AS code,sto_isim AS name,sto_kisa_ismi AS shortName,sto_yabanci_isim AS nameEn,sto_cins AS stockType,sto_birim1_ad AS unit1,sto_birim1_katsayi AS factor1,sto_birim2_ad AS unit2,sto_birim2_katsayi AS factor2,sto_birim3_ad AS unit3,sto_birim3_katsayi AS factor3,sto_birim4_ad AS unit4,sto_birim4_katsayi AS factor4,sto_pasif_fl AS inactive,sto_iptal AS cancelled FROM dbo.STOKLAR ORDER BY sto_kod'
 operations='SELECT Op_Kodu AS code,Op_Aciklama AS name,Op_Birimi AS unit,Op_UrunGirisOlustur AS productReceipt,Op_UretimeSevkOlustur AS materialIssue,Op_AraOperasyon AS intermediate,Op_ZamanPlanlamasiYapilacak AS planning,Op_iptal AS cancelled FROM dbo.URETIM_OPERASYONLARI ORDER BY Op_Kodu'
 workCenters='SELECT IsM_Kodu AS code,IsM_Aciklama AS name,IsM_GrupKodu1 AS group1,IsM_GrupKodu2 AS group2,IsM_GrupKodu3 AS group3,IsM_GrupKodu4 AS group4,IsM_GrupKodu5 AS group5,IsM_MakinaKodu AS machine,IsM_HizZamanBirimi AS speedTimeUnit,IsM_iptal AS cancelled FROM dbo.IS_MERKEZLERI ORDER BY IsM_Kodu'
 workCenterGroups='SELECT imgr_kod AS code,imgr_isim AS name FROM dbo.ISMERKEZI_GRUPLARI ORDER BY imgr_kod'
 routes='SELECT URt_Guid AS guid,URt_RotaUrunKodu AS code,URt_cinsi AS kind,URt_SatirNo AS line,URt_ID AS id,URt_BagliRotaID AS nextId,URt_OpKod AS operation,URt_RotaIsMerkeziveSureTespitTipi AS durationSource,URt_ismerkezi_tipi AS centerType,URt_IsmerkeziveyaGrupKod AS center,URt_SabitHazirlikSuresi AS setup,URt_DegiskenOperasyonSuresi AS duration,URt_SabitOperasyonSuresi AS fixedDuration,URt_UretimMiktari AS quantity,URt_Aciklama AS description,URt_iptal AS cancelled FROM dbo.URUN_ROTALARI ORDER BY URt_RotaUrunKodu,URt_cinsi,URt_SatirNo'
 routeDetails='SELECT urd_BagliRota_uid AS routeGuid,urd_DetaySatirNo AS line,urd_ismerkezi_tipi AS centerType,urd_IsmerkeziveyaGrupKod AS center,urd_SabitHazirlikSuresi AS setup,urd_DegiskenOperasyonSuresi AS duration,urd_UretimMiktari AS quantity FROM dbo.URUN_ROTA_DETAYLARI ORDER BY urd_BagliRota_uid,urd_DetaySatirNo'
 operationDetails='SELECT Opd_OpKodu AS operation,Opd_SatirNo AS line,Opd_ismerkezi_tipi AS centerType,Opd_IsmerkeziorGrupKod AS center,Opd_SabitHazirlikSuresi AS setup,Opd_OperasyonSuresi AS duration,Opd_UretimMiktari AS quantity FROM dbo.URETIM_OPERASYON_DETAYLARI ORDER BY Opd_OpKodu,Opd_SatirNo'
 recipes='SELECT rec_Guid AS guid,rec_anakod AS code,rec_tanimkod AS definition,rec_anatipi AS outputType,rec_cinsi AS kind,rec_anabirim AS outputUnit,rec_anamiktar AS outputQuantity,rec_tuketim_tur AS componentType,rec_tuketim_kod AS component,rec_tuketim_tanim_kodu AS componentDefinition,rec_tuketim_recete_cinsi AS componentKind,rec_tuketim_miktar AS componentQuantity,rec_tuketim_birim AS componentUnit,rec_uretim_tuketim AS movement,rec_satirno AS line,rec_fireyuzde AS scrap,rec_safha_no AS phase,rec_safha_turu AS phaseType,rec_iptal AS cancelled FROM dbo.URUN_RECETELERI ORDER BY rec_anakod,rec_cinsi,rec_satirno'
 operationRecipes='SELECT opr_operasyon_kodu AS operation,opr_tuketim_kodu AS component,opr_tuketim_miktari AS quantity,opr_tuketim_birim AS unit,opr_hesap_tipi AS calculation,opr_ana_miktar_sure AS baseQuantityTime,opr_uretim_tuketim AS movement,opr_satirno AS line,opr_sarf_turu AS consumptionType FROM dbo.OPERASYON_RECETELERI ORDER BY opr_operasyon_kodu,opr_satirno'
 }
 foreach($key in $queries.Keys){$data[$key]=@(Read-Sql $queries[$key]);Write-Output "$key : $($data[$key].Count)"}
 $output=Join-Path (Split-Path -Parent $PSScriptRoot) ('.local\'+$Database+'-production-readonly-data.json')
 $data|ConvertTo-Json -Depth 7 -Compress|Set-Content -LiteralPath $output -Encoding utf8
 Write-Output "Saved: $output"
}finally{$c.Dispose()}
