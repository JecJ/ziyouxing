param([string]$AppId='app.ziyouxing.blueglass',[string]$Title='自由行',[int]$X=0,[int]$Y=0,[switch]$Server)
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[System.Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes,Accessibility
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class ZyxTaskbar {
 [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern IntPtr FindWindow(string cls,string name);
 [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern IntPtr FindWindowEx(IntPtr parent,IntPtr after,string cls,string name);
 [DllImport("user32.dll")] public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr value);
}
'@
Add-Type -ReferencedAssemblies Accessibility @"
using System;using System.Collections.Generic;using System.Runtime.InteropServices;using Accessibility;
public class ZyxTaskbarLegacy {
 [DllImport("user32.dll",CharSet=CharSet.Unicode)]static extern IntPtr FindWindow(string c,string n);
 [DllImport("user32.dll")]static extern bool EnumChildWindows(IntPtr h,EnumProc callback,IntPtr p);delegate bool EnumProc(IntPtr h,IntPtr p);
 [DllImport("user32.dll",CharSet=CharSet.Unicode)]static extern int GetClassName(IntPtr h,System.Text.StringBuilder s,int n);
 [DllImport("oleacc.dll")]static extern int AccessibleObjectFromWindow(IntPtr h,uint id,ref Guid iid,[MarshalAs(UnmanagedType.Interface)]out IAccessible a);
 [DllImport("oleacc.dll")]static extern int AccessibleChildren(IAccessible a,int start,int count,[Out,MarshalAs(UnmanagedType.LPArray,SizeParamIndex=2)]object[] children,out int actual);
 public class Item{public string name;public int x,y,width,height;} public static List<Item> Scan(IntPtr bar){var output=new List<Item>();EnumChildWindows(bar,delegate(IntPtr h,IntPtr p){var s=new System.Text.StringBuilder(200);GetClassName(h,s,200);if(s.ToString()=="MSTaskListWClass"){Guid iid=new Guid("618736e0-3c3d-11cf-810c-00aa00389b71");IAccessible a;if(AccessibleObjectFromWindow(h,0xfffffffc,ref iid,out a)==0){try{Walk(a,output,0);}finally{Marshal.ReleaseComObject(a);}}}return true;},IntPtr.Zero);return output;}
 static void Add(IAccessible a,object child,List<Item> output){try{int role=Convert.ToInt32(a.get_accRole(child));if(role!=43&&role!=57&&role!=34)return;int state=Convert.ToInt32(a.get_accState(child));if((state&0x18000)!=0)return;string name=a.get_accName(child);if(String.IsNullOrEmpty(name))return;int x,y,w,h;a.accLocation(out x,out y,out w,out h,child);if(w>0&&h>0)output.Add(new Item{name=name,x=x,y=y,width=w,height=h});}catch{}}
 static void Walk(IAccessible a,List<Item> output,int depth){if(depth>6)return;Add(a,0,output);int n=Math.Min(a.accChildCount,512),actual;if(n<=0)return;object[] children=new object[n];if(AccessibleChildren(a,0,n,children,out actual)!=0)return;for(int i=0;i<actual;i++){IAccessible next=children[i] as IAccessible;if(next!=null){try{Walk(next,output,depth+1);}finally{Marshal.ReleaseComObject(next);}}else Add(a,children[i],output);}}
}
"@
try{[void][ZyxTaskbar]::SetThreadDpiAwarenessContext([IntPtr](-4))}catch{}
function Rect($r){return @{x=[int][Math]::Round($r.Left);y=[int][Math]::Round($r.Top);width=[int][Math]::Round($r.Width);height=[int][Math]::Round($r.Height)}}
function Get-TaskbarTarget {
$handles=@();$primary=[ZyxTaskbar]::FindWindow('Shell_TrayWnd',$null)
if($primary -ne [IntPtr]::Zero){$handles+=,$primary}
$after=[IntPtr]::Zero
while($true){$after=[ZyxTaskbar]::FindWindowEx([IntPtr]::Zero,$after,'Shell_SecondaryTrayWnd',$null);if($after -eq [IntPtr]::Zero){break};$handles+=,$after}
$best=$null;$bestScore=-1e30
foreach($handle in $handles){
 try{
  $root=[System.Windows.Automation.AutomationElement]::FromHandle($handle);$bar=$root.Current.BoundingRectangle
  if($bar.Width -le 0 -or $bar.Height -le 0){continue}
  $distance=[Math]::Pow(($bar.Left+$bar.Width/2)-$X,2)+[Math]::Pow(($bar.Top+$bar.Height/2)-$Y,2)
  $buttons=$root.FindAll([System.Windows.Automation.TreeScope]::Descendants,[System.Windows.Automation.Condition]::TrueCondition)
  foreach($button in $buttons){
   try{
    $info=$button.Current;$id=$info.AutomationId;$name=$info.Name;$score=0
    if($id -and $id.IndexOf($AppId,[StringComparison]::OrdinalIgnoreCase) -ge 0){$score=100}
    else{$score=Match-TaskbarName $name}
    if($score -eq 0){continue}
    $rect=$info.BoundingRectangle;if($rect.Width -le 0 -or $rect.Height -le 0 -or $info.IsOffscreen){continue}
    $score-= $distance/1e12
    if($score -gt $bestScore){$bestScore=$score;$best=@{source='taskbar-button';rect=(Rect $rect)}}
   }catch{}
  }
 }catch{}
 try{foreach($item in [ZyxTaskbarLegacy]::Scan($handle)){
  if(!(Match-TaskbarName $item.name)){continue}
  $score=(Match-TaskbarName $item.name)-5-$distance/1e12
  if($score -gt $bestScore){$bestScore=$score;$best=@{source='taskbar-button-msaa';rect=@{x=$item.x;y=$item.y;width=$item.width;height=$item.height}}}
 }}catch{}
}
return $best
}
function Match-TaskbarName([string]$name){
 if(!$name){return 0}
 $rank=70
 foreach($alias in @('自由行·蓝光','自由行 · 蓝光',$Title,'自由行')){
  $rank-=10
  if(!$alias){continue}
  if($name.Equals($alias,[StringComparison]::OrdinalIgnoreCase)){return $rank}
  foreach($suffix in @(' - ','，',',',' · ',' ·','·蓝光')){if($name.StartsWith($alias+$suffix,[StringComparison]::OrdinalIgnoreCase)){return $rank}}
 }
 return 0
}
if($Server){
 [Console]::WriteLine('{"ready":true}')
 while($null -ne ($line=[Console]::ReadLine())){
  try{$q=$line|ConvertFrom-Json;$X=[int]$q.x;$Y=[int]$q.y;$result=Get-TaskbarTarget;[Console]::WriteLine((@{id=$q.id;result=$result}|ConvertTo-Json -Depth 5 -Compress))}
  catch{[Console]::WriteLine('{"id":'+$q.id+',"result":null}')}
 }
}else{
 $best=Get-TaskbarTarget
 if($null -ne $best){$best|ConvertTo-Json -Depth 5 -Compress}else{'null'}
}
