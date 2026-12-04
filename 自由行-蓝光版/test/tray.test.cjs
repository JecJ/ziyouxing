const {test}=require('node:test');const assert=require('node:assert/strict');const {trayStatus,trayMenu}=require('../src/tray.cjs');
test('tray colors reflect live connection instead of merely saved TUN setting',()=>{
  const state={settings:{tun:false}};
  assert.equal(trayStatus(state,{status:'stopped'}).kind,'off');
  assert.equal(trayStatus(state,{status:'connected'}).kind,'connected');
  state.settings.tun=true;
  assert.equal(trayStatus(state,{status:'connected'}).kind,'tun');
  assert.equal(trayStatus(state,{status:'stopped'}).kind,'off');
  assert.equal(trayStatus(state,{status:'starting',busy:true}).label,'正在切换连接…');
});
test('tray menu actions choose the same settings as the main window',()=>{
  const called=[],state={settings:{tun:false,mode:'smart'}},runtime={status:'connected',busy:false};
  const handlers={show(){},quit(){},run:a=>called.push(a),setting:p=>called.push(p)};
  const menu=trayMenu(state,runtime,handlers);
  menu.find(i=>i.label==='连接开关').click();assert.equal(called.pop(),'disconnect');
  menu.find(i=>i.label==='TUN 模式').click();assert.deepEqual(called.pop(),{tun:true});
  const modes=menu.filter(i=>i.type==='radio');assert.equal(modes.filter(i=>i.checked).length,1);
  modes[1].click();assert.deepEqual(called.pop(),{mode:'global'});
  assert.ok(trayMenu(state,{...runtime,busy:true},handlers).filter(i=>['radio','checkbox'].includes(i.type)).every(i=>!i.enabled));
});
