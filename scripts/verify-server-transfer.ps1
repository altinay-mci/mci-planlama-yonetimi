param([Parameter(Mandatory=$true)][string]$Package,[Parameter(Mandatory=$true)][ValidatePattern('^[a-fA-F0-9]{64}$')][string]$ExpectedSha256)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
if((Get-FileHash -LiteralPath $Package -Algorithm SHA256).Hash -ne $ExpectedSha256){throw 'Paket SHA256 eşleşmiyor; açılmadı.'}
$zip=[IO.Compression.ZipFile]::OpenRead([IO.Path]::GetFullPath($Package))
try{
 foreach($entry in $zip.Entries){if($entry.FullName -match '(^/|^\\|^[a-zA-Z]:|(^|[/\\])\.\.([/\\]|$))'){throw 'Güvensiz arşiv yolu.'}}
 $entry=$zip.GetEntry('manifest.json');if(!$entry){throw 'Manifest bulunamadı.'}
 $reader=New-Object IO.StreamReader($entry.Open());try{$manifest=$reader.ReadToEnd()|ConvertFrom-Json}finally{$reader.Dispose()}
 if($manifest.format -ne 1){throw 'Paket sürümü desteklenmiyor.'}
 if(@($manifest.files.path|Select-Object -Unique).Count -ne $manifest.files.Count){throw 'Yinelenen manifest yolu.'}
 $fileEntries=@($zip.Entries | Where-Object {-not $_.FullName.EndsWith('/')})
 if($fileEntries.Count -ne $manifest.files.Count+1){throw 'Manifest dışında dosya var veya dosya eksik.'}
 foreach($file in $manifest.files){$entry=$zip.GetEntry($file.path);if(!$entry -or $entry.Length -ne $file.bytes){throw 'Dosya eksik veya uzunluğu farklı.'};$stream=$entry.Open();$sha=[Security.Cryptography.SHA256]::Create();try{$actual=[Convert]::ToHexString($sha.ComputeHash($stream)).ToLowerInvariant();if($actual -ne $file.sha256){throw 'Dosya SHA256 eşleşmiyor.'}}finally{$sha.Dispose();$stream.Dispose()}}
 Write-Output "PASS: Paket ve $($manifest.files.Count) dosyanın SHA256 değerleri doğrulandı."
 Write-Output "Kaynak DB: $($manifest.database); SQL: $($manifest.sqlVersion); kod: $($manifest.codeCommit)"
 Write-Output 'Veri yazılmadı veya arşiv açılmadı. .env ve yerel kayıtlar gizli tutulmalıdır.'
}finally{$zip.Dispose()}
