$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$dir=Join-Path $root '.local\lan'
try{
 $identity=[Security.Principal.WindowsIdentity]::GetCurrent();$principal=New-Object Security.Principal.WindowsPrincipal $identity
 if(-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){throw 'Windows güvenlik duvarı için yönetici onayı gerekiyor.'}
 $config=Get-Content (Join-Path $dir 'config.json') -Raw|ConvertFrom-Json
 if($config.host -ne '192.168.1.120' -or $config.port -ne 8443 -or $config.subnet -ne '192.168.1.0/24'){throw 'İncelenen ağ ayarları değişmiş; güvenlik duvarı otomatik açılmadı.'}
 $name='MCi-Product-LAN-Test-8443'
 $existing=Get-NetFirewallRule -Name $name -ErrorAction SilentlyContinue
 if(-not $existing){New-NetFirewallRule -Name $name -DisplayName 'MCi urun yonetimi - yerel ag HTTPS testi' -Group 'MCi-Product-LAN-Test' -Direction Inbound -Action Allow -Enabled True -Profile Any -Protocol TCP -LocalPort 8443 -LocalAddress $config.host -RemoteAddress $config.subnet -Program (Get-Command node.exe).Source -EdgeTraversalPolicy Block | Out-Null}
 $rule=Get-NetFirewallRule -Name $name
 $address=$rule|Get-NetFirewallAddressFilter
 $port=$rule|Get-NetFirewallPortFilter
 $app=$rule|Get-NetFirewallApplicationFilter
 if($rule.Group -ne 'MCi-Product-LAN-Test' -or $rule.Enabled -ne 'True' -or $rule.Action -ne 'Allow' -or $port.LocalPort -ne '8443' -or $address.LocalAddress -ne $config.host -or (@($address.RemoteAddress).Count -ne 1 -or $address.RemoteAddress -notin @($config.subnet,'192.168.1.0/255.255.255.0'))){throw 'Kural beklenen yerel ağ sınırlarıyla eşleşmiyor.'}
 [ordered]@{ok=$true;at=[DateTimeOffset]::Now.ToString('o');name=$name;localAddress=$address.LocalAddress;remoteAddress=$address.RemoteAddress;port=$port.LocalPort;program=$app.Program}|ConvertTo-Json -Depth 4|Set-Content (Join-Path $dir 'firewall-result.json') -Encoding utf8
}catch{[ordered]@{ok=$false;at=[DateTimeOffset]::Now.ToString('o');error=$_.Exception.Message}|ConvertTo-Json|Set-Content (Join-Path $dir 'firewall-result.json') -Encoding utf8;exit 1}
