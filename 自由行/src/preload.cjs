const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('zyx',{
  invoke:(action,payload)=>ipcRenderer.invoke('zyx:action',action,payload),
  subscribe:(cb)=>{const handler=(_,data)=>cb(data);ipcRenderer.on('zyx:state',handler);return()=>ipcRenderer.removeListener('zyx:state',handler);}
});
