param([string]$AppId='app.ziyouxing.blueglass',[string]$Title='自由行',[int]$X=0,[int]$Y=0)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class ZyxTaskbar {
 [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern IntPtr FindWindow(string cls,string name);
 [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern IntPtr FindWindowEx(IntPtr parent,IntPtr after,string cls,string name);
 [DllImport("user32.dll")] public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr value);
}
'@
try{[void][ZyxTaskbar]::SetThreadDpiAwarenessContext([IntPtr](-4))}catch{}
function Rect($r){return @{x=[int][Math]::Round($r.Left);y=[int][Math]::Round($r.Top);width=[int][Math]::Round($r.Width);height=[int][Math]::Round($r.Height)}}
$handles=@();$primary=[ZyxTaskbar]::FindWindow('Shell_TrayWnd',$null)
if($primary -ne [IntPtr]::Zero){$handles+=,$primary}
$after=[IntPtr]::Zero
while($true){$after=[ZyxTaskbar]::FindWindowEx([IntPtr]::Zero,$after,'Shell_SecondaryTrayWnd',$null);if($after -eq [IntPtr]::Zero){break};$handles+=,$after}
$best=$null;$bestScore=-1e30;$nearest=$null;$nearestDistance=[double]::PositiveInfinity
foreach($handle in $handles){
 try{
  $root=[System.Windows.Automation.AutomationElement]::FromHandle($handle);$bar=$root.Current.BoundingRectangle
  if($bar.Width -le 0 -or $bar.Height -le 0){continue}
  $distance=[Math]::Pow(($bar.Left+$bar.Width/2)-$X,2)+[Math]::Pow(($bar.Top+$bar.Height/2)-$Y,2)
  if($distance -lt $nearestDistance){$nearestDistance=$distance;$nearest=Rect $bar}
  $condition=[System.Windows.Automation.PropertyCondition]::new([System.Windows.Automation.AutomationElement]::ControlTypeProperty,[System.Windows.Automation.ControlType]::Button)
  $buttons=$root.FindAll([System.Windows.Automation.TreeScope]::Descendants,$condition)
  foreach($button in $buttons){
   try{
    $info=$button.Current;$id=$info.AutomationId;$name=$info.Name;$score=0
    if($id -and $id.IndexOf($AppId,[StringComparison]::OrdinalIgnoreCase) -ge 0){$score=100}
    elseif($Title -and ($name -eq $Title -or $name.StartsWith($Title+' ',[StringComparison]::OrdinalIgnoreCase) -or $name.StartsWith($Title+'，',[StringComparison]::OrdinalIgnoreCase))){$score=50}
    if($score -eq 0){continue}
    $rect=$info.BoundingRectangle;if($rect.Width -le 0 -or $rect.Height -le 0 -or $info.IsOffscreen){continue}
    $score-= $distance/1e12
    if($score -gt $bestScore){$bestScore=$score;$best=@{source='taskbar-button';rect=(Rect $rect)}}
   }catch{}
  }
 }catch{}
}
if($null -ne $best){$best | ConvertTo-Json -Compress}
elseif($null -ne $nearest){@{source='taskbar-area';rect=$nearest} | ConvertTo-Json -Compress}
else{'null'}
