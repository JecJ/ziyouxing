const {test}=require('node:test'),assert=require('node:assert/strict');
const {parseProfile}=require('../src/profiles.cjs'),{nodeShareData,subscriptionShareData,shareData}=require('../src/profile-share.cjs'),codec=require('../ui/share-codec.js');
const fixtures=require('./fixtures/share-links.json');
const canonical=p=>{const copy=JSON.parse(JSON.stringify(p));delete copy.name;delete copy.tag;return copy;};
test('all imported sharing fixtures export an importable link/QR payload with all protocol fields preserved',()=>{
 for(const item of fixtures){const n=parseProfile(codec.classify(item.text).value).nodes[0],state={nodes:[n]};n.name='香港 & A / 中文';const before=structuredClone(state),data=nodeShareData(state,n.id),decoded=parseProfile(codec.classify(data.text).value).nodes[0];assert.match(data.text,/^[a-z][a-z0-9+.-]*:\/\//);assert.equal(decoded.name,n.name,item.label);assert.deepEqual(canonical(decoded.mihomo||decoded.xray),canonical(n.mihomo||n.xray),item.label);assert.deepEqual(state,before);}
});
test('legacy and complex configs preserve fields and export only the requested node, never routing or bridge credentials',()=>{
 const [n]=parseProfile(JSON.stringify({proxies:[{name:'Complex',type:'ss',server:'example.test',port:443,cipher:'aes-128-gcm',password:'test',plugin:'v2ray-plugin','plugin-opts':{mode:'websocket',host:'edge.example.test',path:'/a',tls:true,mux:true}}]})).nodes;
 n.bridgeNodeId='secret';const state={selected:'secret',nodes:[n,{id:'secret',name:'Hidden',mihomo:{password:'do-not-export'}}],rules:[{domain:'private.example.test'}]};const data=nodeShareData(state,n.id);assert.equal(data.format,'config');assert.equal(data.bridged,true);const raw=codec.unpack(data.text);assert.ok(!raw.includes('do-not-export'));assert.ok(!raw.includes('private.example.test'));assert.ok(!raw.includes('bridgeNodeId'));const parsed=parseProfile(data.text);assert.equal(parsed.nodes.length,1);assert.deepEqual(parsed.nodes[0].mihomo,n.mihomo);
});
test('subscription shares the exact original URL including tokens and rejects unrelated IDs or kinds',()=>{
 const state={subscriptions:[{id:'s',name:'机场',url:'https://sub.example.test/list?token=test%2Btoken&client=clash'}],nodes:[]},before=structuredClone(state);assert.deepEqual(subscriptionShareData(state,'s'),{name:'机场',text:state.subscriptions[0].url,format:'subscription'});assert.equal(shareData(state,{kind:'subscription',id:'s'}).text,state.subscriptions[0].url);assert.throws(()=>subscriptionShareData(state,'missing'));assert.throws(()=>nodeShareData(state,'missing'));assert.throws(()=>shareData(state,{kind:'other',id:'s'}));assert.deepEqual(state,before);
});
