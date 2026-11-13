param([Parameter(Mandatory=$true)][string]$BackupPath)
$ErrorActionPreference='Stop'
$connection=New-Object System.Data.SqlClient.SqlConnection 'Server=.\MCIEXPRESS;Database=master;Integrated Security=True;TrustServerCertificate=True;Application Name=MciVerifyProductResetBackup'
try{$connection.Open();$command=$connection.CreateCommand();$command.CommandTimeout=120;$command.CommandText='RESTORE VERIFYONLY FROM DISK=@file WITH CHECKSUM;';[void]$command.Parameters.AddWithValue('@file',$BackupPath);[void]$command.ExecuteNonQuery();Write-Output 'Backup VERIFYONLY/CHECKSUM passed with Windows authentication.'}finally{$connection.Dispose()}
