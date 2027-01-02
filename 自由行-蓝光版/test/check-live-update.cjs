// Optional: electron test/check-live-update.cjs. Does not load profiles or install packages.
const {app,net}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const dir=fs.mkdtempSync(path.resolve(__dirname,'../test-output/feed-'));
app.setPath('userData',dir);
app.whenReady().then(async()=>{
 const updater=require('../src/updates.cjs').create({
    current:require('../package.json').version,platform:'win-x64',dir,
    fetch:(url,opt)=>net.fetch(url,opt),quit(){throw Error('unexpected quit')}
 });
 let result=updater.action({cmd:'check'});
 for(let n=0;n<75&&result.phase==='checking';n++){
   await new Promise(done=>setTimeout(done,500));
   result=updater.action({cmd:'status'});
 }
 console.log('Live feed:',result.phase,result.version||'',result.error||'');
 app.exit(['available','current'].includes(result.phase)?0:1);
}).catch(e=>{console.log(e.message);app.exit(1)});
