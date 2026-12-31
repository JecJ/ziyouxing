'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const script = fs.readFileSync(require.resolve('../ui/app.js'), 'utf8');

// Run the actual page renderers without invoking native services or loading a user profile.
function ui() {
  const hooks = { init() {} };
  const title = { appendChild(el) { this.count = el.textContent; } };
  const actions = { addEventListener() {} };
  const context = vm.createContext({
    document: {
      addEventListener() {}, createElement() { return {}; },
      querySelector(selector) { return selector === '#page-title' ? title : actions; }
    },
    window: { addEventListener() {}, zyx: { subscribe() {}, invoke: () => new Promise(() => {}) } },
    ZyxNodeManager: { ...hooks, header: () => '' }, ZyxGroupEditor: hooks,
    ZyxNodeTests: { ...hooks, metric: () => '' }, ZyxQuickPreferences: hooks,
    ZyxGroupWorkflows: hooks, ZyxProfileShare: hooks, ZyxBridge: hooks,
    ZyxI18n: require('../ui/i18n.js')
  });
  vm.runInContext(script, context);
  const run = code => vm.runInContext(code, context);
  run(`S = {
    version: 'test', nodes: [], apps: [], rules: [], subscriptions: [],
    settings: { mode: 'smart' }, runtime: { logs: [], transfer: {down: 1, up: 0, downloadTotal: 5, uploadTotal: 0} }
  }`);
  function header(page) {
    run(`page='${page}';renderHeader()`);
    return actions.innerHTML;
  }
  return { run, header, title };
}

test('first import gives way to quick switching, with global mode only on overview', () => {
  const { run, header, title } = ui();
  assert.match(run('connectButton()'), /data-action="import"/);
  assert.doesNotMatch(header('overview') + run('overview()'), /openNodePicker|goNodes/);
  header('nodes');
  assert.equal(Number(title.count), 0);
  run("S.nodes=[{id:'x',name:'test'}]; S.selected='x'");
  const home = header('overview') + run('overview()');
  assert.equal(home.match(/openNodePicker/g)?.length, 1);
  assert.equal(home.match(/data-action="mode"/g)?.length, 3);
  assert.doesNotMatch(home, /goNodes|data-action="import"/);
  assert.doesNotMatch(home, /data-action="tun"/);
  header('nodes');
  assert.equal(Number(title.count), 1);
  run("S.runtime.mapping={x:{engine:'singbox'}}");
  assert.equal(run('activeEngine()'), 'sing-box');
});

test('routing and subscriptions have one add action even when empty', () => {
  const { run, header } = ui();
  for (const [page, label] of [['apps', '添加应用'], ['rules', '添加网站'], ['subscriptions', '添加订阅']]) {
    const bar = header(page);
    assert.ok(bar.includes(label));
    assert.equal(bar.match(/data-action="add(Route|Subscription)"/g)?.length, 1);
    assert.doesNotMatch(run(page+'Page()'), /data-action="(mode|tun|addRoute|addSubscription)"/);
  }
  run("S.apps=[{id:'a',name:'App',process:'a',mode:'proxy'}]");
  assert.match(run('appsPage()'), /data-change="app-mode"/);
  assert.match(run('appsPage()'), /data-change="app-node"/);
});

test('settings preserve native preferences without duplicating navigation or routing', () => {
  const settings = ui().run('settingsPage()');
  assert.doesNotMatch(settings, /mode-bar|data-page=|goRules|data-id="tun"|theme-option|data-change="language"/);
  for (const key of ['systemProxy','silentStart','startAtLogin','closeToTray']) {
    assert.equal(settings.split('data-id="'+key+'"').length, 2);
  }
  assert.match(settings, /id="local-port-form"/);
  assert.match(settings, /data-action="about"/);
  assert.match(settings, /data-action="quit"/);
});
