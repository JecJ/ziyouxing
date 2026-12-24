const test=require('node:test'),assert=require('node:assert/strict');
const sb=require('../src/singbox.cjs');
const node={id:'abc',preference:'auto',mihomo:{type:'socks5',server:'127.0.0.1',port:1080}};
test('auto retries compatible engines and respects a manual selection',async()=>{
 const order=[],runtime={log(){},overrides:{},async killCores(){},async launch(){order.push(this.overrides.abc||'mihomo')}};
 const result=await sb.launchMatching(runtime,{},node,()=>{if(order.length<3)throw Error('test');return 17});
 assert.equal(result,17);assert.deepEqual(order,['mihomo','xray','singbox']);
 assert.deepEqual(sb.candidates({...node,preference:'singbox'}),['singbox']);
 assert.deepEqual(sb.candidates({...node,mihomo:{...node.mihomo,type:'hysteria2',password:'demo'}}),['mihomo','singbox']);
 assert.equal(sb.supports({...node,mihomo:{...node.mihomo,plugin:'unsupported'}}),false);
});
