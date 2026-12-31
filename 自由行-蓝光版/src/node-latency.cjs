'use strict';

// The health probe decides whether a core can start. Its cold handshake time
// must never replace the two-request measurement shown to users.
const LIVE_TTL = 120_000;
const TEST_TTL = 300_000;
class NodeLatency {
  constructor(onChange, measure) {
    this.onChange = onChange;
    this.measure = measure;
    this.entries = new Map();
    this.version = 0;
  }
  forget(id) {
    const entry = this.entries.get(id);
    if (!entry) return;
    this.entries.delete(id);
    this.version++;
    clearTimeout(entry.timer);
    entry.controller.abort();
  }
  clear() {
    for (const id of this.entries.keys()) this.forget(id);
  }
  // Each run owns its entry. A late resolution cannot repopulate a cleared
  // entry even if the user has already switched A -> B -> A.
  run(id, task, live) {
    const old = this.entries.get(id);
    if (old?.pending && old.live === live) return old.promise;
    this.forget(id);
    const entry = {live, pending:true, controller:new AbortController()};
    this.entries.set(id,entry);
    this.version++;
    entry.promise = Promise.resolve().then(async () => {
      const {signal} = entry.controller;
      signal.throwIfAborted();
      const value = await task(signal);
      signal.throwIfAborted();
      if (!Number.isFinite(value?.delay) || value.delay <= 0) throw Error('测试未返回有效结果');
      entry.delay = Math.max(1, Math.round(value.delay));
      return {...value, delay:entry.delay};
    }).finally(() => {
      if (this.entries.get(id) !== entry) return;
      entry.pending = false;
      entry.time = Date.now();
      const ttl = live ? LIVE_TTL : TEST_TTL;
      entry.expiresAt = entry.time + ttl;
      entry.timer = setTimeout(() => { this.forget(id); this.onChange?.(); },ttl);
      entry.timer.unref?.();
      this.version++;
      this.onChange?.();
    });
    this.onChange?.();
    return entry.promise;
  }
  refresh(id,port,auto=false) {
    const old = this.entries.get(id);
    if (auto && old?.live && old.delay && Date.now()-old.time < 30_000 && Date.now() >= old.time) return;
    // This listener is pinned to PROXY. The ordinary mixed port can route
    // a test host directly according to the user's application/site rules.
    return this.run(id,signal=>this.measure(port,signal),true);
  }
  snapshot(selected) {
    const now = Date.now(), nodeDelays = Object.create(null);
    for (const [id,entry] of this.entries) {
      if (entry.live && id !== selected) continue;
      if (!entry.pending && (now >= entry.expiresAt || now < entry.time)) continue;
      const {pending,time,expiresAt,live} = entry;
      nodeDelays[id] = {pending,time,expiresAt,live,delay:entry.delay ?? null};
    }
    return {nodeDelays, delayVersion:this.version, delay:nodeDelays[selected]?.delay ?? null};
  }
}
module.exports = {NodeLatency};
