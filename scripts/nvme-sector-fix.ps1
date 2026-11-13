param([switch]$Apply, [switch]$Undo)
$ErrorActionPreference = 'Stop'
$projectPath = Split-Path -Parent $PSScriptRoot
$localPath = Join-Path $projectPath '.local'
$backupPath = Join-Path $localPath 'nvme-sector-backup.json'
$registryPath = 'HKLM:\SYSTEM\CurrentControlSet\Services\stornvme\Parameters\Device'
$valueName = 'ForcedPhysicalSectorSizeInBytes'
$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal = New-Object Security.Principal.WindowsPrincipal($identity)
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Bu betigi Yonetici olarak acilmis PowerShell ile calistirin.' }
if ($Apply -and $Undo) { throw 'Apply ve Undo birlikte kullanilamaz.' }
$existing = Get-ItemProperty -LiteralPath $registryPath -Name $valueName -ErrorAction SilentlyContinue
if (-not $Apply -and -not $Undo) {
  Write-Output 'Salt okunur kontrol: Microsoft NVMe 4 KB sector emulasyonu.'
  & fsutil fsinfo sectorinfo C:
  Write-Output ('Mevcut deger: ' + ($existing.$valueName -join ';'))
  Write-Output 'Degisiklik yok. Uygulamak icin -Apply, geri almak icin -Undo kullanin.'
  exit 0
}
New-Item -ItemType Directory -Path $localPath -Force | Out-Null
if ($Undo) {
  if (-not (Test-Path -LiteralPath $backupPath)) { throw 'Onceden kaydedilmis deger yedegi bulunamadi.' }
  $backup = Get-Content -LiteralPath $backupPath -Raw | ConvertFrom-Json
  if ($backup.existed) { New-ItemProperty -LiteralPath $registryPath -Name $valueName -PropertyType MultiString -Value @($backup.value) -Force | Out-Null }
  else { Remove-ItemProperty -LiteralPath $registryPath -Name $valueName -ErrorAction SilentlyContinue }
  Write-Output 'Onceki deger geri yuklendi. Etkinlesmesi icin Windowsu kendiniz yeniden baslatin.'
  exit 0
}
if ($existing -and ($existing.$valueName -contains '* 4095')) { Write-Output '4 KB ayari zaten mevcut. Yeniden baslatma sonrasi sectorinfo ile dogrulayin.'; exit 0 }
if ($existing) { throw 'Onceden farkli bir ozel sector ayari var; otomatik olarak uzerine yazilmadi.' }
if (Test-Path -LiteralPath $backupPath) { throw 'Eski yedek var; uzerine yazilmadi. Mevcut/yedek durumu kontrol edin.' }
@{ existed = [bool]$existing; value = if ($existing) { @($existing.$valueName) } else { @() }; capturedAt = (Get-Date).ToString('o'); path = $registryPath; name = $valueName } | ConvertTo-Json | Set-Content -LiteralPath $backupPath -Encoding UTF8
if (Test-Path -LiteralPath $registryPath) { & reg.exe export 'HKLM\SYSTEM\CurrentControlSet\Services\stornvme\Parameters\Device' (Join-Path $localPath 'nvme-device-before.reg') /y | Out-Null }
New-Item -Path $registryPath -Force | Out-Null
New-ItemProperty -LiteralPath $registryPath -Name $valueName -PropertyType MultiString -Value '* 4095' -Force | Out-Null
Write-Output 'ForcedPhysicalSectorSizeInBytes = * 4095 kaydedildi. Yedek .local klasorunde.'
Write-Output 'Otomatik yeniden baslatma YAPILMADI. Degisikligin etkinlesmesi icin Windowsu kendiniz yeniden baslatin.'
# Microsoft: https://learn.microsoft.com/en-us/troubleshoot/sql/database-engine/database-file-operations/troubleshoot-os-4kb-disk-sector-size
