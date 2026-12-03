const {contextBridge,ipcRenderer}=require('electron');contextBridge.exposeInMainWorld('Native',{post:message=>ipcRenderer.send('android-preview',message)});
