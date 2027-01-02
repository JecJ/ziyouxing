'use strict';
window.ZyxUpdates = {
  init({call, modal, close, current, mobile}) {
    const get = key => { try { return localStorage.getItem('zyx.updates.' + key); } catch { return null; } };
    const set = (key,value) => { try { localStorage.setItem('zyx.updates.'+key,String(value)); } catch {} };
    const enabled = key => get(key)!=='off';
    const t = (zh,en) => document.documentElement.lang==='en'?en:ZyxI18n.translate(zh);
    const dialog = document.getElementById('modal');
    const content = document.getElementById(mobile?'modal-body':'modal-content');
    const root = () => dialog.open && content.querySelector('.update-panel');
    const running = p => ['checking','downloading','installing'].includes(p);
    let last={phase:'idle'}, timer, requestId=0, pending=false, auto=false, dismissed=false;
    const button = (cmd,label,primary=false) => '<button type="button" class="'+(primary?'primary':'small')+'" data-update="'+cmd+'">'+label+'</button>';
    function flag(key,label){
      return '<button type="button" class="update-pref" data-update="'+key+'" role="switch" aria-checked="'+enabled(key)+'"><span>'+label+'</span><i></i></button>';
    }
    function show(){
      const title=t('应用更新','App updates');
      const html='<section class="update-panel" data-user-text></section>';
      if(dialog.open){
        content.innerHTML=html;
        document.getElementById('modal-title').textContent=title;
      }else modal(title,html);
      draw();
    }
    function draw(){
      const panel=root();
      if(!panel)return;
      const {phase,version,error,notes,size,received}=last;
      const messages={
        idle:t('可手动检查最新版本','Check for the latest release'),
        checking:t('正在检查更新…','Checking for updates…'),
        current:t('已是最新版本','Up to date'),
        available:t('发现新版本','Update available'),
        downloading:t('正在下载…','Downloading…'),
        ready:t('下载完成，已通过校验','Download verified'),
        installing:t('正在准备安装…','Preparing installation…'),
        error:t('更新未完成','Update incomplete')
      };
      const issues={
        check:t('暂时无法检查更新，请稍后重试。','Cannot check for updates. Try again later.'),
        verify:t('更新校验失败，已停止安装。请重新检查更新。','Verification failed. Installation stopped. Check again.'),
        download:t('下载中断，可重试继续下载。','Download interrupted. Retry to resume.'),
        wifi:t('请连接 Wi-Fi，或关闭仅 Wi-Fi 下载。','Connect to Wi-Fi or turn off Wi-Fi only.'),
        permission:t('允许安装后，请返回这里再次点击安装。','Allow installs, then return and tap Install again.'),
        install:t('无法启动安装程序，请重试。','Could not start the installer. Try again.')
      };
      let controls='';
      if(phase==='downloading')controls=button('cancel',t('暂停下载','Pause'));
      else if(phase==='ready'){
        controls=button('later',t('稍后安装','Later'))+button('install',mobile?t('立即安装','Install'):t('退出并安装','Quit and install'),true);
      }else if(phase==='available'||error==='download'){
        controls=button('ignore',t('忽略此版本','Skip version'))+button('later',t('稍后提醒','Later'))+
          button('download',received?t('继续下载','Resume'):t('立即更新','Update now'),true);
      }else if(!running(phase))controls=button('check',t('检查更新','Check for updates'),true);
      const structure=[phase,error,version,enabled('auto'),enabled('wifi')].join('|');
      if(panel.dataset.layout!==structure){
        panel.dataset.layout=structure;
        const hint=phase==='ready'?(mobile?t('安装由系统确认。升级会中断当前连接。','Confirm in Android. Updating interrupts an active connection.'):
          t('安装将退出自由行并中断当前连接，已保存的节点和设置会保留。','Installing quits the app and stops the connection. Saved profiles and preferences are kept.')):'';
        panel.innerHTML='<div class="update-summary"><b></b><small></small></div>'+
          (notes?'<div class="update-notes"></div>':'')+
          (phase==='downloading'?'<progress max="100"></progress><div class="update-progress"></div>':'')+
          '<div role="status"></div><div class="update-options">'+flag('auto',t('每天自动检查更新','Check daily'))+
          (mobile?flag('wifi',t('仅 Wi-Fi 下载','Download on Wi-Fi only')):'')+
          '</div><div class="update-buttons">'+controls+'</div>';
        panel.querySelector('b').textContent=messages[phase]+(version?' · '+version:'');
        panel.querySelector('small').textContent=t('当前版本 ','Installed ')+current()+(size?' · '+(size/1048576).toFixed(1)+' MB':'');
        if(notes)panel.querySelector('.update-notes').textContent=notes;
        panel.querySelector('[role=status]').textContent=issues[error]||hint;
        if(version&&!running(phase))panel.querySelector('.update-options').insertAdjacentHTML('beforeend',button('check',t('重新检查','Check again')));
        if(phase==='downloading'&&mobile)panel.querySelector('[data-update=wifi]').disabled=true;
      }
      if(phase==='downloading'){
        const percent=Math.min(100,Math.floor(received*100/size));
        panel.querySelector('progress').value=percent;
        panel.querySelector('.update-progress').textContent=percent+'% · '+(received/1048576).toFixed(1)+' / '+(size/1048576).toFixed(1)+' MB';
      }
    }
    function suggest(){
      if(!pending||dismissed||dialog.open||document.hidden||document.querySelector('dialog[open]'))return;
      pending=false;show();
    }
    async function send(cmd){
      clearTimeout(timer);
      const id=++requestId;
      let result;
      try{
        result=await call('appUpdate',{cmd,wifi:enabled('wifi')});
        if(!result||typeof result.phase!=='string')throw Error('update');
      }catch{result={phase:'error',error:'check'};}
      if(id!==requestId)return;
      last=result;
      if(running(last.phase))timer=setTimeout(()=>send('status'),500);
      else if(auto){
        auto=false;
        if(['available','ready'].includes(last.phase)&&last.version!==get('skip')&&enabled('auto'))pending=true;
      }
      draw();suggest();
    }
    function manual(){
      pending=false;auto=false;dismissed=false;
      const check=!running(last.phase)&&!['ready','available'].includes(last.phase)&&last.error!=='download';
      if(check)last={phase:'checking'};
      show();
      send(check?'check':'status');
    }
    document.addEventListener('click',event=>{
      const el=event.target.closest('[data-update-open],[data-update]');
      if(!el)return;
      event.preventDefault();
      if(el.hasAttribute('data-update-open')){manual();return;}
      const cmd=el.dataset.update;
      if(['auto','wifi'].includes(cmd)){set(cmd,enabled(cmd)?'off':'on');draw();return;}
      if(cmd==='ignore'||cmd==='later'){
        if(cmd==='ignore')set('skip',last.version);
        dismissed=true;close();return;
      }
      if(cmd==='install'||cmd==='download')el.disabled=true;
      send(cmd);
    });
    function tick(){
      if(document.hidden||!current())return;
      suggest();
      const now=Date.now(),since=now-Number(get('checked'));
      if(!enabled('auto')||running(last.phase)||root()||pending||since>=0&&since<86400000)return;
      set('checked',now);dismissed=false;auto=true;send('check');
    }
    document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(root())send('status');else tick();}});
    dialog.addEventListener('close',()=>setTimeout(suggest,300));
    setTimeout(tick,6000);
    setInterval(tick,60000);
  }
};
