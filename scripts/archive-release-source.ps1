$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root=[IO.Path]::GetFullPath((Split-Path -Parent $PSScriptRoot))
$stamp=Get-Date -Format 'yyyyMMdd-HHmmss'
$folder=Join-Path $root ".local\releases\$stamp"
New-Item -ItemType Directory -Path $folder | Out-Null
$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value
& icacls.exe $folder /inheritance:r /grant:r "*$($sid):(OI)(CI)F" '*S-1-5-18:(OI)(CI)F' '*S-1-5-32-544:(OI)(CI)F' | Out-Null
if($LASTEXITCODE -ne 0){throw 'Kaynak arşivi erişimi kısıtlanamadı.'}
$files=@(& git -C $root -c core.quotepath=false ls-files --cached --others --exclude-standard)
if($LASTEXITCODE -ne 0){throw 'Git dosya listesi alınamadı.'}
$zipPath=Join-Path $folder 'release-source.zip'
$archive=[IO.Compression.ZipFile]::Open($zipPath,[IO.Compression.ZipArchiveMode]::Create)
$manifest=@()
try{foreach($relative in ($files|Sort-Object -Unique)){
 if($relative -match '(^|/)(\.local|\.git|node_modules|dist)(/|$)' -or $relative -match '^\.env($|\.)' -or $relative -match '\.(pfx|key|bak|mdf|ldf)$'){continue}
 $source=[IO.Path]::GetFullPath((Join-Path $root $relative))
 if(-not $source.StartsWith($root+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Kaynak yolu çalışma alanı dışında.'}
 if(-not(Test-Path -LiteralPath $source -PathType Leaf)){continue}
 [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive,$source,$relative.Replace('\','/'),[IO.Compression.CompressionLevel]::Optimal)
 $manifest+=@{path=$relative;sha256=(Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash.ToLowerInvariant()}
}}finally{$archive.Dispose()}
@{createdAt=(Get-Date).ToUniversalTime().ToString('o');commit=(& git -C $root rev-parse HEAD);workingTreeChangesIncluded=$true;files=$manifest}|ConvertTo-Json -Depth 6|Set-Content -LiteralPath (Join-Path $folder 'source-manifest.json') -Encoding utf8
Get-FileHash -LiteralPath $zipPath -Algorithm SHA256 | Select-Object Hash,Path
Write-Output "$($manifest.Count) kaynak dosyası arşivlendi; GitHub'a gönderilmedi. Veri yedeği ayrı tutulmalıdır."
