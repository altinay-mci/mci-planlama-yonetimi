$ErrorActionPreference='Stop'
$connection=New-Object System.Data.SqlClient.SqlConnection 'Server=.;Database=MikroDesktop_SBACNC;Integrated Security=True;TrustServerCertificate=True;Application Name=MciReadOnlySpecialCatalog'
try {
 $connection.Open();$command=$connection.CreateCommand();$command.CommandText="SELECT sto_Guid AS guid,sto_kod AS code,sto_isim AS name,sto_birim1_ad AS unit,CASE WHEN sto_kod LIKE '%-BL-%' OR sto_kod LIKE '%-BL' OR sto_isim LIKE '%Blank%' THEN 'blank' ELSE 'semi' END AS stage FROM dbo.STOKLAR WHERE sto_cins=3 AND sto_iptal=0 AND sto_pasif_fl=0 ORDER BY sto_kod; SELECT r.rec_anakod AS semiCode,r.rec_tuketim_kod AS blankCode,r.rec_tuketim_miktar AS quantity,r.rec_anamiktar AS outputQuantity FROM dbo.URUN_RECETELERI r JOIN dbo.STOKLAR s ON s.sto_kod=r.rec_tuketim_kod WHERE r.rec_cinsi=0 AND r.rec_iptal=0 AND r.rec_uretim_tuketim=0 AND s.sto_cins=3 AND s.sto_iptal=0 AND (s.sto_kod LIKE '%-BL-%' OR s.sto_kod LIKE '%-BL' OR s.sto_isim LIKE '%Blank%');"
 $command.CommandTimeout=45;$adapter=New-Object System.Data.SqlClient.SqlDataAdapter $command;$set=New-Object System.Data.DataSet;[void]$adapter.Fill($set)
 $stocks=@($set.Tables[0]|Select-Object guid,code,name,unit,stage);$recipes=@($set.Tables[1]|Select-Object semiCode,blankCode,quantity,outputQuantity)
 [ordered]@{database='MikroDesktop_SBACNC';access='SELECT only';at=[DateTimeOffset]::Now.ToString('o');stocks=$stocks;recipes=$recipes}|ConvertTo-Json -Depth 6 -Compress|Set-Content .local/mikro-special-catalog.json -Encoding utf8
 Write-Output "SELECT-only catalog: $($stocks.Count) cards / $($recipes.Count) Blank relations"
}finally{$connection.Dispose()}
