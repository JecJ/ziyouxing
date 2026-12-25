const {test}=require('node:test'),assert=require('node:assert/strict');
const {normalizeLanding,publicLanding}=require('../src/landing-proxy.cjs'),{buildConfig}=require('../src/config.cjs');
test('exit proxy validation preserves or clears password without exposing it publicly',()=>{
 const saved=normalizeLanding({enabled:true,type:'socks5',server:'[::1]',port:1080,username:'u',password:'secret'});
 assert.equal(saved.server,'::1');assert.equal(normalizeLanding({...publicLanding(saved),keepPassword:true},saved).password,'secret');assert.equal(normalizeLanding({...publicLanding(saved),password:''},saved).password,'');assert.equal(publicLanding(saved).password,undefined);assert.equal(publicLanding(saved).hasPassword,true);
 for(const changed of [{port:65536},{server:'http://example.test/path'},{username:'u\r\n'},{type:'bad'}])assert.throws(()=>normalizeLanding({...saved,...changed}));
 assert.equal(normalizeLanding({enabled:false}).enabled,false);
});
const {validateBridge,checkBridgeReferences}=require('../src/node-bridge.cjs');
test('per-node bridge uses the manually selected upstream, application routing and exit lookup',()=>{
 const nodes=['m','x'].map(id=>({id,name:id,preference:id==='x'?'xray':'auto',mihomo:{name:id,type:'socks5',server:'192.0.2.1',port:1080}}));nodes[0].bridgeNodeId='x';
 const state={nodes,selected:'m',apps:[{name:'A',path:'C:\\\\app.exe',mode:'proxy',nodeId:'m'}],rules:[],settings:{mode:'global'}};
 const before=structuredClone(state),c=buildConfig(state,{runtimeDir:'C:\\\\runtime',token:'test',ports:{api:20000,mixed:20001,dns:20002,bridge:20003,geo:20004}});
 assert.equal(c.mihomo.proxies.find(p=>p.name==='n-m')['dialer-proxy'],'n-x');assert.equal(c.mihomo.proxies.find(p=>p.name==='n-x').server,'127.0.0.1');assert.equal(c.mihomo.listeners[0].proxy,'PROXY');assert.deepEqual(state,before);
 assert.throws(()=>validateBridge(nodes,'m','m'));assert.throws(()=>validateBridge(nodes,'x','m'));assert.throws(()=>checkBridgeReferences(nodes,['x']));assert.doesNotThrow(()=>checkBridgeReferences(nodes,['m','x']));
});
