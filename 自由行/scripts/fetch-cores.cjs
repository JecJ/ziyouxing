const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '../resources');
async function download(url) {
  const file=path.join(require('node:os').tmpdir(),'zyx-'+crypto.randomUUID());
  try {
    execFileSync('powershell.exe',['-NoProfile','-Command',`$ErrorActionPreference='Stop'; Invoke-WebRequest -UseBasicParsing -Uri '${url.replaceAll("'","''")}' -OutFile '${file.replaceAll("'","''")}' -TimeoutSec 120`],{windowsHide:true,timeout:130000,stdio:'pipe'});
    return await fs.readFile(file);
  } finally {await fs.rm(file,{force:true});}
}
async function save(url, file) {
  const b = await download(url); await fs.mkdir(path.dirname(file), { recursive: true }); await fs.writeFile(file,b);
  return crypto.createHash('sha256').update(b).digest('hex');
}
async function release(repo) { return JSON.parse((await download(`https://api.github.com/repos/${repo}/releases/latest`)).toString()); }
async function main() {
  await fs.mkdir(root,{recursive:true});
  const manifest={ builtAt:new Date().toISOString(), components:[] };
  const m = await release('MetaCubeX/mihomo');
  console.log('Mihomo '+m.tag_name);
  const ma = m.assets.find(a => /windows-amd64-compatible.*\.zip$/.test(a.name)) || m.assets.find(a=>/windows-amd64-compatible.*\.gz$/.test(a.name));
  if(!ma) throw Error('No compatible Mihomo Windows binary');
  const mh=await save(ma.browser_download_url,path.join(root,ma.name));
  if(ma.name.endsWith('.gz')) await fs.writeFile(path.join(root,'mihomo.exe'),zlib.gunzipSync(await fs.readFile(path.join(root,ma.name))));
  else {
    const dir=path.join(root,'mihomo-extracted');
    execFileSync('powershell.exe',['-NoProfile','-Command',`Expand-Archive -LiteralPath '${path.join(root,ma.name).replaceAll("'","''")}' -DestinationPath '${dir.replaceAll("'","''")}' -Force`],{windowsHide:true});
    const files=await fs.readdir(dir); await fs.copyFile(path.join(dir,files.find(f=>f.endsWith('.exe'))),path.join(root,'mihomo.exe')); await fs.rm(dir,{recursive:true});
  }
  await fs.rm(path.join(root,ma.name));
  const x=await release('XTLS/Xray-core'); const xa=x.assets.find(a=>a.name==='Xray-windows-64.zip');
  console.log('Xray '+x.tag_name);
  const xzip=path.join(root,xa.name); const xh=await save(xa.browser_download_url,xzip);
  const xd=path.join(root,'xray-extracted');
  execFileSync('powershell.exe',['-NoProfile','-Command',`Expand-Archive -LiteralPath '${xzip.replaceAll("'","''")}' -DestinationPath '${xd.replaceAll("'","''")}' -Force`],{windowsHide:true});
  await fs.copyFile(path.join(xd,'xray.exe'),path.join(root,'xray.exe'));
  for(const file of ['geoip.dat','geosite.dat']) { try {await fs.copyFile(path.join(xd,file),path.join(root,file));}catch{} }
  await fs.rm(xd,{recursive:true}); await fs.rm(xzip);
  for(const [repo,tag,hash,url] of [['MetaCubeX/mihomo',m.tag_name,mh,ma.browser_download_url],['XTLS/Xray-core',x.tag_name,xh,xa.browser_download_url]]) {
    const name=repo.split('/')[1]; const source=`https://codeload.github.com/${repo}/zip/refs/tags/${tag}`;
    const sourceHash=await save(source,path.join(root,'source',`${name}-${tag}.zip`));
    await save(`https://raw.githubusercontent.com/${repo}/${tag}/LICENSE`,path.join(root,'licenses',`${name}.txt`));
    manifest.components.push({name,version:tag,url,archiveSha256:hash,source,sourceSha256:sourceHash,binarySha256:crypto.createHash('sha256').update(await fs.readFile(path.join(root,name==='mihomo'?'mihomo.exe':'xray.exe'))).digest('hex')});
  }
  for(const [filename,url] of [
    ['cn-domain.mrs','https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/cn.mrs'],
    ['cn-ip.mrs','https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geoip/cn.mrs']
  ]) {const sha256=await save(url,path.join(root,filename));manifest.components.push({name:filename,url,sha256});}
  await save('https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/master/LICENSE',path.join(root,'licenses','routing-data.txt'));
  await save('https://www.gnu.org/licenses/gpl-3.0.txt',path.resolve(__dirname,'../LICENSE'));
  await fs.writeFile(path.join(root,'manifest.json'),JSON.stringify(manifest,null,2));
  console.log(JSON.stringify(manifest,null,2));
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
