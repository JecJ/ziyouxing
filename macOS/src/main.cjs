const platform=require('./platform.cjs');
const {normalizeLanding}=require('./landing-proxy.cjs');
const {bridgeable,validateBridge,checkBridgeReferences}=require('./node-bridge.cjs');
const {NodeTester}=require('./node-tester.cjs');let nodeTester;
const {nodeEditData,editedNode}=require('./node-editor.cjs');
const {app,BrowserWindow,ipcMain,nativeTheme,dialog,safeStorage,Tray,Menu,nativeImage,powerMonitor,clipboard}=require('electron');
const fs=require('node:fs/promises');const path=require('node:path');const {randomUUID}=require('node:crypto');const {spawn,execFile}=require('node:child_process');const {promisify}=require('node:util');
const {suggestedName}=require('./subscription-name.cjs');
const {parseProfile,canXray}=require('./profiles.cjs');const {Runtime}=require('./runtime.cjs');
const {trayStatus,trayMenu}=require('./tray.cjs');
const {shareData}=require('./profile-share.cjs');
const {groupList,effectiveGroup,validGroup,saveGroup,deleteGroup,setExpansion,moveNodesGroup,reorderNode,reorderGroup,preserveNodeOrder}=require('./groups.cjs');
const {translate}=require('../ui/i18n.js');
const {rememberConnection,shouldResume,shouldShow}=require('./startup-state.cjs');
let updater;
let trayKey='';
let win,tray,runtime,state,storeFile,quitting=false,mutating=false;
if(platform.isMac)app.setPath('userData',path.join(app.getPath('appData'),'Ziyouxing-macOS'));
const smoke=process.argv.includes('--ui-smoke');
const smokeOut=process.env.ZYX_SMOKE_OUTPUT||path.resolve(__dirname,'../test-output');
if(smoke)app.setPath('userData',path.join(smokeOut,'ui-profile'));
const defaults=()=>({version:1,nodes:[],groups:[],selected:null,apps:[],rules:[],subscriptions:[],settings:{theme:'system',mode:'smart',tun:false,systemProxy:true,closeToTray:true,startAtLogin:false,silentStart:false,language:'zh-CN',localPort:57700}});
function publicState(){const groups=groupList(state),ids=new Set(groups.map(g=>g.id));return {nodes:state.nodes.map(n=>({id:n.id,name:n.name,source:n.source,groupId:effectiveGroup(n,ids),type:n.mihomo?.type||n.xray?.protocol,preference:n.preference,bridgeable:bridgeable(n),bridgeNodeId:n.bridgeNodeId||'',supportsMihomo:!!n.mihomo,supportsSingbox:require('./singbox.cjs').supports(n),supportsXray:canXray(n)})),groups,expandedGroups:state.expandedGroups??null,selected:state.selected,apps:state.apps,rules:state.rules,subscriptions:state.subscriptions.map(s=>({id:s.id,name:s.name,updatedAt:s.updatedAt,count:state.nodes.filter(n=>n.subscriptionId===s.id).length})),settings:state.settings,dark:nativeTheme.shouldUseDarkColors,runtime:runtime.snapshot(),version:require('../package.json').version,platform:process.platform};}
function emit(){if(win&&!win.isDestroyed())win.webContents.send('zyx:state',publicState());updateTray();}
async function trayAction(action,payload){
  if(mutating||runtime.busy)return;
  mutating=true;emit();
  try{
    await actions[action](payload);
  }catch(error){win.show();await dialog.showMessageBox(win,{type:'error',title:'自由行',message:runtime.cleanError(error)});}
  finally{mutating=false;emit();}
}
function trayImage(icon){const image=nativeImage.createFromPath(path.resolve(__dirname,'../assets',platform.isMac?icon.replace('.ico','.png'):icon));return platform.isMac?image.resize({width:18,height:18}):image;}
function updateTray(){
  if(!tray||tray.isDestroyed()||!state||!runtime)return;
  const status=trayStatus(state,runtime);
  const key=JSON.stringify([status.kind,status.label,state.settings.mode,state.settings.tun,runtime.busy,mutating,state.settings.language]);
  if(key===trayKey)return;trayKey=key;
  tray.setImage(trayImage(status.icon));
  tray.setToolTip(translate('自由行 · '+status.label,state.settings.language));
  tray.setContextMenu(Menu.buildFromTemplate(trayMenu(state,runtime,{busy:mutating,show:()=>{win.show();win.focus();},run:a=>void trayAction(a),setting:p=>void trayAction('settings',p),quit:()=>{quitting=true;app.quit();}}).map(item=>({...item,...(item.label?{label:translate(item.label,state.settings.language)}:{})}))));
}
async function save(){if(!safeStorage.isEncryptionAvailable())throw Error('系统凭据加密不可用，请先解锁 macOS 登录钥匙串');const encoded=safeStorage.encryptString(JSON.stringify(state));const temp=storeFile+'.tmp';await fs.writeFile(temp,encoded);await fs.rename(temp,storeFile);}
async function load(){try{const raw=await fs.readFile(storeFile);const stored=JSON.parse(safeStorage.decryptString(raw));return {...defaults(),...stored,settings:{...defaults().settings,...stored.settings}};}catch(e){if(e.code==='ENOENT')return defaults();throw Error('本地资料无法解密，请保留资料文件并检查 macOS 登录钥匙串是否已解锁。');}}
async function applyRoutingRules(rules,apps=state.apps){
  const previousApps=state.apps;
  const reconnect=runtime.status==='connected',previous=state.rules;
  await disconnectBeforeEdit();
  state.rules=rules;state.apps=apps;
  try{await save();}catch(error){state.rules=previous;state.apps=previousApps;throw error;}
  finally{if(reconnect)await runtime.start(state);}
}
async function disconnectBeforeEdit(){if(runtime.busy)throw Error('连接正在切换，请稍候');if(runtime.status==='connected')await runtime.stop();else runtime.nodeLatency.clear();}
function applyTheme(){nativeTheme.themeSource=state.settings.theme;win?.setBackgroundColor(nativeTheme.shouldUseDarkColors?'#10131b':'#f6f8fc');}
const {subscriptionText}=require('./subscription-fetch.cjs');

const actions={
  appUpdate(payload){return updater.action(payload);},
  shareData(p){return shareData(state,p);},
  copyShare(p){const data=shareData(state,p);clipboard.writeText(data.text);return {copied:true};},
  async reorderGroup(p){const result=reorderGroup(state,p);if(result.moved)await save();return result;},
  async reorderNode(p){const result=reorderNode(state,p);if(result.moved)await save();return result;},
  previewImport(p){const parsed=parseProfile(String(p.text||''),'扫码导入');return {count:parsed.nodes.length,name:parsed.nodes.length===1?parsed.nodes[0].name:'',names:parsed.nodes.map(n=>n.name)};},
  async moveNodesGroup(p){const result=moveNodesGroup(state,p);await save();return result;},
  state:()=>publicState(),
  async connect(){await runtime.start(state);state.resumeConnection=true;await save();return publicState();},
  async disconnect(){await runtime.stop();state.resumeConnection=false;await save();return publicState();},
  async importText(p){const parsed=parseProfile(String(p.text||''),String(p.name||'手动导入').slice(0,80));if(p.groupId!==undefined){validGroup(state,p.groupId);for(const n of parsed.nodes)n.groupId=p.groupId;}await disconnectBeforeEdit();state.nodes.push(...parsed.nodes);state.selected ||=parsed.nodes[0].id;await save();return {count:parsed.nodes.length,warnings:parsed.warnings};},
  async importFile(p={}){const result=await dialog.showOpenDialog(win,{title:'导入节点文件',properties:['openFile'],filters:[{name:'节点配置',extensions:['yaml','yml','json','txt']}]});if(result.canceled)return null;const file=result.filePaths[0];const stats=await fs.stat(file);if(stats.size>8*1024*1024)throw Error('文件超过 8 MB');return actions.importText({text:await fs.readFile(file,'utf8'),name:path.basename(file),...(p.groupId!==undefined?{groupId:p.groupId}:{})});},
  async addProxyIp(p){const v=normalizeLanding({...p,enabled:true});return actions.importText({name:p.name||'代理 IP',text:JSON.stringify({proxies:[{name:p.name||v.server,type:v.type,server:v.server,port:v.port,username:v.username,password:v.password,udp:v.type==='socks5'}]})});},
  async saveBridge(p){const n=validateBridge(state.nodes,p.id,String(p.bridgeNodeId||'')),reconnect=runtime.status==='connected';await disconnectBeforeEdit();if(p.bridgeNodeId)n.bridgeNodeId=p.bridgeNodeId;else delete n.bridgeNodeId;await save();if(reconnect)await runtime.start(state);},
  async saveGroup(p){const id=saveGroup(state,p);await save();return {id};},
  async deleteGroup(p){deleteGroup(state,p.id);await save();},
  async moveNodeGroup(p){validGroup(state,p.groupId);const n=state.nodes.find(n=>n.id===p.id);if(!n)throw Error('节点不存在');n.groupId=p.groupId;await save();},
  async renameNode(p){
    const i=state.nodes.findIndex(n=>n.id===p.id);
    if(i<0)throw Error('节点不存在');
    const name=typeof p.name==='string'?p.name.trim():'';
    if(!name||name.length>100||/[\x00-\x1f\x7f-\x9f]/.test(name))throw Error('请输入 1 至 100 个字符的节点名称');
    const old=state.nodes[i], next={...old,name};
    if(old.subscriptionId)next.subscriptionName=old.subscriptionName??old.name;
    state.nodes[i]=next;
    try{await save();}catch(error){state.nodes[i]=old;throw error;}
  },
  nodeEditData(p){return nodeEditData(state.nodes.find(n=>n.id===p.id));},
  async saveNode(p){const i=state.nodes.findIndex(n=>n.id===p.id);const next=editedNode(state.nodes[i],p);validateBridge(state.nodes.map(n=>n.id===next.id?next:n),next.id,next.bridgeNodeId);const reconnect=runtime.status==='connected';await disconnectBeforeEdit();state.nodes[i]=next;await save();if(reconnect)await runtime.start(state);},
  async groupExpansion(p){setExpansion(state,p.ids);await save();},
  async addSubscription(p){const url=String(p.url||''),response=await subscriptionText(url),manual=String(p.name||'').trim();const name=(manual||response.name).slice(0,80);const parsed=parseProfile(response.text,name);await disconnectBeforeEdit();const id=randomUUID();state.subscriptions.push({id,name,url,autoName:!manual,updatedAt:Date.now()});state.nodes.push(...parsed.nodes.map(n=>({...n,subscriptionId:id})));state.selected ||=parsed.nodes[0].id;await save();return {count:parsed.nodes.length,warnings:parsed.warnings};},
  async updateSubscription(p){const s=state.subscriptions.find(s=>s.id===p.id);if(!s)throw Error('订阅不存在');const response=await subscriptionText(s.url);const name=s.autoName===true&&response.recognized?response.name:s.name;const parsed=parseProfile(response.text,name);await disconnectBeforeEdit();
    const old=state.nodes.filter(n=>n.subscriptionId===s.id),selection=old.find(n=>n.id===state.selected)?.id;
    const used=new Set();for(const n of parsed.nodes){const prev=old.find(o=>(o.subscriptionName??o.name)===n.name&&!used.has(o.id));if(prev){used.add(prev.id);if(prev.subscriptionName){n.subscriptionName=n.name;n.name=prev.name;}n.id=prev.id;n.preference=prev.preference==='singbox'&&!require('./singbox.cjs').supports(n)?'auto':prev.preference;if(Object.hasOwn(prev,'groupId'))n.groupId=prev.groupId;if(prev.bridgeNodeId)n.bridgeNodeId=prev.bridgeNodeId;}n.subscriptionId=s.id;}
    const removed=new Set(old.filter(o=>!parsed.nodes.some(n=>n.id===o.id)).map(o=>o.id));
    checkBridgeReferences(state.nodes,removed);
    if(state.apps.some(a=>removed.has(a.nodeId)))throw Error('更新会移除应用指定的节点，请先修改应用规则。');
    state.nodes=preserveNodeOrder(state.nodes,state.nodes.filter(n=>n.subscriptionId!==s.id).concat(parsed.nodes));if(selection)state.selected=parsed.nodes.find(n=>n.id===selection)?.id||parsed.nodes[0].id;s.name=name;s.updatedAt=Date.now();await save();return {count:parsed.nodes.length,warnings:parsed.warnings};},
  async deleteSubscription(p){const ids=state.nodes.filter(n=>n.subscriptionId===p.id).map(n=>n.id);checkBridgeReferences(state.nodes,ids);if(state.apps.some(a=>ids.includes(a.nodeId)))throw Error('请先解除应用对该订阅节点的指定');await disconnectBeforeEdit();state.nodes=state.nodes.filter(n=>n.subscriptionId!==p.id);state.subscriptions=state.subscriptions.filter(s=>s.id!==p.id);if(ids.includes(state.selected))state.selected=state.nodes[0]?.id||null;await save();},
  async selectNode(p){if(!state.nodes.some(n=>n.id===p.id))throw Error('节点不存在');if(state.selected===p.id)return;if(runtime.busy)throw Error('连接正在切换，请稍候');if(runtime.status==='connected')await runtime.switchNode({...state,selected:p.id});state.selected=p.id;await save();},
  async nodePreference(p){const n=state.nodes.find(n=>n.id===p.id);if(!n||!['auto','mihomo','xray','singbox'].includes(p.preference))throw Error('设置无效');if(p.preference==='singbox'&&!require('./singbox.cjs').supports(n))throw Error('此节点不支持 sing-box');if(p.preference==='mihomo'&&!n.mihomo)throw Error('该节点仅支持 Xray');if(p.preference==='xray'&&!canXray(n))throw Error('该节点不能转换到 Xray');await disconnectBeforeEdit();n.preference=p.preference;await save();},
  async deleteNode(p){checkBridgeReferences(state.nodes,[p.id]);if(state.apps.some(a=>a.nodeId===p.id))throw Error('请先解除应用对该节点的指定');await disconnectBeforeEdit();state.nodes=state.nodes.filter(n=>n.id!==p.id);if(state.selected===p.id)state.selected=state.nodes[0]?.id||null;await save();},
  async testNode(p){if(!state.nodes.some(n=>n.id===p.id))throw Error('节点不存在');
    const isolated=()=>{nodeTester ||= new NodeTester(runtime.resourceDir);return nodeTester.run(structuredClone(state),p.id,p.kind||'delay');};
    return !p.kind||p.kind==='delay'?runtime.testLatency(p.id,isolated):isolated();},
  async chooseApp(){if(platform.isMac){const result=await dialog.showOpenDialog(win,{title:'选择应用程序',defaultPath:'/Applications',properties:['openFile','multiSelections'],filters:[{name:'macOS 应用',extensions:['app']}]});return result.canceled?null:Promise.all(result.filePaths.map(file=>platform.applicationInfo(file)));}const r=await dialog.showOpenDialog(win,{title:'选择应用程序',properties:['openFile','multiSelections'],filters:[{name:'Windows 应用',extensions:['exe']}]});if(r.canceled)return null;return r.filePaths.map(file=>({name:path.basename(file,'.exe'),process:path.basename(file),path:file}));},
  async runningApps(){if(platform.isMac)return platform.runningMacApps();const {stdout}=await promisify(execFile)('powershell.exe',['-NoProfile','-NonInteractive','-Command',"[Console]::OutputEncoding=[Text.UTF8Encoding]::new(); Get-Process | Where-Object { $_.Path -and $_.MainWindowHandle -ne 0 } | Select-Object ProcessName,Path -Unique | ConvertTo-Json -Compress"],{windowsHide:true,timeout:10000,encoding:'utf8'});if(!stdout.trim())return [];return [].concat(JSON.parse(stdout)).map(p=>({name:p.ProcessName,path:p.Path,process:path.basename(p.Path)})).filter(p=>!p.process.toLowerCase().includes('ziyouxing'));},
  async saveApp(input){
    const items=input.items||[input];
    if(!Array.isArray(items)||!items.length)throw Error('请选择应用');
    const apps=state.apps.slice();
    for(const item of items){
      const p={...item,mode:input.mode,nodeId:input.nodeId};
      if(!p.path||!path.isAbsolute(p.path)||(!platform.isMac&&!p.path.toLowerCase().endsWith('.exe'))||/[\r\n,]/.test(p.path))throw Error('请选择有效的应用程序文件');if(!['default','smart','direct','proxy'].includes(p.mode))throw Error('无效连接方式');if(p.nodeId&&!state.nodes.some(n=>n.id===p.nodeId))throw Error('指定节点不存在');
      const i=apps.findIndex(a=>a.id===p.id||a.path.toLowerCase()===p.path.toLowerCase());
      const next={id:apps[i]?.id||randomUUID(),name:String(p.name||path.basename(p.path,'.exe')).slice(0,80),
        process:path.basename(p.path),path:p.path,mode:p.mode,nodeId:['smart','proxy'].includes(p.mode)?p.nodeId||null:null};
      if(i<0)apps.push(next);else apps[i]=next;
    }
    await applyRoutingRules(state.rules,apps);
  },
  async deleteApp(p){await disconnectBeforeEdit();state.apps=state.apps.filter(a=>a.id!==p.id);await save();},
  async saveRule(p){
    const domains=p.domains||[p.domain],rules=state.rules.slice();
    if(!Array.isArray(domains)||!domains.length||p.id&&domains.length!==1)throw Error('请输入网址');
    const byHost=new Map(rules.map((r,i)=>[r.domain.toLowerCase(),i]));
    for(const raw of domains){
      const domain=String(raw||'').trim().toLowerCase();
      if(domain.length>253||!domain.includes('.')||/\.\d+$/.test(domain)||!domain.split('.').every(x=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(x))||!['direct','proxy','reject'].includes(p.mode))throw Error('域名规则无效');
      let index=byHost.get(domain);
      if(p.id){
        if(index!=null&&rules[index].id!==p.id)throw Error('该网站已有规则，请直接编辑');
        index=rules.findIndex(r=>r.id===p.id);
        if(index<0)throw Error('网站规则已不存在');
      }else if(index!=null&&!p.overwrite)continue;
      if(index==null){byHost.set(domain,rules.length);rules.push({id:randomUUID(),domain,mode:p.mode});}
      else rules[index]={...rules[index],domain,mode:p.mode};
    }
    await applyRoutingRules(rules);
  },
  async deleteRule(p){await applyRoutingRules(state.rules.filter(r=>r.id!==p.id));},
  async settings(p){const next={...state.settings},wasConnected=runtime.status==='connected';
    if(p.localPort!==undefined){if(!Number.isInteger(p.localPort)||p.localPort<1024||p.localPort>65535)throw Error('端口须为 1024～65535 的整数');next.localPort=p.localPort;}
    if(p.language!==undefined){if(!['zh-CN','zh-TW','en'].includes(p.language))throw Error('无效语言');next.language=p.language;}
    if(p.theme!==undefined){if(!['light','dark','system'].includes(p.theme))throw Error('无效主题');next.theme=p.theme;}
    if(p.mode!==undefined){if(!['smart','global','direct'].includes(p.mode))throw Error('无效模式');next.mode=p.mode;}
    for(const k of ['tun','systemProxy','closeToTray','startAtLogin','silentStart'])if(p[k]!==undefined){if(typeof p[k]!=='boolean')throw Error('设置无效');next[k]=p[k];}
    if(platform.isMac&&next.tun)throw Error('macOS 测试版暂不支持 TUN，请使用系统代理');
    if(next.tun&&!state.settings.tun){const result=await promisify(execFile)('powershell.exe',['-NoProfile','-Command','[Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)'],{windowsHide:true,timeout:10000});if(result.stdout.trim()!=='True')throw Error('TUN 需要管理员权限。请退出自由行，右键“以管理员身份运行”，再开启。');}
    if(next.localPort!==state.settings.localPort)await runtime.checkLocalPort(next.localPort);
    const topologyChanged=['tun','systemProxy','localPort'].some(k=>next[k]!==state.settings[k]);
    if(topologyChanged)await disconnectBeforeEdit();
    else if(next.mode!==state.settings.mode&&runtime.status==='connected')await runtime.reloadMode({...state,settings:next});
    state.settings=next;applyTheme();if(p.startAtLogin!==undefined)app.setLoginItemSettings({openAtLogin:next.startAtLogin});await save();if(topologyChanged&&wasConnected)await runtime.start(state);return publicState();
  },
  async relaunchAdmin(){if(platform.isMac)throw Error('系统代理会在需要时请求 macOS 授权');await disconnectBeforeEdit();const exe=app.getPath('exe');const args=app.isPackaged?[]:[app.getAppPath()];
    const ps="Start-Process -FilePath '"+exe.replaceAll("'","''")+"'"+(args.length?" -ArgumentList '\""+args[0].replaceAll("'","''")+"\"'":'')+' -Verb RunAs -WindowStyle Hidden';
    await promisify(execFile)('powershell.exe',['-NoProfile','-Command',ps],{windowsHide:true});quitting=true;app.quit();
  },
  async quit(){quitting=true;app.quit();}
};
if(!smoke&&!app.requestSingleInstanceLock())app.quit();
else {
  app.on('activate',()=>{win?.show();win?.focus();});
  app.on('second-instance',()=>{win?.show();win?.focus();});
  app.whenReady().then(async()=>{
    if(platform.isMac)Menu.setApplicationMenu(Menu.buildFromTemplate([
      {label:'自由行',submenu:[{role:'about'},{type:'separator'},{role:'hide'},{role:'hideOthers'},{role:'unhide'},{type:'separator'},{role:'quit'}]},
      {role:'editMenu'},{role:'windowMenu'}
    ]));
    powerMonitor.on('resume',()=>{if(runtime?.status==='connected'){runtime.failures=0;setTimeout(()=>void runtime.checkHealth(),3000);}});

    const userDir=app.getPath('userData');await fs.mkdir(userDir,{recursive:true});storeFile=path.join(userDir,'profiles.encrypted');
    updater=require('./updates.cjs').create({
      dir:path.join(userDir,'updates'),current:require('../package.json').version,allow:!smoke,
      platform:process.platform==='darwin'?'mac-'+(app.runningUnderARM64Translation?'arm64':process.arch):'win-'+process.arch,
      fetch:(url,options)=>require('electron').net.fetch(url,options),quit:()=>app.quit()
    });
    state=await load();if(platform.isMac)state.settings.tun=false;
    // Electron's stock Mac executable may report development mode inside a packaged app.
    const bundledCores=path.join(process.resourcesPath,'cores');
    const useBundle=app.isPackaged || (platform.isMac && path.resolve(__dirname,'../..')===path.resolve(process.resourcesPath));
    runtime=new Runtime(useBundle?bundledCores:path.resolve(__dirname,'../resources'),userDir,emit,require('./real-delay.cjs').liveDelay);
    await runtime.recover();
    win=new BrowserWindow({show:shouldShow(state,smoke),width:930,height:638,minWidth:800,minHeight:540,resizable:true,title:'自由行',icon:path.resolve(__dirname,'../assets/icon.png'),backgroundColor:'#f6f8fc',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
    win.setMenuBarVisibility(false);
    win.webContents.session.setPermissionRequestHandler((contents,permission,callback,details)=>{callback(contents===win.webContents&&permission==='media'&&Array.isArray(details.mediaTypes)&&details.mediaTypes.includes('video')&&!details.mediaTypes.includes('audio'));});
    win.webContents.session.setPermissionCheckHandler((contents,permission)=>contents===win.webContents&&permission==='media');
    win.on('hide',()=>{if(!win.isDestroyed())void win.webContents.executeJavaScript('window.ZyxQr && window.ZyxQr.stop()').catch(()=>{});});
    applyTheme();nativeTheme.on('updated',emit);
    win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',e=>e.preventDefault());
    ipcMain.handle('zyx:action',async(event,action,payload={})=>{
      if(event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame||!Object.hasOwn(actions,action))return {ok:false,error:'请求无效'};
      if(action==='appUpdate')return {ok:true,value:actions.appUpdate(payload)};
      const read=['state','runningApps','testNode','chooseApp','previewImport','shareData','copyShare'].includes(action);if(!read&&mutating)return {ok:false,error:'操作处理中，请稍候'};
      if(!read)mutating=true;
      try{const value=await actions[action](payload);emit();return {ok:true,value};}catch(e){return {ok:false,error:runtime.cleanError(e)};}finally{if(!read){mutating=false;updateTray();}}
    });
    await win.loadFile(path.resolve(__dirname,'../ui/index.html'));
    if(smoke){
      const out=smokeOut;await fs.mkdir(out,{recursive:true});
      const smokeGroup=await actions.saveGroup({name:'分组保存检查'});
      await actions.importText({text:'socks5://192.0.2.2:1080#Group-Test',name:'测试导入',groupId:smokeGroup.id});
      await actions.groupExpansion({ids:[smokeGroup.id]});
      const persistedGroups=await load();if(persistedGroups.nodes.at(-1).groupId!==smokeGroup.id||!persistedGroups.expandedGroups.includes(smokeGroup.id))throw Error('分组持久化失败');
      const smokeCount=state.nodes.length;await actions.deleteGroup({id:smokeGroup.id});if(state.nodes.length!==smokeCount)throw Error('删除分组不应删除节点');
      const trace=async message=>fs.appendFile(path.join(out,'ui-trace.txt'),message+'\n');
      await trace('UI loaded');
      const checks=[];
      for(const theme of ['light','dark','system']){await trace('Setting '+theme);await actions.settings({theme});await trace('Saved '+theme);emit();await new Promise(r=>setTimeout(r,350));const check=await win.webContents.executeJavaScript("({theme:document.documentElement.dataset.theme,errors:window.__errors||[]})");await trace('Rendered '+theme);if(check.theme!==(nativeTheme.shouldUseDarkColors?'dark':'light')||check.errors.length)throw Error('Theme rendering check failed');const persisted=await load();if(persisted.settings.theme!==theme)throw Error('Theme persistence failed');checks.push({selected:theme,...check});await fs.writeFile(path.join(out,theme+'.png'),(await win.webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toPNG());await trace('Captured '+theme);}
      for(const page of ['nodes','apps','rules','subscriptions','settings']){await win.webContents.executeJavaScript(`document.querySelector('[data-page="${page}"]').click()`);await new Promise(r=>setTimeout(r,100));}
      for(const theme of ['light','dark']){await actions.settings({theme});emit();await new Promise(r=>setTimeout(r,200));await fs.writeFile(path.join(out,'settings-'+theme+'.png'),(await win.webContents.capturePage()).toPNG());}
      await win.webContents.executeJavaScript(`importModal();toast('连接未成功，请检查节点配置后重试。此提示应清晰显示在弹窗和遮罩之上。')`);
      await new Promise(r=>setTimeout(r,250));
      const layering=await win.webContents.executeJavaScript(`({modal:document.querySelector('#modal').open,toast:document.querySelector('#toast').matches(':popover-open')})`);
      if(!layering.modal||!layering.toast)throw Error('提示最上层检查失败');
      if(await win.webContents.executeJavaScript(`document.body.innerText.includes('工作空间')`))throw Error('多余导航标题仍存在');
      const originalTun=state.settings.tun;
      tray=new Tray(trayImage('tray-off.ico'));
      for(const [status,tun] of [['stopped',false],['connected',false],['connected',true]]){runtime.status=status;state.settings.tun=tun;const info=trayStatus(state,runtime);if(trayImage(info.icon).isEmpty())throw Error('托盘图标无法载入');updateTray();}
      runtime.status='stopped';state.settings.tun=originalTun;tray.destroy();tray=null;
      await fs.writeFile(path.join(out,'modal-toast.png'),(await win.webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toPNG());
      const report=await win.webContents.executeJavaScript("({title:document.title, errors:window.__errors||[], theme:document.documentElement.dataset.theme, text:document.body.innerText.slice(0,300)})");report.checks=checks;report.layering=layering;await fs.writeFile(path.join(out,'ui-report.json'),JSON.stringify(report,null,2));quitting=true;app.quit();return;
    }
    tray=new Tray(trayImage('tray-off.ico'));updateTray();tray.on('double-click',()=>win.show());
    win.on('close',e=>{if(!quitting&&state.settings.closeToTray){e.preventDefault();win.hide();}});
    const watcher=spawn(process.execPath,[path.join(__dirname,'watchdog.cjs'),String(process.pid),runtime.backup,runtime.proxyScript(),runtime.childrenFile,runtime.dir],{detached:true,windowsHide:true,stdio:'ignore',env:{...process.env,ELECTRON_RUN_AS_NODE:'1'}});watcher.unref();
    if(process.argv.includes('--check-selected-node')){
      win.show()
      require('./node-ui-check.cjs')(win,{packaged:app.isPackaged,useBundle}).catch(()=>fs.writeFile(path.join(userDir,'node-check.json'),JSON.stringify({error:'UI unavailable'})))
    } else if(shouldResume(state)){runtime.log('正在恢复上次连接');try{await runtime.start(state);}catch(e){runtime.log('自动恢复连接失败，请检查节点或管理员权限');emit();}}
  }).catch(async e=>{if(smoke){await fs.mkdir(smokeOut,{recursive:true});await fs.writeFile(path.join(smokeOut,'ui-error.txt'),String(e.stack));app.exit(1);return;}dialog.showErrorBox('自由行无法启动',String(e.message));app.exit(1);});
  app.on('before-quit',e=>{quitting=true;if(runtime&&!runtime.finished){e.preventDefault();if(runtime.busy||nodeTester?.busy||mutating){setTimeout(()=>app.quit(),300);return;}runtime.finished=true;state.resumeConnection=rememberConnection(runtime);save().then(()=>runtime.stop()).then(async()=>{
        try{await updater.handoff()}
        catch(e){updater.failed();runtime.finished=false;quitting=false;win?.show();dialog.showErrorBox('更新未完成','无法启动安装程序，请重新检查更新。');return}
        app.quit();
      }).catch(()=>{updater?.failed();runtime.finished=false;dialog.showErrorBox('请勿直接退出','恢复系统代理失败，请检查权限后重试。');quitting=false;win?.show();});}});
  app.on('window-all-closed',()=>{if(!state?.settings.closeToTray||quitting)app.quit();});
}
