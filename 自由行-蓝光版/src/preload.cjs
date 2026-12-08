const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('zyx',{
  windowControl:(action,options)=>ipcRenderer.invoke('zyx:window',action,options),
  onWindowState:cb=>{const h=(_,value)=>cb(value);ipcRenderer.on('zyx:window-state',h);return()=>ipcRenderer.removeListener('zyx:window-state',h);},
  invoke:(action,payload)=>ipcRenderer.invoke('zyx:action',action,payload),
  subscribe:(cb)=>{const handler=(_,data)=>cb(data);ipcRenderer.on('zyx:state',handler);return()=>ipcRenderer.removeListener('zyx:state',handler);}
});
