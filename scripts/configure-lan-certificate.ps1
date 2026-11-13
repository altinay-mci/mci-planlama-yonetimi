$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$dir=Join-Path $root '.local\lan'
$config=Get-Content (Join-Path $dir 'config.json') -Raw|ConvertFrom-Json
if(Test-Path (Join-Path $dir 'server.pfx')){Write-Output 'Mevcut HTTPS sertifikası korundu.';exit}
$cert=New-SelfSignedCertificate -Type Custom -Subject "CN=MCi Yerel Ag Test" -FriendlyName 'MCi LAN Test' -CertStoreLocation 'Cert:\CurrentUser\My' -KeyAlgorithm RSA -KeyLength 3072 -KeyExportPolicy Exportable -HashAlgorithm SHA256 -NotAfter (Get-Date).AddYears(1) -TextExtension @("2.5.29.17={text}DNS=$env:COMPUTERNAME&DNS=localhost&IPAddress=$($config.host)",'2.5.29.37={text}1.3.6.1.5.5.7.3.1')
$password=ConvertTo-SecureString $config.pfxPassphrase -AsPlainText -Force
Export-PfxCertificate -Cert $cert -FilePath (Join-Path $dir 'server.pfx') -Password $password -CryptoAlgorithmOption AES256_SHA256 | Out-Null
Export-Certificate -Cert $cert -FilePath (Join-Path $dir 'mci-ekip.cer') | Out-Null
$pem="-----BEGIN CERTIFICATE-----`n"+[Convert]::ToBase64String($cert.RawData,[Base64FormattingOptions]::InsertLineBreaks)+"`n-----END CERTIFICATE-----`n"
[IO.File]::WriteAllText((Join-Path $dir 'server-cert.pem'),$pem)
[ordered]@{thumbprint=$cert.Thumbprint;expires=$cert.NotAfter.ToString('o');host=$config.host}|ConvertTo-Json|Set-Content (Join-Path $dir 'certificate-info.json') -Encoding utf8
Write-Output "HTTPS sertifikası hazır: $($config.host)"
