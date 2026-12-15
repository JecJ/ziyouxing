const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const proxy=require('../src/macos-proxy.cjs');
const {corePaths}=require('../src/platform.cjs');
const {Runtime}=require('../src/runtime.cjs');

test('macOS backup covers enabled services and restores HTTP, HTTPS, SOCKS and PAC states',async()=>{
  const snapshot=await proxy.captureSnapshot(async args=>{
    if(args[0]==='-listallnetworkservices')return 'An asterisk denotes disabled services.\nWi-Fi\nUSB Ethernet\n*Disabled VPN\n';
    if(args[0]==='-getautoproxyurl')return 'URL: https://example.invalid/proxy.pac\nEnabled: Yes\n';
    if(args[0]==='-getproxyautodiscovery')return 'Auto Proxy Discovery: Off\n';
    return 'Enabled: Yes\nServer: old-proxy.invalid\nPort: 8888\nAuthenticated Proxy Enabled: 0\n';
  });
  assert.equal(snapshot.services.length,2);
  const setting=proxy.setCommands(snapshot,57700).join('\n');
  assert.ok(setting.includes("'-setwebproxy' 'Wi-Fi' '127.0.0.1' '57700'"));
  assert.ok(setting.includes("'-setautoproxystate' 'USB Ethernet' 'off'"));
  const restoring=proxy.restoreCommands(snapshot).join('\n');
  assert.ok(restoring.includes("'-setsecurewebproxy' 'Wi-Fi' 'old-proxy.invalid' '8888'"));
  assert.ok(restoring.includes("'-setautoproxystate' 'Wi-Fi' 'on'"));
  assert.ok(!restoring.includes('setautoproxyurl'),'PAC URL is preserved by never changing it');
});
test('authenticated proxies and unreadable settings are rejected before writes',async()=>{
  for(const output of ['Enabled: Yes\nServer: proxy\nPort: 8080\nAuthenticated Proxy Enabled: 1','unexpected output']){
    await assert.rejects(proxy.captureSnapshot(async args=>args[0]==='-listallnetworkservices'?'Header\nWi-Fi':output));
  }
});
test('empty old proxy configuration restores disabled state without invalid port 0 command',()=>{
  const proxies=Object.fromEntries(['web','secureweb','socksfirewall'].map(type=>[type,{server:'',port:0,enabled:false}]));
  const commands=proxy.restoreCommands({version:1,services:[{name:"Bob's Wi-Fi; $(touch /tmp/never)",proxies,autoEnabled:false,discoveryEnabled:false}]});
  assert.equal(commands.length,5);
  assert.ok(commands[0].includes("'Bob'\"'\"'s Wi-Fi; $(touch /tmp/never)'"));
  assert.ok(commands[0].endsWith("'off'"));
});
test('macOS core paths use native binary names',()=>{
  const cores=corePaths('/Applications/自由行.app/Contents/Resources/cores','darwin');
  assert.equal(path.basename(cores.mihomo),'mihomo');assert.equal(path.basename(cores.xray),'xray');
});
test('multiple probe failures preserve the working session instead of forcing disconnection',async()=>{
  const runtime=new Runtime('unused','unused');runtime.status='connected';runtime.state={selected:'test'};runtime.failures=0;
  runtime.probe=async()=>{throw Error('simulated test-address outage');};
  runtime.stop=async()=>{throw Error('must not stop on probe failure');};
  for(let i=0;i<4;i++)await runtime.checkHealth();
  assert.equal(runtime.status,'connected');assert.equal(runtime.failures,4);
  runtime.probe=async()=>42;await runtime.checkHealth();
  assert.equal(runtime.failures,0);assert.equal(runtime.delay,42);
});
test('health check does not start overlapping probes',async()=>{
  const runtime=new Runtime('unused','unused');runtime.status='connected';runtime.state={selected:'test'};
  let done,calls=0;runtime.probe=()=>{calls++;return new Promise(resolve=>{done=resolve;});};
  const first=runtime.checkHealth();await runtime.checkHealth();assert.equal(calls,1);done(1);await first;
});
