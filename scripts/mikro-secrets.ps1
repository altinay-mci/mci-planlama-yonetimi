param([ValidateSet('Protect','Unprotect')][string]$Mode)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Security
$inputText=[Console]::In.ReadToEnd()
if($Mode -eq 'Protect'){
 $bytes=[System.Text.Encoding]::UTF8.GetBytes($inputText)
 $protected=[System.Security.Cryptography.ProtectedData]::Protect($bytes,$null,[System.Security.Cryptography.DataProtectionScope]::CurrentUser)
 [Console]::Out.Write([Convert]::ToBase64String($protected))
}else{
 $bytes=[System.Security.Cryptography.ProtectedData]::Unprotect([Convert]::FromBase64String($inputText),$null,[System.Security.Cryptography.DataProtectionScope]::CurrentUser)
 [Console]::Out.Write([System.Text.Encoding]::UTF8.GetString($bytes))
}
