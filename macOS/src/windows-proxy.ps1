param([ValidateSet('read','set','restore')][string]$Action,[string]$Backup,[int]$Port)
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.UTF8Encoding]::new()
$key='HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings'
$names=@('ProxyEnable','ProxyServer','ProxyOverride','AutoConfigURL','AutoDetect')
if($Action -eq 'read') {
  $p=Get-ItemProperty -LiteralPath $key
  $values=@{}
  foreach($n in $names){$prop=$p.PSObject.Properties[$n];$values[$n]=@{exists=($null -ne $prop);value=$(if($null -ne $prop){$prop.Value}else{$null})}}
  $values | ConvertTo-Json -Depth 5 -Compress
  exit
}
if($Action -eq 'set') {
  if($Port -lt 1024 -or $Port -gt 65535){throw 'Invalid proxy port'}
  New-ItemProperty -LiteralPath $key -Name ProxyEnable -Value 1 -PropertyType DWord -Force | Out-Null
  New-ItemProperty -LiteralPath $key -Name ProxyServer -Value "127.0.0.1:$Port" -PropertyType String -Force | Out-Null
  New-ItemProperty -LiteralPath $key -Name ProxyOverride -Value '<local>;localhost;127.*;10.*;192.168.*' -PropertyType String -Force | Out-Null
  Remove-ItemProperty -LiteralPath $key -Name AutoConfigURL -ErrorAction SilentlyContinue
  New-ItemProperty -LiteralPath $key -Name AutoDetect -Value 0 -PropertyType DWord -Force | Out-Null
}else{
  $values=Get-Content -LiteralPath $Backup -Raw -Encoding UTF8 | ConvertFrom-Json
  foreach($n in $names){
    $v=$values.$n
    if($v.exists){$kind=if($n -in @('ProxyEnable','AutoDetect')){'DWord'}else{'String'};New-ItemProperty -LiteralPath $key -Name $n -Value $v.value -PropertyType $kind -Force | Out-Null}
    else{Remove-ItemProperty -LiteralPath $key -Name $n -ErrorAction SilentlyContinue}
  }
}
Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public class ZyxInternet { [DllImport("wininet.dll",SetLastError=true)] public static extern bool InternetSetOption(IntPtr h,int o,IntPtr b,int l); }'
[void][ZyxInternet]::InternetSetOption([IntPtr]::Zero,39,[IntPtr]::Zero,0)
[void][ZyxInternet]::InternetSetOption([IntPtr]::Zero,37,[IntPtr]::Zero,0)
