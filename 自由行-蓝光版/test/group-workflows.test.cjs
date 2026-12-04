const {test}=require('node:test'),assert=require('node:assert/strict');
const {moveNodesGroup}=require('../src/groups.cjs'),{parseProfile}=require('../src/profiles.cjs');
function fixture(){return {selected:'a',nodes:[{id:'a',subscriptionId:'s',preference:'xray',lastDelay:38},{id:'b',groupId:'old'},{id:'c'}],groups:[{id:'old',name:'Old'},{id:'target',name:'Target'}],subscriptions:[{id:'s',name:'Subscription'}],settings:{mode:'smart'}};}
test('batch move validates all IDs and target before changing any node, preserving identity and selection',()=>{const s=fixture(),original=structuredClone(s);assert.throws(()=>moveNodesGroup(s,{ids:['a','missing'],groupId:'target'}));assert.deepEqual(s,original);assert.throws(()=>moveNodesGroup(s,{ids:['a'],groupId:'missing'}));assert.deepEqual(s,original);assert.deepEqual(moveNodesGroup(s,{ids:['a','b','a'],groupId:'target'}),{count:2});assert.equal(s.nodes[0].groupId,'target');assert.equal(s.nodes[1].groupId,'target');assert.deepEqual(s.nodes[2],original.nodes[2]);assert.equal(s.selected,'a');assert.equal(s.nodes[0].subscriptionId,'s');assert.equal(s.nodes[0].lastDelay,38);assert.equal(s.nodes[0].preference,'xray');moveNodesGroup(s,{ids:['a','b'],groupId:''});assert.equal(s.nodes[0].groupId,'');});
test('QR import parser preserves Unicode node names for URI, VMess, SSR, Clash and Xray shares',()=>{const name='香港 · 家庭 & A',b64=s=>Buffer.from(s).toString('base64'),urls=[
 'socks://'+b64('u:p')+'@example.test:1080#'+encodeURIComponent(name),
 'vless://11111111-1111-4111-8111-111111111111@example.test:443?security=tls#'+encodeURIComponent(name),
 'vmess://'+b64(JSON.stringify({v:'2',ps:name,add:'example.test',port:'443',id:'11111111-1111-4111-8111-111111111111',net:'ws',tls:'tls'})),
 'ssr://'+b64('example.test:443:origin:aes-128-cfb:plain:'+b64('p')+'/?remarks='+b64(name)),
 JSON.stringify({proxies:[{name,type:'socks5',server:'example.test',port:1080}]}),
 JSON.stringify({outbounds:[{tag:name,protocol:'socks',settings:{servers:[{address:'example.test',port:1080}]}}]})
 ];for(const text of urls){const n=parseProfile(text,'Other source').nodes;assert.equal(n.length,1);assert.equal(n[0].name,name);}assert.equal(parseProfile(b64(urls[0]),'Other source').nodes[0].name,name);});
