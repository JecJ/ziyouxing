const {randomUUID}=require('node:crypto');
function groupList(state){
  const list=[{id:'',name:'未分组',kind:'default'},...(state.groups||[]).map(g=>({...g,kind:'custom'})),...(state.subscriptions||[]).map(s=>({id:'sub:'+s.id,name:s.name,kind:'subscription'}))];
  const ids=new Set(list.map(g=>g.id));
  for(const g of list)g.count=(state.nodes||[]).filter(n=>effectiveGroup(n,ids)===g.id).length;
  const rank=new Map((state.groupOrder||[]).map((id,i)=>[id,i]));
  return list.sort((a,b)=>(rank.get(a.id)??Infinity)-(rank.get(b.id)??Infinity));
}
function effectiveGroup(node,ids){const id=Object.hasOwn(node,'groupId')?node.groupId:node.subscriptionId?'sub:'+node.subscriptionId:'';return !ids||ids.has(id)?id:'';}
function validGroup(state,id){if(typeof id!=='string'||!groupList(state).some(g=>g.id===id))throw Error('分组不存在');return id;}
function saveGroup(state,p){const name=String(p.name||'').trim();if(!name||name.length>50)throw Error('分组名称须为 1～50 个字');state.groups ||= [];if(state.groups.some(g=>g.id!==p.id&&g.name.toLowerCase()===name.toLowerCase()))throw Error('已有同名分组');if(p.id){const g=state.groups.find(g=>g.id===p.id);if(!g)throw Error('只能重命名自建分组');g.name=name;return g.id;}const id='g-'+randomUUID();state.groups.push({id,name});return id;}
function deleteGroup(state,id){if(!(state.groups||[]).some(g=>g.id===id))throw Error('只能删除自建分组');state.groups=state.groups.filter(g=>g.id!==id);for(const n of state.nodes)if(n.groupId===id)delete n.groupId;state.expandedGroups=state.expandedGroups?.filter(g=>g!==id);}
function setExpansion(state,ids){if(!Array.isArray(ids)||ids.length>1000)throw Error('展开状态无效');state.expandedGroups=[...new Set(ids.map(id=>validGroup(state,id)))];}
function moveNodesGroup(state,p){validGroup(state,p.groupId);if(!Array.isArray(p.ids)||!p.ids.length||p.ids.length>1000||p.ids.some(id=>typeof id!=='string'))throw Error('请选择要移动的节点');const ids=[...new Set(p.ids)],nodes=ids.map(id=>state.nodes.find(n=>n.id===id));if(nodes.some(n=>!n))throw Error('部分节点已不存在，请刷新后重试');for(const n of nodes)n.groupId=p.groupId;return {count:nodes.length};}
function reorderNode(state,p){if(!p.targetId&&!['top','up','down','bottom'].includes(p.direction))throw Error('排序方向无效');const valid=new Set(groupList(state).map(g=>g.id)),node=state.nodes.find(n=>n.id===p.id);if(!node)throw Error('节点不存在');const group=effectiveGroup(node,valid),positions=[];state.nodes.forEach((n,i)=>{if(effectiveGroup(n,valid)===group)positions.push(i);});const peers=positions.map(i=>state.nodes[i]),index=peers.indexOf(node),target=p.targetId?(()=>{const i=peers.findIndex(n=>n.id===p.targetId);if(i<0)throw Error('只能在同一分组内排序');if(!['before','after'].includes(p.placement))throw Error('排序位置无效');return i===index?index:i+(p.placement==='after'?1:0)-(index<i?1:0);})():p.direction==='top'?0:p.direction==='bottom'?peers.length-1:index+(p.direction==='up'?-1:1);if(target<0||target>=peers.length||target===index)return {moved:false};peers.splice(index,1);peers.splice(target,0,node);positions.forEach((pos,i)=>{state.nodes[pos]=peers[i];});return {moved:true};}
function preserveNodeOrder(oldNodes,newNodes){const rank=new Map(oldNodes.map((n,i)=>[n.id,i]));return [...newNodes].sort((a,b)=>(rank.get(a.id)??Number.MAX_SAFE_INTEGER)-(rank.get(b.id)??Number.MAX_SAFE_INTEGER));}
function reorderGroup(state,p){
  if(typeof p.id!=='string'||typeof p.targetId!=='string'||!['before','after'].includes(p.placement))throw Error('分组排序位置无效');
  const ids=groupList(state).map(g=>g.id),from=ids.indexOf(p.id),to=ids.indexOf(p.targetId);
  if(from<0||to<0)throw Error('分组不存在');
  if(from===to)return {moved:false};
  ids.splice(from,1);ids.splice(ids.indexOf(p.targetId)+(p.placement==='after'?1:0),0,p.id);
  if(ids.every((id,i)=>id===groupList(state)[i].id))return {moved:false};
  state.groupOrder=ids;return {moved:true};
}
module.exports={groupList,effectiveGroup,validGroup,saveGroup,deleteGroup,setExpansion,moveNodesGroup,reorderNode,reorderGroup,preserveNodeOrder};
