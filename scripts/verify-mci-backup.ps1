param([Parameter(Mandatory=$true)][string]$BackupPath)
$ErrorActionPreference='Stop'
$c=New-Object System.Data.SqlClient.SqlConnection 'Server=localhost\MCIEXPRESS;Database=master;Integrated Security=True;Encrypt=True;TrustServerCertificate=True;Connection Timeout=15;Application Name=MciBackupVerifyOnly'
try{$c.Open();$cmd=$c.CreateCommand();$cmd.CommandTimeout=60;$cmd.CommandText='RESTORE VERIFYONLY FROM DISK=@backup WITH CHECKSUM;';[void]$cmd.Parameters.AddWithValue('@backup',$BackupPath);[void]$cmd.ExecuteNonQuery();Write-Output 'PASS COPY_ONLY yedek CHECKSUM ile doğrulandı; geri yükleme yapılmadı.'}finally{$c.Dispose()}
