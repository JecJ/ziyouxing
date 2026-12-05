const {test}=require('node:test'),assert=require('node:assert/strict');
const {realDelay}=require('../src/real-delay.cjs');
test('real GET delay samples twice, keeps smaller valid time and falls back only through the proxy request',async()=>{
 const calls=[];let samples=[120,55];let r=await realDelay(1080,['https://example.test/204'],async url=>{calls.push(url);return {delay:samples.shift()};});assert.equal(r.delay,55);assert.equal(r.method,'real-http-get');assert.equal(calls.length,2);
 let count=0;r=await realDelay(1080,['https://blocked.test/204','https://backup.test/204'],async url=>{count++;if(url.includes('blocked'))throw Error('blocked');return {delay:70};});assert.equal(count,4);assert.equal(r.target,'backup.test');
 await assert.rejects(realDelay(1080,['https://example.test/204'],async()=>({delay:-1})),/测试失败/);
});
