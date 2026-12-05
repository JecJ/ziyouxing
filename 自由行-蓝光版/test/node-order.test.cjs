const {test}=require('node:test'),assert=require('node:assert/strict');
const {reorderNode,preserveNodeOrder}=require('../src/groups.cjs');
test('four reorder commands stay inside the group and survive serialization without changing node metadata',()=>{
 const state={selected:'b',groups:[{id:'other',name:'Other'}],subscriptions:[{id:'s',name:'Sub'}],nodes:[{id:'a',subscriptionId:'s'},{id:'x',groupId:'other'},{id:'b',subscriptionId:'s',bridgeNodeId:'x',preference:'xray',lastDelay:38},{id:'c',subscriptionId:'s'},{id:'d',subscriptionId:'s'}]};
 const order=()=>state.nodes.filter(n=>n.subscriptionId==='s').map(n=>n.id),node=state.nodes[2];
 assert.deepEqual(reorderNode(state,{id:'b',direction:'top'}),{moved:true});assert.deepEqual(order(),['b','a','c','d']);assert.equal(state.nodes[1].id,'x');
 reorderNode(state,{id:'b',direction:'bottom'});assert.deepEqual(order(),['a','c','d','b']);
 reorderNode(state,{id:'b',direction:'up'});assert.deepEqual(order(),['a','c','b','d']);
 reorderNode(state,{id:'b',direction:'down'});assert.deepEqual(order(),['a','c','d','b']);
 assert.deepEqual(reorderNode(state,{id:'b',direction:'bottom'}),{moved:false});assert.deepEqual(reorderNode(state,{id:'a',direction:'up'}),{moved:false});
 assert.equal(state.nodes.find(n=>n.id==='b'),node);assert.equal(state.selected,'b');assert.equal(node.lastDelay,38);assert.equal(node.bridgeNodeId,'x');assert.equal(node.preference,'xray');
 assert.deepEqual(JSON.parse(JSON.stringify(state)).nodes.map(n=>n.id),state.nodes.map(n=>n.id));
 const before=structuredClone(state);assert.throws(()=>reorderNode(state,{id:'a',direction:'bad'}));assert.throws(()=>reorderNode(state,{id:'missing',direction:'top'}));assert.deepEqual(state,before);
});
test('subscription refresh retains existing custom order, drops removed nodes and appends new nodes',()=>{
 const old=[{id:'c',name:'Same'},{id:'x'},{id:'a',name:'Same'},{id:'b'}],fresh=[{id:'a',updated:true},{id:'new1'},{id:'c',updated:true},{id:'x'},{id:'new2'}];
 const ordered=preserveNodeOrder(old,fresh);assert.deepEqual(ordered.map(n=>n.id),['c','x','a','new1','new2']);assert.equal(ordered[0].updated,true);assert.deepEqual(fresh.map(n=>n.id),['a','new1','c','x','new2']);
});

test('drag drops move before/after only inside the same group',()=>{
 const state={groups:[{id:'x'}],nodes:[{id:'a'},{id:'x',groupId:'x'},{id:'b'},{id:'c'},{id:'d'}],selected:'b'};
 const move=(id,targetId,placement)=>reorderNode(state,{id,targetId,placement}),order=()=>state.nodes.map(n=>n.id);
 move('a','c','after');assert.deepEqual(order(),['b','x','c','a','d']);
 move('d','b','before');assert.deepEqual(order(),['d','x','b','c','a']);
 move('b','c','after');assert.deepEqual(order(),['d','x','c','b','a']);
 const before=structuredClone(state);assert.throws(()=>move('a','x','before'));assert.throws(()=>move('a','b','bad'));assert.deepEqual(state,before);assert.equal(state.selected,'b');
});
