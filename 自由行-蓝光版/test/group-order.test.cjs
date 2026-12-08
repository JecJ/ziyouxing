const {test}=require('node:test');
const assert=require('node:assert/strict');
const {groupList,reorderGroup,saveGroup,deleteGroup}=require('../src/groups.cjs');
const fixture=()=>({groups:[{id:'a',name:'A'},{id:'b',name:'B'}],subscriptions:[{id:'s',name:'S'}],nodes:[{id:'n',groupId:'a',lastDelay:45}],selected:'n',expandedGroups:['a']});
test('group drag persists order across reload and preserves connection-related data',()=>{
 const s=fixture(),nodes=JSON.stringify(s.nodes);
 assert.deepEqual(reorderGroup(s,{id:'sub:s',targetId:'a',placement:'before'}),{moved:true});
 assert.deepEqual(groupList(JSON.parse(JSON.stringify(s))).map(g=>g.id),['','sub:s','a','b']);
 reorderGroup(s,{id:'',targetId:'b',placement:'after'});
 assert.deepEqual(groupList(s).map(g=>g.id),['sub:s','a','b','']);
 assert.equal(JSON.stringify(s.nodes),nodes);assert.equal(s.selected,'n');assert.deepEqual(s.expandedGroups,['a']);
 const id=saveGroup(s,{name:'New'});assert.equal(groupList(s).at(-1).id,id);
 deleteGroup(s,'a');assert.deepEqual(groupList(s).map(g=>g.id),['sub:s','b','',id]);
});
test('invalid group drop and unchanged drop do not mutate state',()=>{
 const s=fixture(),before=JSON.stringify(s);
 assert.throws(()=>reorderGroup(s,{id:'a',targetId:'missing',placement:'before'}));
 assert.throws(()=>reorderGroup(s,{id:'a',targetId:'b',placement:'invalid'}));
 assert.equal(reorderGroup(s,{id:'a',targetId:'b',placement:'before'}).moved,false);
 assert.equal(reorderGroup(s,{id:'',targetId:'',placement:'after'}).moved,false);
 assert.equal(JSON.stringify(s),before);
});
