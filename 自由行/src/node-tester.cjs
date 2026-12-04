const {transportNode}=require('./node-bridge.cjs');
const {probeTargets}=require('./delay-probe.cjs');const {canXray}=require('./profiles.cjs');
const {Runtime,freePort}=require('./runtime.cjs');const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),http=require('node:http'),https=require('node:https'),tls=require('node:tls');
const {download}=require('./test-download.cjs');
class NodeTester {
 constructor(resourceDir,urls={}){this.resourceDir=resourceDir;this.busy=false;this.testUrls=urls;this.urls={delay:'https://www.gstatic.com/generate_204',speed:'https://speed.cloudflare.com/__down?bytes=10000000',...urls};}
 async run(state,id,kind){if(!['delay','speed'].includes(kind))throw Error('测试类型无效');if(this.busy)throw Error('已有测试正在进行，请稍候');const n=state.nodes.find(n=>n.id===id);if(!n)throw Error('节点不存在');this.busy=true;let dir,runtime;
  try{dir=await fs.mkdtemp(path.join(os.tmpdir(),'ziyouxing-test-'));runtime=new Runtime(this.resourceDir,dir,()=>{});runtime.busy=true;runtime.token=require('node:crypto').randomBytes(24).toString('hex');runtime.ports={mixed:await freePort(),api:await freePort(),dns:await freePort(),bridge:await freePort()};const transport=transportNode({...state,selected:id}),isolated={nodes:state.nodes.filter(x=>x.id===id||x.id===n.bridgeNodeId).map(x=>structuredClone(x)),selected:id,apps:[],rules:[],settings:{mode:'global',tun:false,systemProxy:false}};const measure=async()=>kind==='delay'?probeTargets(runtime,id,this.testUrls.delay?[this.testUrls.delay]:['https://www.gstatic.com/generate_204','https://cp.cloudflare.com/generate_204']):download(runtime.ports.mixed,this.urls.speed,kind);let result;try{await runtime.launch(isolated);result=await measure();}catch(first){if(kind!=='delay'||transport.preference!=='auto'||!transport.mihomo||!canXray(transport))throw first;await runtime.killCores();runtime.overrides[transport.id]='xray';await runtime.launch(isolated);result=await measure();}return {...result,engine:runtime.mapping[transport.id].engine,time:Date.now()};}
  finally{try{if(runtime)await runtime.killCores();}finally{if(dir&&path.dirname(dir)===os.tmpdir()&&path.basename(dir).startsWith('ziyouxing-test-'))await fs.rm(dir,{recursive:true,force:true});this.busy=false;}}
 }
}
module.exports={NodeTester,download};
