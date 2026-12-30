const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');const {execFileSync}=require('node:child_process');
async function main(){const root=path.resolve(__dirname,'../resources');const components=[];
 for(const [name,version,file,repo] of [['mihomo','v1.19.36','mihomo.exe','MetaCubeX/mihomo'],['Xray-core','v26.12.22','xray.exe','XTLS/Xray-core'],['sing-box','v1.14.12','sing-box.exe','SagerNet/sing-box']]){
  const source=`https://codeload.github.com/${repo}/zip/refs/tags/${version}`;components.push({name,version,binary:file,binarySha256:crypto.createHash('sha256').update(await fs.readFile(path.join(root,file))).digest('hex'),source,sourceSha256:crypto.createHash('sha256').update(await fs.readFile(path.join(root,'source',`${name}-${version}.zip`))).digest('hex')});
 }
 for(const filename of ['cn-domain.mrs','cn-ip.mrs'])components.push({name:filename,source:'https://github.com/MetaCubeX/meta-rules-dat',sha256:crypto.createHash('sha256').update(await fs.readFile(path.join(root,filename))).digest('hex')});
 const license=path.join(root,'licenses/routing-data.txt');execFileSync('powershell.exe',['-NoProfile','-Command',`$ErrorActionPreference='Stop'; Invoke-WebRequest -UseBasicParsing -Uri 'https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/master/LICENSE' -OutFile '${license.replaceAll("'","''")}' -TimeoutSec 30`],{windowsHide:true});
 await fs.copyFile(path.join(root,'licenses/mihomo.txt'),path.resolve(__dirname,'../LICENSE'));
 await fs.writeFile(path.join(root,'manifest.json'),JSON.stringify({builtAt:new Date().toISOString(),components},null,2));console.log('Resource manifest and licenses complete.');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
