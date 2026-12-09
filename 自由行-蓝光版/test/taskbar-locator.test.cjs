const {test}=require('node:test'),assert=require('node:assert/strict'),{EventEmitter}=require('node:events'),{PassThrough,Writable}=require('node:stream');
const {createTaskbarLocator}=require('../src/taskbar-locator.cjs');
test('warm locator reuses a hidden helper and resolves each fresh icon request from split JSON lines',async()=>{
 let starts=0,child,args;const locator=createTaskbarLocator({spawnProcess:(exe,a,opts)=>{starts++;args=a;assert.equal(exe,'powershell.exe');assert.equal(opts.windowsHide,true);child=new EventEmitter();child.stdout=new PassThrough();child.stderr=new PassThrough();child.kill=()=>{child.killed=true;};child.stdin=new Writable({write(buf,enc,cb){const q=JSON.parse(buf);setImmediate(()=>{const line=JSON.stringify({id:q.id,result:{source:'taskbar-button-msaa',rect:{x:q.x,y:q.y,width:49,height:40}}})+'\n';child.stdout.write(line.slice(0,10));child.stdout.write(line.slice(10));});cb();}});setImmediate(()=>child.stdout.write('{"ready":true}\n'));return child;}});
 await locator.warm();assert.ok(args.includes('-Server'));assert.equal((await locator.query({x:541,y:1040})).rect.x,541);assert.equal((await locator.query({x:737,y:1040})).rect.x,737);assert.equal(starts,1);locator.close();assert.equal(child.killed,true);assert.equal(await locator.query({x:1,y:2}),null);
});
test('helper exit resolves pending query without inventing a location',async()=>{
 const locator=createTaskbarLocator({spawnProcess:()=>{const child=new EventEmitter();child.stdout=new PassThrough();child.stderr=new PassThrough();child.kill=()=>{};child.stdin=new Writable({write(buf,enc,cb){setImmediate(()=>child.emit('exit',1));cb();}});setImmediate(()=>child.stdout.write('{"ready":true}\n'));return child;}});
 assert.equal(await locator.query({x:1,y:2}),null);locator.close();
});
