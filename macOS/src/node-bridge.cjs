function bridgeable(node){return !!node?.mihomo&&['socks5','http'].includes(node.mihomo.type);}
function validateBridge(nodes,id,target){const node=nodes.find(n=>n.id===id);if(!node)throw Error('节点不存在');if(!target)return node;if(!bridgeable(node))throw Error('只有 SOCKS5／HTTP 出口节点可以设置桥接');const upstream=nodes.find(n=>n.id===target);if(!upstream)throw Error('中转节点不存在');if(id===target)throw Error('不能桥接到节点自身');if(upstream.bridgeNodeId||nodes.some(n=>n.bridgeNodeId===id))throw Error('不支持循环或多层桥接，请选择未桥接的中转节点');return node;}
function checkBridgeReferences(nodes,removed){const ids=new Set(removed);if(nodes.some(n=>!ids.has(n.id)&&ids.has(n.bridgeNodeId)))throw Error('节点正在被用作中转，请先取消或修改桥接');}
function transportNode(state){const selected=state.nodes.find(n=>n.id===state.selected);return state.nodes.find(n=>n.id===selected?.bridgeNodeId)||selected;}
module.exports={bridgeable,validateBridge,checkBridgeReferences,transportNode};
