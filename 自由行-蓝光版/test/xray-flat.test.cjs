const test=require('node:test');
const assert=require('node:assert/strict');
const {toXray}=require('../src/profiles.cjs');
test('Xray 26.12.22 migration keeps saved credentials and stream options intact',()=>{
 for(const protocol of ['socks','http','shadowsocks','trojan','vless','vmess']){
   const uuid=['vless','vmess'].includes(protocol);
   const auth=uuid?{id:'11111111-1111-4111-8111-111111111111',...(protocol==='vless'?{encryption:'none'}:{security:'auto'})}:
    ['http','socks'].includes(protocol)?{user:'test',pass:'demo'}:{password:'demo',...(protocol==='shadowsocks'?{method:'aes-128-gcm'}:{})};
   const dest={address:'127.0.0.1',port:12345};
   const settings={[uuid?'vnext':'servers']:[{...dest,...(auth.password?auth:{users:[auth]})}]};
   const node={xray:{protocol,settings,streamSettings:{network:'tcp'}}};
   const before=structuredClone(node),out=toXray(node);
   assert.deepEqual(out.settings,{...dest,...auth});
   assert.deepEqual(node,before);
   assert.deepEqual(toXray({xray:out}),out);
   assert.deepEqual(out.streamSettings,node.xray.streamSettings);
 }
});
test('multiple legacy destinations are never silently truncated',()=>{
 assert.throws(()=>toXray({xray:{protocol:'socks',settings:{servers:[{},{}]}}}));
});
