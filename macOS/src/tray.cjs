const {isMac}=require('./platform.cjs');
function trayStatus(state,runtime){
  const connected=runtime.status==='connected';
  const kind=connected?(state.settings.tun?'tun':'connected'):'off';
  return {kind,icon:`tray-${kind}.ico`,label:runtime.busy?'正在切换连接…':connected?(state.settings.tun?'已连接 · TUN 模式':'已连接'):'未连接'};
}
function trayMenu(state,runtime,handlers){
  const connected=runtime.status==='connected',enabled=!runtime.busy&&!handlers.busy;
  return [
    {label:'打开自由行',click:handlers.show},
    {type:'separator'},
    {label:'连接开关',type:'checkbox',checked:connected,enabled,click:()=>handlers.run(connected?'disconnect':'connect')},
    {label:'TUN 模式',type:'checkbox',checked:state.settings.tun,enabled:enabled&&!isMac,click:()=>handlers.setting({tun:!state.settings.tun})},
    {type:'separator'},
    ...[['smart','规则模式（智能分流）'],['global','全局代理'],['direct','全部直连']].map(([mode,label])=>({label,type:'radio',checked:state.settings.mode===mode,enabled,click:()=>handlers.setting({mode})})),
    {type:'separator'},
    {label:'退出自由行',click:handlers.quit}
  ];
}
module.exports={trayStatus,trayMenu};
