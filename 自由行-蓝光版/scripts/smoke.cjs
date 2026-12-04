const fs=require('node:fs/promises');const path=require('node:path');const {execFileSync}=require('node:child_process');const YAML=require('yaml');const {parseProfile}=require('../src/profiles.cjs');const {buildConfig}=require('../src/config.cjs');
async function main(){
  const root=path.resolve(__dirname,'..'),resources=path.join(root,'resources'),dir=path.join(root,'test-output/core');await fs.mkdir(dir,{recursive:true});
  for(const name of ['cn-domain.mrs','cn-ip.mrs'])await fs.copyFile(path.join(resources,name),path.join(dir,name));
  const link='vless://11111111-1111-4111-8111-111111111111@192.0.2.1:443?security=reality&sni=www.example.com&pbk=abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG&sid=abcd&flow=xtls-rprx-vision#Documentation';
  const nodes=parseProfile(link).nodes;nodes.push({...structuredClone(nodes[0]),id:'xray-test',preference:'xray'});
  const state={nodes,selected:nodes[0].id,apps:[{path:'C:\\Example\\browser.exe',mode:'smart'}],rules:[],settings:{mode:'smart',tun:false}};
  const config=buildConfig(state,{resourceDir:resources,runtimeDir:dir,token:'smoke-only',ports:{mixed:27890,api:29091,dns:21053,bridge:31000},corePaths:{mihomo:path.join(resources,'mihomo.exe'),xray:path.join(resources,'xray.exe')}});
  const m=path.join(dir,'mihomo.yaml'),x=path.join(dir,'xray.json');await fs.writeFile(m,YAML.stringify(config.mihomo));await fs.writeFile(x,JSON.stringify(config.xray));
  for(const [file,args] of [['mihomo.exe',['-t','-d',dir,'-f',m]],['xray.exe',['run','-test','-c',x]]]){
    try{const output=execFileSync(path.join(resources,file),args,{windowsHide:true,encoding:'utf8',timeout:30000,env:{...process.env,XRAY_LOCATION_ASSET:resources}});console.log(file+' configuration OK\n'+output);}catch(e){console.error(e.stdout?.toString(),e.stderr?.toString());throw e;}
  }
  console.log('Both bundled cores accepted generated configuration. No proxy or TUN was enabled.');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
