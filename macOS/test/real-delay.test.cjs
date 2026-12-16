const {test} = require('node:test');
const assert = require('node:assert/strict');
const net = require('node:net');
const {once} = require('node:events');
const {realDelay} = require('../src/real-delay.cjs');

test('two GETs share one SOCKS tunnel, exclude startup, and reject a timed out pair', async t => {
  let tunnels = 0;
  const times = [];
  const server = net.createServer(socket => {
    tunnels++;
    socket.once('data', () => {
      socket.write(Buffer.from([5,0]));
      socket.once('data', () => {
        socket.write(Buffer.from([5,0,0,1,127,0,0,1,0,0]));
        let input = '';
        socket.on('data', chunk => {
          input += chunk;
          if (!input.includes('\r\n\r\n')) return;
          assert.match(input, /^GET \/test /);
          input = '';
          times.push(performance.now());
          if (times.length === 4) return;
          setTimeout(() => socket.write('HTTP/1.1 204 No Content\r\nConnection: keep-alive\r\n\r\n'),times.length === 1 ? 120 : 20);
        });
      });
    });
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const run=()=>realDelay(server.address().port,'http://example.invalid/test');
  const {delay,samples}=await run();
  assert.equal(tunnels,1);
  assert.equal(times.length,2);
  assert.ok(times[1]-times[0]>=210);
  assert.equal(delay,Math.min(...samples));
  await assert.rejects(run(),/超时/);
  assert.equal(tunnels,2);
});
