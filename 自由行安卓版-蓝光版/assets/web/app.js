"use strict";
(() => {
  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v != null ? v : "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  let state = null;
  let page = "home";
  let sequence = 0;
  let pending = /* @__PURE__ */ new Map();
  let modalData = null;
  let toastTimer;
  let renderKey = "";
  const labels = { home: "\u9996\u9875", nodes: "\u8282\u70B9", apps: "\u5206\u6D41", subscriptions: "\u8BA2\u9605", settings: "\u8BBE\u7F6E" };
  const themeLabels = { light: "\u6D45\u8272", dark: "\u6DF1\u8272", system: "\u8DDF\u968F\u7CFB\u7EDF" };
  const modeLabels = { smart: "\u667A\u80FD\u5206\u6D41", global: "\u5168\u5C40\u4EE3\u7406", direct: "\u5168\u90E8\u76F4\u8FDE" };
  const appModes = { default: "\u8DDF\u968F\u9ED8\u8BA4", direct: "\u76F4\u8FDE", proxy: "\u8D70\u4EE3\u7406", smart: "\u667A\u80FD\u5206\u6D41" };
  const icons = { home: '<path d="m3 10 9-7 9 7v11h-6v-7H9v7H3V10Z"/>', nodes: '<rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M7 6h.1M7 17h.1M12 7h5M12 18h5"/>', apps: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><path d="M14 18h7m-3.5-4v7"/>', subscriptions: '<path d="m12 3 10 5-10 5L2 8l10-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>', settings: '<path d="m9 3-1 3-3 1-2 4 2 2v4l4 2 3-1 3 1 4-2v-4l2-2-2-4-3-1-1-3H9Z"/><circle cx="12" cy="11" r="3"/>' };
  function call(action, payload = {}) {
    return new Promise((resolve, reject) => {
      const id = ++sequence;
      pending.set(id, { resolve, reject });
      Native.post(JSON.stringify({ id, action, payload }));
      setTimeout(() => {
        if (pending.has(id)) {
          pending.delete(id);
          reject(Error("\u64CD\u4F5C\u7B49\u5F85\u8D85\u65F6\uFF0C\u8BF7\u7A0D\u540E\u67E5\u770B\u72B6\u6001"));
        }
      }, 9e4);
    });
  }
  window.receiveReply = (r) => {
    const p = pending.get(r.id);
    if (!p) return;
    pending.delete(r.id);
    if (r.ok) p.resolve(r.value);
    else p.reject(Error(r.error));
  };
  window.receiveState = (s) => {
    state = s;
    if (!uiSuspended) render();
  };
  window.notice = (message, duration = 1e4) => {
    const el = $("#toast");
    el.textContent = message;
    clearTimeout(toastTimer);
    if (el.showPopover) {
      if (el.matches(":popover-open")) el.hidePopover();
      el.showPopover();
    } else {
      ($("#modal").open ? $("#modal") : document.body).appendChild(el);
      el.style.display = "block";
    }
    toastTimer = setTimeout(() => {
      if (el.hidePopover && el.matches(":popover-open")) el.hidePopover();
      else el.style.display = "none";
    }, duration);
  };
  window.goBack = () => {
    if (window.ZyxGroupWorkflows && ZyxGroupWorkflows.closeIfOpen()) return;
    if (document.querySelector(".qr-dialog[open]")) ZyxQr.stop();
    else if ($("#modal").open) close();
    else if (page === "rules") switchMainPage("apps");
    else if (page === "logs") switchMainPage("settings");
    else if (page !== "home") switchMainPage("home");
    else call("background").catch((e) => notice(e.message));
  };
  const connected = () => state.runtime.status === "connected";
  const busy = () => ["starting", "switching", "stopping"].includes(state.runtime.status);
  let powerClock = { phase: "off", since: performance.now() };
  const powerPhase = () => state.runtime.status === "stopping" ? "stopping" : connected() ? "on" : busy() ? "pending" : "off";
  const nodeName = (id) => {
    var _a2;
    return ((_a2 = state.nodes.find((n) => n.id === id)) == null ? void 0 : _a2.name) || "\u672A\u9009\u62E9\u8282\u70B9";
  };
  const button = (action, label, cls = "", id = "") => `<button type="button" class="${cls}" data-action="${action}" data-id="${esc(id)}">${label}</button>`;
  const options = (map, selected) => Object.entries(map).map(([k, v]) => `<option value="${esc(k)}"${k === selected ? " selected" : ""}>${esc(v)}</option>`).join("");
  const nodeOptions = (id) => `<option value="">\u9ED8\u8BA4\u8282\u70B9</option>` + state.nodes.map((n) => `<option value="${n.id}"${id === n.id ? " selected" : ""}>${esc(n.name)}</option>`).join("");
  const bytes = (n) => n < 1024 ? Math.round(n) + " B" : n < 1048576 ? (n / 1024).toFixed(1) + " KB" : n < 1073741824 ? (n / 1048576).toFixed(1) + " MB" : (n / 1073741824).toFixed(2) + " GB";
  function empty(symbol, title, text) {
    return `<div class="card empty">${symbol ? `<div class="empty-icon">${symbol}</div>` : ""}<h2>${title}</h2><p>${text}</p></div>`;
  }
  function modes() {
    return `<div class="segments">${Object.entries(modeLabels).map(([k, v]) => button("mode", v, state.settings.mode === k ? "active" : "", k)).join("")}</div>`;
  }
  function syncNavIndicator() {
    const nav = $("#nav"), selected = nav.querySelector("button.active .nav-icon");
    let indicator = nav.querySelector(".nav-selection-indicator");
    if (!indicator) {
      indicator = document.createElement("span");
      indicator.className = "nav-selection-indicator";
      indicator.setAttribute("aria-hidden", "true");
      nav.prepend(indicator);
    }
    if (!selected) {
      indicator.style.opacity = "0";
      return;
    }
    const r = selected.getBoundingClientRect(), n = nav.getBoundingClientRect();
    indicator.style.opacity = "1";
    indicator.style.width = r.width + "px";
    indicator.style.height = r.height + "px";
    indicator.style.top = r.top - n.top + "px";
    indicator.style.transform = "translateX(" + (r.left - n.left) + "px)";
  }
  const routeFolds = /* @__PURE__ */ new Set();
  const routeCounts = {};
  let routeObserver;
  let routeFrame;
  let routeView;
  let routeSchedule;
  window.addEventListener("resize", () => {
    if (routeSchedule) routeSchedule();
  });
  function mountRouteTabs(view, data) {
    if (routeObserver) routeObserver.disconnect();
    cancelAnimationFrame(routeFrame);
    routeSchedule = null;
    const previous = routeView;
    routeView = view;
    if (view !== "apps" && view !== "rules") return;
    const count = data[view].length;
    if (count > routeCounts[view]) routeFolds.delete(view);
    routeCounts[view] = count;
    const mobile = document.getElementById("page-viewport");
    const main = document.querySelector("main");
    const scroller = mobile || (/auto|scroll/.test(getComputedStyle(main).overflowY) ? main : document.scrollingElement);
    if (previous !== view) scroller.scrollTop = 0;
    const content = document.getElementById("content");
    const panel = document.createElement("div");
    panel.className = "route-panel";
    panel.id = "route-panel";
    const body = document.createElement("div");
    body.className = "route-body";
    for (const child of Array.from(content.children)) {
      if (!child.classList.contains("glass-page-label")) body.appendChild(child);
    }
    panel.appendChild(body);
    const bar = document.createElement("div");
    bar.className = "route-tabs";
    const sites = view === "rules";
    bar.innerHTML = `<button type="button" data-page="apps" aria-pressed="${!sites}"><span>\u5E94\u7528\u5206\u6D41</span><b>${data.apps.length}</b></button>
    <button type="button" ${mobile ? 'data-action="goRules"' : 'data-page="rules"'} aria-pressed="${sites}"><span>\u7F51\u7AD9\u5206\u6D41</span><b>${data.rules.length}</b></button>
    <button type="button" class="route-fold" aria-controls="route-panel" hidden></button>`;
    content.appendChild(bar);
    content.appendChild(panel);
    const fold = bar.querySelector(".route-fold");
    function measure() {
      if (!body.isConnected) return;
      const root = scroller === document.scrollingElement;
      const bounds = scroller.getBoundingClientRect();
      const height = root ? window.innerHeight : scroller.clientHeight;
      const top = panel.getBoundingClientRect().top - (root ? 0 : bounds.top) + scroller.scrollTop;
      const reserve = mobile ? document.getElementById("nav").offsetHeight + 12 : 16;
      const last = body.querySelectorAll(".app-route-row,tbody tr,.route-site");
      let end = null;
      for (let i = last.length - 1; i >= 0; i--) {
        if (last[i].offsetHeight) {
          end = last[i];
          break;
        }
      }
      const needed = end ? end.getBoundingClientRect().bottom - body.getBoundingClientRect().top : 0;
      const overflow = !!end && top + needed + reserve > height + 1;
      if (!overflow) routeFolds.delete(view);
      const closed = overflow && routeFolds.has(view);
      if (panel.dataset.closed !== String(closed)) {
        if (panel.dataset.closed === void 0) panel.hidden = closed;
        else ZyxDialogMotion.fold(panel, closed);
        panel.dataset.closed = String(closed);
      }
      fold.hidden = !overflow;
      fold.setAttribute("aria-expanded", String(!closed));
      const label = closed ? "\u5C55\u5F00" : "\u6536\u8D77";
      if (fold.dataset.label !== label) {
        fold.dataset.label = label;
        fold.innerHTML = "<span>" + label + "</span>";
      }
    }
    fold.onclick = () => {
      if (routeFolds.has(view)) routeFolds.delete(view);
      else routeFolds.add(view);
      scroller.scrollTop = 0;
      measure();
    };
    const schedule = () => {
      if (body.isConnected) {
        cancelAnimationFrame(routeFrame);
        routeFrame = requestAnimationFrame(measure);
      }
    };
    routeSchedule = schedule;
    body.addEventListener("input", schedule);
    if (content.getAnimations) for (const anim of content.getAnimations()) anim.finished.then(schedule, () => {
    });
    if (window.ResizeObserver) {
      routeObserver = new ResizeObserver(schedule);
      for (const el of [body, scroller, bar, document.getElementById("nav")]) routeObserver.observe(el);
    }
    measure();
    setTimeout(schedule, 300);
  }
  function render(force = false) {
    var _a2, _b;
    if (window.ZyxNodeDragging) return;
    if (!state) return;
    document.body.dataset.view = page;
    ZyxI18n.set(state.settings.language);
    document.documentElement.dataset.theme = state.dark ? "dark" : "light";
    if (!$("#nav").children.length) $("#nav").innerHTML = Object.entries(labels).map(([id, label]) => `<button data-page="${id}" class="${page === id ? "active" : ""}"><span class="nav-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${icons[id]}</svg></span>${label}</button>`).join("");
    $("#nav").querySelectorAll("[data-page]").forEach((button2) => {
      const active = button2.dataset.page === (page === "rules" ? "apps" : page);
      button2.classList.toggle("active", active);
      if (active) button2.setAttribute("aria-current", "page");
      else button2.removeAttribute("aria-current");
    });
    syncNavIndicator();
    ZyxNodeTests.sync();
    const key = JSON.stringify({ page, nodes: state.nodes, apps: state.apps, selected: state.selected, settings: state.settings, subscriptions: state.subscriptions, rules: state.rules, groups: state.groups, expandedGroups: state.expandedGroups });
    if (!force && page !== "home" && key === renderKey) {
      if (page === "nodes") refreshDelayViews();
      return;
    }
    renderKey = key;
    const oldGroups = /* @__PURE__ */ new Map();
    if (page === "nodes") for (const el of document.querySelectorAll("[data-node-group]")) {
      oldGroups.set(el.dataset.nodeGroup, { expanded: el.dataset.expanded, height: el.querySelector(".node-group-body").getBoundingClientRect().height });
    }
    const filter = (_a2 = $("#search")) == null ? void 0 : _a2.value, focused = ((_b = document.activeElement) == null ? void 0 : _b.id) === "search";
    const addLabel = { nodes: "\u5BFC\u5165\u8282\u70B9", subscriptions: "\u6DFB\u52A0\u8BA2\u9605", apps: "\u6DFB\u52A0\u5E94\u7528", rules: "\u6DFB\u52A0\u7F51\u7AD9" }[page];
    $("#header-add").hidden = !addLabel;
    $("#header-add").setAttribute("aria-label", addLabel || "\u6DFB\u52A0");
    const heading = { nodes: "\u8282\u70B9\u7BA1\u7406", apps: "\u5206\u6D41", subscriptions: "\u6211\u7684\u8BA2\u9605", settings: "\u504F\u597D\u8BBE\u7F6E", rules: "\u5206\u6D41", logs: "\u8FD0\u884C\u8BB0\u5F55" }[page];
    const count = page === "nodes" ? state.nodes.length : page === "subscriptions" ? state.subscriptions.length : null;
    const header = heading ? `<div class="glass-page-label"><div class="glass-kicker">ZIYOUXING / BLUEGLASS</div><h1>${heading}${count === null ? "" : `<span class="page-count badge">${count}</span>`}</h1></div>` : "";
    $("#content").innerHTML = header + ({ home, nodes, apps, subscriptions, settings, rules, logs }[page] || home)();
    mountRouteTabs(page, state);
    refreshNodePicker();
    ZyxGroupWorkflows.sync();
    if (page === "nodes") {
      if ($("#search") && filter) {
        $("#search").value = filter;
        ZyxGroups.filter(document, filter);
        if (focused) $("#search").focus({ preventScroll: true });
      }
      if (!filter) for (const el of document.querySelectorAll("[data-node-group]")) {
        const old = oldGroups.get(el.dataset.nodeGroup);
        if (old && old.expanded !== el.dataset.expanded) ZyxDialogMotion.fold(el.querySelector(".node-group-body"), el.dataset.expanded !== "true", old.height);
      }
      refreshDelayViews();
    }
    ZyxSlidingChoices.sync();
    if (page === "home") {
      const power = document.querySelector(".glass-hero .power");
      if (power) power.style.setProperty("--power-breathe-offset", -((performance.now() - powerClock.since) / 1e3) + "s");
    }
  }
  function exitInfoView(info) {
    if (!info || info.pending) return '<span class="exit-location muted tiny">\u8282\u70B9\u51FA\u53E3 \xB7 \u67E5\u8BE2\u4E2D\u2026</span>';
    if (info.error) return '<span class="exit-location muted tiny">\u8282\u70B9\u51FA\u53E3 \xB7 \u6682\u672A\u83B7\u53D6</span>';
    const code = /^[A-Z]{2}$/.test(info.countryCode) ? info.countryCode.toLowerCase() : "";
    return `<span class="exit-location" title="${esc(info.country)}"><img src="flags/${code}.svg" alt="${esc(info.countryCode)}"><span>${esc(info.ip)}</span></span>`;
  }
  function firstNode() {
    return `<div class="glass-kicker">YOUR NETWORK, YOUR WAY</div>
   <div class="glass-hero first-connection"><img class="glass-orbit" src="network-orbit.svg" alt="">
     <div class="glass-hero-copy"><h2>\u8FD8\u6CA1\u6709\u8282\u70B9</h2><p>\u7C98\u8D34\u94FE\u63A5\u3001\u626B\u7801\u6216\u4ECE\u6587\u4EF6\u548C\u8BA2\u9605\u5BFC\u5165\u3002</p></div>
     ${button("import", "\u5BFC\u5165\u9996\u4E2A\u8282\u70B9", "primary first-import")}
   </div>
   <div class="card mode-card"><div class="card-head"><h2>\u8FDE\u63A5\u6A21\u5F0F</h2></div>${modes()}</div>`;
  }
  function home() {
    if (!state.nodes.length && !connected() && !busy()) return firstNode();
    const r = state.runtime, phase = powerPhase();
    if (powerClock.phase !== phase) powerClock = { phase, since: performance.now() };
    const powerLabel = phase === "stopping" ? "\u6B63\u5728\u65AD\u5F00\u2026" : r.status === "switching" ? "\u6B63\u5728\u5207\u6362\u8282\u70B9\u2026" : phase === "pending" ? "\u6B63\u5728\u8FDE\u63A5\u2026" : connected() ? "\u70B9\u51FB\u65AD\u5F00" : "\u70B9\u51FB\u8FDE\u63A5";
    return `<div class="glass-kicker">YOUR NETWORK, YOUR WAY</div><div class="glass-hero"><img class="glass-orbit" src="network-orbit.svg" alt=""><div class="glass-hero-copy"><span class="badge ${connected() ? "green" : ""}"><span class="dot"></span>${phase === "stopping" ? "\u6B63\u5728\u65AD\u5F00" : connected() ? "\u5DF2\u8FDE\u63A5" : busy() ? "\u6B63\u5728\u8FDE\u63A5" : "\u672A\u8FDE\u63A5"}</span><h2>${phase === "stopping" ? "\u6B63\u5728\u65AD\u5F00\uFF0C<br>\u7A0D\u5019\u7247\u523B\u3002" : r.status === "switching" ? "\u6B63\u5728\u5207\u6362\u8282\u70B9\uFF0C<br>\u8BF7\u7A0D\u5019\u3002" : phase === "pending" ? "\u6B63\u5728\u8FDE\u63A5\uFF0C<br>\u5373\u5C06\u62B5\u8FBE\u3002" : connected() ? "\u81EA\u7531\u8FDE\u63A5\uFF0C<br>\u5DF2\u5C31\u7EEA\u3002" : "\u6BCF\u4E00\u6B21\u8FDE\u63A5\uFF0C<br>\u81EA\u7531\u62B5\u8FBE\u3002"}</h2><p>${connected() ? esc(r.engine) + " \xB7 Android VPN \u6B63\u5728\u8FD0\u884C" : esc(modeLabels[state.settings.mode] || modeLabels.smart)}</p><button type="button" class="power power-${phase} ${connected() ? "on" : ""} ${busy() ? "busy" : ""}" data-action="${connected() ? "disconnect" : "connect"}" aria-label="${phase === "stopping" ? "\u6B63\u5728\u65AD\u5F00\u2026" : r.status === "switching" ? "\u6B63\u5728\u5207\u6362\u8282\u70B9\u2026" : phase === "pending" ? "\u6B63\u5728\u8FDE\u63A5\u2026" : connected() ? "\u65AD\u5F00\u8FDE\u63A5" : "\u8FDE\u63A5\u7F51\u7EDC"}" aria-pressed="${connected()}"${busy() ? " disabled" : ""}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 2v9M6.4 5.7a8 8 0 1 0 11.2 0"/></svg></button><div class="power-caption">${powerLabel}</div></div>${connected() ? exitInfoView(r.exitInfo) : ""}<div class="node-current row" data-action="openNodePicker" role="button" tabindex="0"><div><strong>${esc(nodeName(state.selected))}</strong><small>\u5F53\u524D\u8282\u70B9 \xB7 \u70B9\u51FB\u5207\u6362</small></div><span>\u203A</span></div></div>${r.error ? `<div class="info error">${esc(r.error)}</div>` : ""}<div class="glass-metrics"><div class="card glass-metric"><span class="metric-symbol">\u2193</span><div><span class="muted">\u5F53\u524D\u4E0B\u8F7D</span><div class="metric">${bytes(r.down)}<small>/s</small></div><div class="metric-sub">\u7D2F\u8BA1 ${bytes(r.download)}</div></div></div><div class="card glass-metric"><span class="metric-symbol mint">\u2191</span><div><span class="muted">\u5F53\u524D\u4E0A\u4F20</span><div class="metric">${bytes(r.up)}<small>/s</small></div><div class="metric-sub">\u7D2F\u8BA1 ${bytes(r.upload)}</div></div></div></div><div class="card mode-card"><div class="card-head"><h2>\u8FDE\u63A5\u6A21\u5F0F</h2>${delayView()}</div>${modes()}</div>`;
  }
  const glyphs = {
    refresh: "M20 11a8 8 0 1 0-.9 5M20 4v7h-7",
    speed: "M3 18a10 10 0 1 1 18 0H3Zm9-4 5-6M6 12l1 1M12 6v2",
    tools: "M3 7h9m5 0h4M3 17h4m5 0h9M17 7a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0ZM12 17a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0Z",
    more: "M5 12h.1M12 12h.1M19 12h.1",
    name: "m4 15 11-11a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-6 1Zm10-10 5 5",
    edit: "M10 4H5v16h14v-5M9 12l10-10 3 3-10 10-4 1z",
    folder: "M3 7V5a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z",
    batch: "M9 4h12M9 12h12M9 20h12M2 4l1 1 3-3M2 12l1 1 3-3M2 20l1 1 3-3",
    fold: "m6 4 6 6 6-6M6 20l6-6 6 6",
    expand: "m6 9 6-6 6 6M6 15l6 6 6-6",
    share: "M4 11v9h16v-9M12 15V3m-5 5 5-5 5 5",
    trash: "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7",
    sort: "M7 4v16m-4-4 4 4 4-4m6 4V4m-4 4 4-4 4 4",
    bridge: "M10 14l4-4m-2-3 2-2a4 4 0 0 1 6 6l-2 2M6 11l-2 2a4 4 0 0 0 6 6l2-2"
  };
  function glyph(name) {
    return `<svg class="nd-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name === "more" ? 3.5 : 1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyphs[name]}"/></svg>`;
  }
  function menuAction(action, label, icon, id = "", cls = "") {
    return button(action, glyph(icon) + label, cls, id);
  }
  function iconButton(action, label, icon, id = "", cls = "") {
    return `<button type="button" class="nd-button ${cls}" data-action="${action}" data-id="${esc(id)}" aria-label="${esc(label)}" title="${esc(label)}">${glyph(icon)}</button>`;
  }
  function delayView() {
    const id = state.selected;
    if (!id) return '<span class="badge">\u667A\u80FD\u8DEF\u7531</span>';
    const sample = ZyxNodeTests.latest(id), time = ZyxNodeTests.stamp(sample.at);
    const text = sample.delayPending ? "\u6D4B\u8BD5\u4E2D\u2026" : sample.delayError ? "\u5931\u8D25" : sample.delay ? sample.delay + " ms" : "\u2014";
    return `<button type="button" class="mobile-measure" data-action="ntHomeDelay" data-id="${esc(id)}" aria-label="\u91CD\u65B0\u6D4B\u901F \xB7 ${text}" title="\u91CD\u65B0\u6D4B\u901F" ${busy() || ZyxNodeTests.status().running ? "disabled" : ""}><span>\u8282\u70B9\u5EF6\u8FDF${time ? " \xB7 " + time : ""}</span><span class="badge ${sample.delayError ? "nt-failed" : ""}">${text}</span>${glyph("refresh")}</button>`;
  }
  function pickerDelay(n) {
    const r = ZyxNodeTests.latest(n.id);
    const label = r.delayPending ? "\u6D4B\u8BD5\u4E2D\u2026" : r.delayError ? "\u5EF6\u8FDF\u5931\u8D25" : r.delay ? r.delay + " ms" : "\u672A\u6D4B\u8BD5";
    return `<span class="picker-delay ${r.delayError ? "nt-failed" : r.delay ? "nt-success" : "muted"}" title="${esc(ZyxNodeTests.stamp(r.at))}">${label}</span>`;
  }
  function refreshDelayViews() {
    if (!state || uiSuspended) return;
    refreshNodePicker();
    const { running, progress } = ZyxNodeTests.status();
    const homeButton = $(".mobile-measure");
    if (homeButton) homeButton.outerHTML = delayView();
    const all = $(".nd-test-all");
    if (all) all.outerHTML = ZyxNodeTests.tools();
    const msg = $(".nd-progress");
    if (msg) {
      msg.hidden = !progress || !running;
      msg.textContent = progress;
    }
    const ids = new Map(state.nodes.map((n) => [n.id, n]));
    for (const row of document.querySelectorAll(".node-selectable[data-node-id]")) {
      const n = ids.get(row.dataset.nodeId);
      if (!n) continue;
      row.querySelector(".compact-delay").innerHTML = pickerDelay(n);
      row.querySelector("[data-action=ntDelay]").disabled = running;
    }
    const menu = $(".node-menu-tests");
    if (menu) menu.innerHTML = ZyxNodeTests.result(menu.dataset.id);
  }
  function showTools() {
    const options2 = menuAction("manageGroups", "\u5168\u90E8\u5206\u7EC4", "folder") + menuAction("batchStart", "\u6279\u91CF\u7BA1\u7406", "batch") + menuAction("collapseGroups", "\u5168\u90E8\u6536\u8D77", "fold") + menuAction("expandGroups", "\u5168\u90E8\u5C55\u5F00", "expand");
    modal("\u8282\u70B9\u7BA1\u7406\u5DE5\u5177", '<div class="node-context-options nd-options">' + options2 + "</div>");
  }
  function showGroupTools(id) {
    const g = ZyxGroups.list(state).find((g2) => g2.id === id);
    if (!g) return;
    modal(g.name, '<div class="node-context-options nd-options">' + menuAction("geOpen", "\u7BA1\u7406\u672C\u7EC4", "folder", id) + (g.count ? menuAction("ntGroupDelay", "\u672C\u7EC4\u6D4B\u5EF6\u8FDF", "speed", id) + menuAction("gtShare", "\u590D\u5236 / \u5206\u4EAB", "share", id) : "") + "</div>");
  }
  function showOrder(id) {
    const n = state.nodes.find((x) => x.id === id);
    if (!n) return;
    const peers = state.nodes.filter((x) => ZyxGroups.nodeGroup(x) === ZyxGroups.nodeGroup(n)), i = peers.indexOf(n);
    const options2 = [["top", "\u4E0A\u79FB\u81F3\u9876"], ["up", "\u4E0A\u79FB"], ["down", "\u4E0B\u79FB"], ["bottom", "\u4E0B\u79FB\u81F3\u5E95"]].map(([direction, label], index) => `<button type="button" data-node-order="${direction}" data-node-order-id="${esc(id)}"${(index < 2 ? i === 0 : i === peers.length - 1) ? " disabled" : ""}>${glyph("sort")}${label}</button>`);
    modal("\u8C03\u6574\u8282\u70B9\u987A\u5E8F", '<div class="node-context-options nd-options">' + options2.join("") + "</div>");
  }
  function refreshNodePicker() {
    const list = document.querySelector(".node-picker-list");
    if (!list) return;
    const status = ZyxNodeTests.status();
    list.querySelectorAll(".node-picker-item").forEach((row) => {
      const n = state.nodes.find((n2) => n2.id === row.dataset.pickerId);
      if (!n) return;
      row.querySelector(".picker-delay").outerHTML = pickerDelay(n);
      row.querySelector('[data-action="ntPickerDelay"]').disabled = status.running;
    });
    const all = document.querySelector('.picker-toolbar [data-action="ntAllDelay"]'), stop = document.querySelector('.picker-toolbar [data-action="ntCancel"]');
    if (all) all.disabled = status.running;
    if (stop) stop.hidden = !status.running;
    const progress = document.querySelector(".picker-progress");
    if (progress) progress.textContent = status.running ? status.progress : "";
  }
  let pickerExpanded = /* @__PURE__ */ new Set();
  function filterNodePicker(motion = false) {
    const search = document.querySelector("#node-picker-search"), query = (search ? search.value : "").trim().toLowerCase();
    document.querySelectorAll(".picker-group").forEach((g) => {
      let matches = 0;
      g.querySelectorAll(".node-picker-item").forEach((n) => {
        n.hidden = !!query && !n.dataset.nodeName.includes(query);
        if (!n.hidden) matches++;
      });
      g.hidden = !matches;
      const open = !!query || pickerExpanded.has(g.dataset.pickerGroup);
      const body = g.querySelector(".picker-group-body");
      const changed = g.querySelector(".picker-group-toggle").getAttribute("aria-expanded") !== String(open);
      if (changed) ZyxDialogMotion.fold(body, !open, void 0, !motion);
      else if (!motion) body.hidden = !open;
      g.querySelector(".picker-group-toggle").setAttribute("aria-expanded", String(open));
      g.querySelector(".picker-chevron").textContent = open ? "\u25BE" : "\u25B8";
    });
  }
  function nodePicker() {
    const n = state.nodes.find((n2) => n2.id === state.selected);
    pickerExpanded = new Set(n ? [ZyxGroups.nodeGroup(n)] : []);
    modal("\u5207\u6362\u8282\u70B9", state.nodes.length ? `<div class="picker-toolbar"><button type="button" data-action="ntAllDelay">\u5168\u90E8\u6D4B\u5EF6\u8FDF</button><button type="button" data-action="ntCancel" hidden>\u505C\u6B62\u540E\u7EED\u6D4B\u8BD5</button></div><input class="search" id="node-picker-search" placeholder="\u641C\u7D22\u8282\u70B9\u540D\u79F0" aria-label="\u641C\u7D22\u8282\u70B9\u540D\u79F0"><div class="picker-progress muted tiny" aria-live="polite"></div><div class="node-picker-list">${ZyxGroups.list(state).filter((g) => state.nodes.some((n2) => ZyxGroups.nodeGroup(n2) === g.id)).map((g) => `<section class="picker-group" data-picker-group="${esc(g.id)}"><button type="button" class="picker-group-toggle" data-action="togglePickerGroup" data-id="${esc(g.id)}" aria-expanded="${pickerExpanded.has(g.id)}"><span class="picker-chevron">${pickerExpanded.has(g.id) ? "\u25BE" : "\u25B8"}</span><svg class="picker-folder" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 7V5a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></svg><span class="group-title">${esc(g.kind === "default" ? ZyxI18n.translate(g.name) : g.name)}</span><span class="group-count">${state.nodes.filter((n2) => ZyxGroups.nodeGroup(n2) === g.id).length}</span></button><div class="picker-group-body"${pickerExpanded.has(g.id) ? "" : " hidden"}>${state.nodes.filter((n2) => ZyxGroups.nodeGroup(n2) === g.id).map((n2) => `<div class="node-picker-item ${n2.id === state.selected ? "selected" : ""}" data-picker-id="${esc(n2.id)}" data-node-name="${esc(n2.name.toLowerCase())}"><button type="button" class="node-picker-select" data-action="pickHomeNode" data-id="${esc(n2.id)}" aria-pressed="${n2.id === state.selected}"${busy() ? " disabled" : ""}><span class="picker-name">${esc(n2.name)}</span>${pickerDelay(n2)}${n2.id === state.selected ? '<span class="picker-check" aria-label="\u5F53\u524D\u8282\u70B9">\u2713</span>' : ""}</button><button type="button" class="picker-test" data-action="ntPickerDelay" data-id="${esc(n2.id)}" aria-label="\u6D4B\u5EF6\u8FDF ${esc(n2.name)}">\u6D4B\u5EF6\u8FDF</button></div>`).join("")}</div></section>`).join("")}</div><p class="note">\u771F\u8FDE\u63A5\u5EF6\u8FDF\uFF1A\u4E24\u6B21\u6D4B\u91CF\u53D6\u8F83\u5C0F\u6709\u6548\u503C\u3002\u6D4B\u8BD5\u4E0D\u5207\u6362\u8282\u70B9\u3002</p>` : '<p class="muted">\u8FD8\u6CA1\u6709\u8282\u70B9\uFF0C\u8BF7\u5148\u5BFC\u5165\u3002</p><div class="modal-actions">' + button("import", "\u5BFC\u5165\u8282\u70B9", "primary") + "</div>");
    refreshNodePicker();
  }
  function switchMainPage(next) {
    if (!Object.prototype.hasOwnProperty.call(labels, next) || next === page) return false;
    const order = Object.keys(labels), previous = order.indexOf(page);
    page = next;
    render(true);
    $("#page-viewport").scrollTop = 0;
    animatePage(previous, order.indexOf(next));
    return true;
  }
  function animatePage(previous, next) {
    const view = $("#content");
    if (!view.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (view.getAnimations) view.getAnimations().forEach((animation) => animation.cancel());
    view.animate([{ transform: "translateX(" + (next > previous ? "22px" : "-22px") + ")", opacity: 0.3 }, { transform: "translateX(0)", opacity: 1 }], { duration: 285, easing: "cubic-bezier(.2,.8,.25,1)" });
  }
  function nodeCards(list) {
    return list.map((n) => {
      const selected = n.id === state.selected;
      const pref = selected && connected() ? state.runtime.engine : { mihomo: "Mihomo", xray: "Xray", singbox: "sing-box" }[n.preference] || "\u81EA\u52A8\u5185\u6838";
      return `<div class="node-swipe-row" data-search="${esc((n.name + n.type + n.source).toLowerCase())}">
   <button type="button" class="node-share" data-action="shareNode" data-id="${esc(n.id)}" hidden aria-label="\u5206\u4EAB\u8282\u70B9 ${esc(n.name)}">\u5206\u4EAB</button>
   <div class="card node node-selectable compact-node ${selected ? "selected" : ""}" data-node-id="${esc(n.id)}" role="button" tabindex="0" aria-pressed="${selected}" aria-label="\u9009\u62E9\u8282\u70B9 ${esc(n.name)}">
   <div class="node-content"><div class="node-bottom"><div class="node-heading"><div class="name" title="${esc(n.name)}">${esc(n.name)}</div></div>
   ${selected ? '<span class="compact-selected">\u2713</span>' : ""}
   ${iconButton("ntDelay", "\u6D4B\u5EF6\u8FDF " + n.name, "speed", n.id, "node-speed")}
   ${iconButton("nodeMenu", "\u8282\u70B9\u64CD\u4F5C " + n.name, "more", n.id, "node-more")}</div>
   <div class="node-meta"><span class="node-protocol">${esc(n.type.toUpperCase())}${n.bridgeNodeId ? " \xB7 \u6865\u63A5" : ""} \xB7 ${esc(pref)}</span><span class="compact-delay">${pickerDelay(n)}</span></div></div></div>
   <button type="button" class="node-delete danger" data-action="deleteNode" data-id="${esc(n.id)}" hidden aria-label="\u5220\u9664\u8282\u70B9 ${esc(n.name)}">\u5220\u9664</button></div>`;
    }).join("");
  }
  function nodes() {
    if (!state.nodes.length) {
      const groups = ZyxGroups.list(state);
      const controls = '<div class="empty-groups">' + menuAction("manageGroups", "\u5168\u90E8\u5206\u7EC4", "folder") + "</div>";
      return controls + empty("", "\u8FD8\u6CA1\u6709\u8282\u70B9", "\u70B9\u53F3\u4E0A\u89D2\u300C\uFF0B\u300D\u5BFC\u5165\u8282\u70B9\uFF0C\u4E5F\u53EF\u626B\u7801\u6216\u9009\u62E9\u6587\u4EF6\u3002") + (groups.length > 1 ? ZyxGroups.render(state, nodeCards) : "");
    }
    return '<div class="node-toolbar"><input class="search" placeholder="\u641C\u7D22\u8282\u70B9" aria-label="\u641C\u7D22\u6240\u6709\u5206\u7EC4\u4E2D\u7684\u8282\u70B9" id="search">' + ZyxNodeTests.tools() + iconButton("nodeTools", "\u8282\u70B9\u7BA1\u7406\u5DE5\u5177", "tools") + '</div><div class="nd-progress muted tiny" hidden></div>' + ZyxGroups.render(state, nodeCards);
  }
  function appRouteRow(a) {
    const viaNode = a.mode === "smart" || a.mode === "proxy";
    const target = viaNode && a.nodeId ? nodeName(a.nodeId) : a.mode === "direct" ? "\u2014" : "\u9ED8\u8BA4\u8282\u70B9";
    return `<div class="app-route-row">
   <button type="button" class="app-route-edit" data-action="editApp" data-id="${esc(a.id)}">
     <strong data-user-text>${esc(a.name)}</strong><span class="badge">${esc(appModes[a.mode])}</span>
     <span class="app-route-target">${esc(target)}</span><span class="app-route-settings">\u8BBE\u7F6E</span>
   </button>
   ${button("deleteApp", "\u79FB\u9664", "link danger", a.id)}
 </div>`;
  }
  function apps() {
    return state.apps.length ? `<div class="card app-routes">${state.apps.map(appRouteRow).join("")}</div>` : empty("\u229E", "\u6309\u5E94\u7528\u9009\u62E9\u8FDE\u63A5\u65B9\u5F0F", "\u70B9\u53F3\u4E0A\u89D2\u300C\uFF0B\u300D\u9009\u62E9\u5E94\u7528\u3002");
  }
  function subscriptions() {
    if (!state.subscriptions.length) return empty("\u21BB", "\u8FD8\u6CA1\u6709\u8BA2\u9605", "\u70B9\u53F3\u4E0A\u89D2\u300C\uFF0B\u300D\u6DFB\u52A0\u8BA2\u9605\u5730\u5740\u3002");
    return state.subscriptions.map((s) => `<div class="card"><div class="row"><h2 data-user-text>${esc(s.name)}</h2><span class="badge">${s.count} \u8282\u70B9</span></div>
   <p class="note">\u66F4\u65B0\u4E8E ${new Date(s.updatedAt).toLocaleString(state.settings.language || "zh-CN")}</p>
   <div class="node-bottom">${button("updateSubscription", "\u66F4\u65B0\u8BA2\u9605", "", s.id)}${button("deleteSubscription", "\u5220\u9664", "link danger", s.id)}</div>
 </div>`).join("");
  }
  function settings() {
    return `<h2 class="settings-label">\u7F51\u7EDC</h2>
 <div class="card"><form id="local-port-form" class="local-port-form"><div><h3>\u672C\u5730\u4EE3\u7406\u7AEF\u53E3</h3></div>
  <div class="local-port-controls"><input type="number" name="port" min="1024" max="65535" step="1" value="${state.settings.localPort || 20808}" required aria-label="\u672C\u5730\u4EE3\u7406\u7AEF\u53E3"><button type="submit">\u4FDD\u5B58</button></div>
 </form></div>
 <h2 class="settings-label">\u754C\u9762</h2>
 <div class="card compact-preferences">
  <div class="setting-row"><strong>\u754C\u9762\u8BED\u8A00</strong><select data-change="language" aria-label="\u754C\u9762\u8BED\u8A00">${options({ "zh-CN": "\u7B80\u4F53\u4E2D\u6587", "zh-TW": "\u7E41\u9AD4\u4E2D\u6587", en: "English" }, state.settings.language || "zh-CN")}</select></div>
  <div class="setting-row"><strong>\u5916\u89C2\u4E3B\u9898</strong><select data-change="theme" aria-label="\u5916\u89C2\u4E3B\u9898">${options(themeLabels, state.settings.theme || "light")}</select></div>
 </div>
 <h2 class="settings-label">\u8BCA\u65AD</h2>
 <div class="card"><button type="button" class="setting-row settings-log" data-action="goLogs">
   <span><strong>\u8FD0\u884C\u8BB0\u5F55</strong><small>\u67E5\u770B\u672C\u6B21\u8FDE\u63A5\u4E8B\u4EF6</small></span><span class="chevron">\u203A</span>
 </button></div>
 <h2 class="settings-label">\u5173\u4E8E</h2>
 <div class="card settings-about"><img src="logo.svg" alt=""><div><h2>\u81EA\u7531\u884C <span class="badge">\u84DD\u5149\u7248 ${esc(state.version)}</span></h2><small>Mihomo \xB7 Xray \xB7 sing-box</small></div><button type="button" data-update-open class="small">\u68C0\u67E5\u66F4\u65B0</button></div>`;
  }
  function websiteHost(raw) {
    const invalid = () => {
      throw Error("\u8BF7\u8F93\u5165\u6709\u6548\u57DF\u540D\u6216 HTTP(S) \u7F51\u5740\uFF0C\u4F8B\u5982 example.com");
    };
    const rest = raw.trim().replace(/^https?:\/\//i, "");
    if (/[\s\\]/.test(rest) || !rest.split(/[/?#]/)[0] || rest.split(/[/?#]/)[0].includes("@")) invalid();
    let url;
    try {
      url = new URL("https://" + rest);
    } catch {
      invalid();
    }
    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    if (host.length > 253 || !host.includes(".") || /\.\d+$/.test(host) || !host.split(".").every((x) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(x))) invalid();
    return host;
  }
  const siteModes = { reject: "\u5C4F\u853D", direct: "\u76F4\u8FDE", proxy: "\u8D70\u4EE3\u7406" };
  function siteDialog(rule) {
    if (!rule) return addSites();
    modal(rule ? "\u7F16\u8F91\u7F51\u7AD9" : "\u6DFB\u52A0\u7F51\u7AD9", `<form id="rule-form">
 <input type="hidden" name="id" value="${esc(rule ? rule.id : "")}">
 <div class="field"><label for="site-url">\u7F51\u5740\u6216\u57DF\u540D</label><input id="site-url" name="domain" inputmode="url" autocapitalize="none" spellcheck="false" autocomplete="off" value="${esc(rule ? rule.domain : "")}" placeholder="https://example.com/page" required>
 <small id="site-preview" aria-live="polite"></small></div>
 <div class="field"><label for="site-mode">\u5904\u7406\u65B9\u5F0F</label><select id="site-mode" name="mode">${options(siteModes, rule ? rule.mode : "reject")}</select></div>
 ${actions()}</form>`);
    const input = $("#site-url"), preview = $("#site-preview");
    function update() {
      if (!input.value.trim()) {
        preview.textContent = "\u5339\u914D\u8BE5\u57DF\u540D\u53CA\u5176\u5B50\u57DF\u540D\uFF0C\u5FFD\u7565\u7AEF\u53E3\u3001\u8DEF\u5F84\u548C\u53C2\u6570\u3002";
        return;
      }
      try {
        preview.textContent = "\u751F\u6548\u8303\u56F4\uFF1A" + websiteHost(input.value) + " \u53CA\u5176\u5B50\u57DF\u540D";
      } catch (e) {
        preview.textContent = e.message;
      }
    }
    input.addEventListener("input", update);
    update();
  }
  function rules() {
    const list = state.rules.length ? `<div class="card app-routes">${state.rules.map((r) => `<div class="route-site">
   <strong class="site-host" data-user-text>${esc(r.domain)}</strong><span class="badge ${r.mode === "reject" ? "blocked" : ""}">${siteModes[r.mode]}</span>
   ${button("editRule", "\u7F16\u8F91", "link", r.id)}${button("deleteRule", "\u5220\u9664", "link danger", r.id)}
 </div>`).join("")}</div>` : empty("", "\u8FD8\u6CA1\u6709\u7F51\u7AD9\u89C4\u5219", "\u70B9\u53F3\u4E0A\u89D2\u300C\uFF0B\u300D\u6DFB\u52A0\u7F51\u5740\uFF0C\u652F\u6301\u6279\u91CF\u6DFB\u52A0\u3002");
    return list + `<div class="route-note"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v2"/></svg><span>\u4F18\u5148\u5339\u914D\u66F4\u5177\u4F53\u7684\u5B50\u57DF\u540D\uFF0C\u518D\u6309\u5E94\u7528\u89C4\u5219\u5206\u6D41\u3002\u5DF2\u7ED5\u8FC7 VPN \u7684\u5E94\u7528\u4E0D\u53D7\u5F71\u54CD\u3002</span></div>`;
  }
  function logs() {
    return `<div class="card logs">${state.runtime.logs.length ? state.runtime.logs.slice().reverse().map((l) => `<div class="log">${esc(l)}</div>`).join("") : "\u6682\u65E0\u8FD0\u884C\u8BB0\u5F55\u3002"}</div>`;
  }
  function modal(title, html) {
    const d = $("#modal");
    $("#modal-title").textContent = title;
    $("#modal-body").innerHTML = html;
    d.classList.toggle("import-dialog", !!$("#import-form"));
    ZyxDialogMotion.show(d);
  }
  function close() {
    ZyxDialogMotion.close($("#modal"));
    modalData = null;
  }
  $("#modal").addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });
  const actions = (label = "\u4FDD\u5B58") => `<div class="modal-actions">${button("cancel", "\u53D6\u6D88")}<button type="submit" class="primary">${label}</button></div>`;
  function importModal(text = "") {
    modal("\u5BFC\u5165\u8282\u70B9", `<form id="import-form"><div class="import-meta"><div class="field"><label>\u6765\u6E90\u540D\u79F0</label><input name="name" placeholder="\u4F8B\u5982\uFF1A\u6211\u7684\u81EA\u5EFA\u8282\u70B9"></div><div class="field"><label>\u5206\u7EC4</label><select name="groupId">${ZyxGroups.options(state, "")}</select></div></div><div class="field import-text"><label>\u8282\u70B9\u94FE\u63A5\u6216\u914D\u7F6E</label><textarea name="text" rows="1" wrap="off" placeholder="\u7C98\u8D34\u8282\u70B9\u94FE\u63A5\u6216\u914D\u7F6E" required spellcheck="false">${esc(text)}</textarea></div><div class="row">${button("scanQr", "\u626B\u7801\u5BFC\u5165", "link")}${button("file", "\u9009\u62E9\u672C\u5730\u6587\u4EF6", "link")}${ZyxBridge.addButton()}${button("addSubscription", "\u8BA2\u9605\u5730\u5740", "link")}</div>${actions("\u5BFC\u5165")}</form>`);
    if (text) ZyxGroupWorkflows.preview(document.querySelector("#import-form"));
  }
  function subscriptionModal(url = "", name = "") {
    modal("\u6DFB\u52A0\u8BA2\u9605", `<form id="subscription-form"><div class="field"><label>\u673A\u573A / \u8BA2\u9605\u540D\u79F0\uFF08\u53EF\u7559\u7A7A\uFF09</label><input name="name" value="${esc(name)}" placeholder="\u7559\u7A7A\u81EA\u52A8\u8BC6\u522B\u673A\u573A\u540D\u79F0"></div><div class="field"><label>\u8BA2\u9605\u5730\u5740</label><input name="url" value="${esc(url)}" type="url" required placeholder="https://\u2026"><small>\u8BA2\u9605\u81EA\u52A8\u6210\u4E3A\u4E00\u7EC4\uFF0C\u4F18\u5148\u663E\u793A\u8BC6\u522B\u5230\u7684\u673A\u573A\u540D\u79F0\uFF0C\u65E0\u6CD5\u8BC6\u522B\u65F6\u4F7F\u7528\u57DF\u540D\u3002</small></div>${actions("\u4E0B\u8F7D\u5E76\u5BFC\u5165")}</form>`);
  }
  async function appPicker() {
    modal("\u9009\u62E9\u5E94\u7528", '<p class="muted">\u6B63\u5728\u8BFB\u53D6\u5E94\u7528\u2026</p>');
    const byKey = /* @__PURE__ */ new Map(), chosen = /* @__PURE__ */ new Set(), existing = /* @__PURE__ */ new Set();
    const key = (app) => app.package;
    function merge(items, select) {
      for (const app of items) {
        const id = key(app);
        if (!byKey.has(id)) byKey.set(id, app);
        if (select) chosen.add(id);
      }
    }
    merge(state.apps, false);
    for (const id of byKey.keys()) existing.add(id);
    try {
      merge(await call("apps"), false);
    } catch (e) {
      notice(e.message);
    }
    if (!$("#modal").open || $("#modal").dataset.closing || !$("#modal-body .muted")) return;
    modal("\u9009\u62E9\u5E94\u7528 \xB7 \u53EF\u591A\u9009", `<form id="batch-apps">
   <input type="search" id="batch-search" placeholder="\u641C\u7D22\u5E94\u7528" autocomplete="off">
   <div class="batch-tools"><label><input type="checkbox" id="batch-all">\u5168\u9009\u5F53\u524D\u7ED3\u679C</label><span id="batch-count" aria-live="polite"></span></div>
   <div class="batch-list"></div>

   <div class="field"><label>\u7EDF\u4E00\u8FDE\u63A5\u65B9\u5F0F</label><select name="mode">${options(appModes, "proxy")}</select></div>
   <div class="field"><label>\u4EE3\u7406\u8282\u70B9</label><select name="nodeId">${nodeOptions(null)}</select></div>
   ${actions("\u5E94\u7528\u8BBE\u7F6E")}</form>`);
    const form = $("#batch-apps"), search = $("#batch-search"), all = $("#batch-all"), box = form.querySelector(".batch-list");
    let visible = [];
    function count() {
      const n = visible.filter((id) => chosen.has(id)).length;
      all.checked = !!n && n === visible.length;
      all.indeterminate = n > 0 && n < visible.length;
      all.disabled = !visible.length;
      $("#batch-count").textContent = "\u5DF2\u9009 " + chosen.size + " \u4E2A";
      form.querySelector("[type=submit]").disabled = !chosen.size;
    }
    function renderList() {
      const q = search.value.trim().toLowerCase();
      visible = [...byKey.keys()].filter((id) => (byKey.get(id).name + " " + id).toLowerCase().includes(q));
      box.innerHTML = visible.map((id) => {
        const app = byKey.get(id);
        return `<label class="batch-item"><input type="checkbox" ${chosen.has(id) ? "checked" : ""}><span>${esc(app.name)}<small>${esc(app.package || app.path)}</small></span>${existing.has(id) ? "<small>\u5DF2\u8BBE\u7F6E</small>" : ""}</label>`;
      }).join("") || '<p class="muted">\u6CA1\u6709\u5339\u914D\u7684\u5E94\u7528</p>';
      box.scrollTop = 0;
      count();
    }
    form.selectedApps = () => [...chosen].map((id) => byKey.get(id));
    form.elements.mode.onchange = () => {
      form.elements.nodeId.disabled = ["direct", "default"].includes(form.elements.mode.value);
    };
    search.oninput = renderList;
    search.onkeydown = (e) => {
      if (e.key === "Enter") e.preventDefault();
    };
    all.onchange = () => {
      for (const id of visible) all.checked ? chosen.add(id) : chosen.delete(id);
      renderList();
    };
    box.onchange = (e) => {
      const id = visible[Array.from(box.querySelectorAll("input")).indexOf(e.target)];
      if (id) {
        e.target.checked ? chosen.add(id) : chosen.delete(id);
        count();
      }
    };
    renderList();
  }
  function batchSites(raw, overwrite) {
    const existing = new Set(state.rules.map((r) => r.domain.toLowerCase()));
    const domains = /* @__PURE__ */ new Set(), invalid = [];
    let duplicates = 0, known = 0;
    for (const value of raw.split(/[\s,，;；、]+/).filter(Boolean)) {
      let host;
      try {
        host = websiteHost(value);
      } catch {
        invalid.push(value);
        continue;
      }
      if (domains.has(host)) {
        duplicates++;
        continue;
      }
      domains.add(host);
      if (existing.has(host)) known++;
    }
    if (invalid.length) throw Error("\u6709 " + invalid.length + " \u9879\u65E0\u6548\uFF0C\u8BF7\u68C0\u67E5 " + invalid[0].slice(0, 48));
    const list = [...domains].filter((d) => overwrite || !existing.has(d));
    const summary = "\u65B0\u589E " + (domains.size - known) + " \u4E2A \xB7 " + (overwrite ? "\u66F4\u65B0 " : "\u8DF3\u8FC7\u5DF2\u6709 ") + known + " \u4E2A \xB7 \u53BB\u91CD " + duplicates + " \u4E2A";
    return { list, summary };
  }
  function addSites() {
    modal("\u6279\u91CF\u6DFB\u52A0\u7F51\u7AD9", `<form id="batch-sites">
 <div class="field"><label for="batch-urls">\u7F51\u5740\u6216\u57DF\u540D</label>
 <textarea id="batch-urls" name="urls" rows="5" spellcheck="false" autocapitalize="none" placeholder="example.com&#10;https://www.example.org/path" required></textarea>
 <small>\u6BCF\u884C\u4E00\u4E2A\uFF0C\u4E5F\u53EF\u7528\u7A7A\u683C\u6216\u9017\u53F7\u5206\u9694\u3002\u5339\u914D\u57DF\u540D\u53CA\u5B50\u57DF\u540D\uFF0C\u5FFD\u7565\u8DEF\u5F84\u548C\u53C2\u6570\u3002</small></div>
 <div class="field"><label>\u7EDF\u4E00\u5904\u7406\u65B9\u5F0F</label><select name="mode">${options(siteModes, "reject")}</select></div>
 <label class="batch-overwrite"><input type="checkbox" name="overwrite">\u540C\u65F6\u4FEE\u6539\u5DF2\u6709\u7F51\u7AD9\u7684\u89C4\u5219</label>
 <p id="batch-preview" aria-live="polite"></p>
 ${actions("\u5E94\u7528\u8BBE\u7F6E")}</form>`);
    const form = $("#batch-sites"), preview = $("#batch-preview"), save = form.querySelector("[type=submit]");
    function update() {
      save.disabled = true;
      try {
        const result = batchSites(form.elements.urls.value, form.elements.overwrite.checked);
        preview.textContent = result.summary;
        save.disabled = !result.list.length;
      } catch (e) {
        preview.textContent = e.message;
      }
    }
    form.oninput = update;
    form.onchange = update;
    update();
  }
  function appModal(a) {
    modalData = a;
    modal("\u5E94\u7528\u8FDE\u63A5\u65B9\u5F0F", `<form id="app-form"><div class="field"><label>\u5E94\u7528</label><input value="${esc(a.name)}" readonly><small>${esc(a.package)}</small></div><div class="field"><label>\u8FDE\u63A5\u65B9\u5F0F</label><select name="mode">${options(appModes, a.mode || "proxy")}</select></div><div class="field"><label>\u4EE3\u7406\u8282\u70B9</label><select name="nodeId">${nodeOptions(a.nodeId)}</select><small>\u667A\u80FD\u5206\u6D41\u53EA\u8BA9\u8BE5\u5E94\u7528\u7684\u56FD\u5916\u8BF7\u6C42\u4F7F\u7528\u6240\u9009\u8282\u70B9\u3002</small></div>${actions()}</form>`);
  }
  function imported(r) {
    var _a2;
    close();
    notice(`\u5DF2\u5BFC\u5165 ${r.count} \u4E2A\u8282\u70B9` + (((_a2 = r.warnings) == null ? void 0 : _a2.length) ? "\n" + r.warnings.join("\n") : ""));
  }
  document.addEventListener("click", async (e) => {
    const card = e.target.closest(".node-selectable");
    if (card && !e.target.closest("button,select,option,input")) {
      if (suppressedNode === card.dataset.nodeId && Date.now() < suppressUntil) {
        e.preventDefault();
        return;
      }
      if (card.classList.contains("delete-open") || card.classList.contains("share-open")) {
        hideNodeDelete();
        return;
      }
      hideNodeDelete();
      await selectCard(card);
      return;
    }
    if (!card) hideNodeDelete();
    const nav = e.target.closest("[data-page]");
    if (nav) {
      switchMainPage(nav.dataset.page);
      return;
    }
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const { action: a, id } = el.dataset;
    try {
      if (a === "cancel") {
        close();
        return;
      }
      if (a === "scanQr") {
        if ($("#modal").open) close();
        ZyxQr.open({ onResult: (r) => ZyxShare.route(r, { node: importModal, subscription: subscriptionModal, modal }), onError: notice });
        return;
      }
      if (a === "nodeTools") {
        showTools();
        return;
      }
      if (a === "groupTools") {
        showGroupTools(id);
        return;
      }
      if (a === "nodeOrder") {
        showOrder(id);
        return;
      }
      if (a === "batchStart") {
        close();
        ZyxGroupWorkflows.start();
        return;
      }
      if (a === "manageGroups") {
        modal("\u5168\u90E8\u5206\u7EC4", ZyxGroups.manage(state));
        return;
      }
      if (a === "newGroup" || a === "editGroup") {
        modal(a === "newGroup" ? "\u65B0\u5EFA\u5206\u7EC4" : "\u91CD\u547D\u540D\u5206\u7EC4", ZyxGroups.form(state, a === "editGroup" ? id : null));
        return;
      }
      if (a === "toggleGroup" || a === "collapseGroups" || a === "expandGroups") {
        if (a !== "toggleGroup") close();
        let ids = ZyxGroups.expanded(state);
        if (a === "collapseGroups") ids = [];
        else if (a === "expandGroups") ids = ZyxGroups.list(state).map((g) => g.id);
        else ids = ids.includes(id) ? ids.filter((x) => x !== id) : ids.concat(id);
        await call("groupExpansion", { ids });
        state = await call("state");
        render();
        return;
      }
      if (a === "deleteGroup") {
        modalData = { action: a, id };
        modal("\u5220\u9664\u5206\u7EC4", `<p class="muted">\u53EA\u79FB\u9664\u5206\u7EC4\uFF0C\u4FDD\u7559\u8282\u70B9\u3002\u8282\u70B9\u5C06\u56DE\u5230\u539F\u8BA2\u9605\u5206\u7EC4\u6216\u672A\u5206\u7EC4\u3002</p><div class="modal-actions">${button("cancel", "\u53D6\u6D88")}${button("confirmDelete", "\u5220\u9664\u5206\u7EC4", "danger")}</div>`);
        return;
      }
      if (a === "togglePickerGroup") {
        if (pickerExpanded.has(id)) pickerExpanded.delete(id);
        else pickerExpanded.add(id);
        filterNodePicker(true);
        return;
      }
      if (a === "nodeMenu") {
        showNodeMenu(document.querySelector('.node-selectable[data-node-id="' + id + '"]'));
        return;
      }
      if (a === "openNodePicker") {
        nodePicker();
        return;
      }
      if (a === "pickHomeNode") {
        if (id === state.selected) {
          close();
          return;
        }
        if (busy()) {
          notice("\u8FDE\u63A5\u6B63\u5728\u5207\u6362\uFF0C\u8BF7\u7A0D\u5019", 3e3);
          return;
        }
        el.disabled = true;
        await call("select", { id });
        state = await call("state");
        close();
        render(true);
        return;
      }
      if (a === "import") {
        importModal();
        return;
      }
      if (a === "addSubscription") {
        subscriptionModal();
        return;
      }
      if (a === "editApp") {
        appModal(state.apps.find((a2) => a2.id === id));
        return;
      }
      if (a === "goRules" || a === "goLogs") {
        page = a === "goRules" ? "rules" : "logs";
        render(true);
        $("#page-viewport").scrollTop = 0;
        animatePage(0, 1);
        return;
      }
      if (a === "editRule") {
        siteDialog(state.rules.find((r) => r.id === id));
        return;
      }
      if (a === "shareNode") {
        shareOptions(id);
        return;
      }
      if (a === "nodeQr") {
        await showNodeQr(id);
        return;
      }
      if (a === "nodeCopy") {
        await call("copyNode", { id });
        notice("\u8282\u70B9\u5DF2\u590D\u5236\u5230\u526A\u8D34\u677F");
        return;
      }
      if (a.startsWith("delete")) {
        modalData = { action: a, id };
        modal("\u786E\u8BA4\u5220\u9664", `<p class="muted">\u5220\u9664\u540E\u4E0D\u80FD\u76F4\u63A5\u64A4\u9500\u3002\u8FD0\u884C\u4E2D\u7684\u8FDE\u63A5\u53EF\u80FD\u4F1A\u91CD\u8FDE\u3002</p><div class="modal-actions">${button("cancel", "\u53D6\u6D88")}${button("confirmDelete", "\u5220\u9664", "danger")}</div>`);
        return;
      }
      el.disabled = true;
      if (a === "confirmDelete") {
        await call(modalData.action, { id: modalData.id });
        close();
      } else if (a === "theme") await call("settings", { theme: id });
      else if (a === "mode") await call("settings", { mode: id });
      else if (a === "updateSubscription") imported(await call(a, { id }));
      else if (a === "connect") {
        if (!state.nodes.length) {
          importModal();
          return;
        }
        await call(a);
      } else if (["disconnect", "select", "file"].includes(a)) await call(a, { id });
    } catch (error) {
      notice(error.message);
    } finally {
      el.disabled = false;
    }
  });
  let gesture = null;
  let suppressedNode = "";
  let suppressUntil = 0;
  function hideNodeDelete() {
    document.querySelectorAll(".node-selectable.delete-open,.node-selectable.share-open").forEach((card) => {
      card.classList.remove("delete-open", "share-open");
      const row = card.closest(".node-swipe-row");
      row.classList.remove("dragging");
      row.style.removeProperty("--action-progress");
      row.style.removeProperty("--swipe-offset");
      row.querySelector(".node-delete").hidden = true;
      row.querySelector(".node-share").hidden = true;
    });
  }
  function revealNodeAction(card, kind) {
    hideNodeDelete();
    card.classList.add(kind === "share" ? "share-open" : "delete-open");
    const row = card.closest(".node-swipe-row");
    row.querySelector(kind === "share" ? ".node-share" : ".node-delete").hidden = false;
    row.style.setProperty("--swipe-offset", (kind === "share" ? 76 : -76) + "px");
    suppressedNode = card.dataset.nodeId;
    suppressUntil = Date.now() + 700;
  }
  function revealNodeDelete(card) {
    revealNodeAction(card, "delete");
  }
  function showNodeMenu(card) {
    hideNodeDelete();
    suppressedNode = card.dataset.nodeId;
    suppressUntil = Date.now() + 1e3;
    const id = card.dataset.nodeId, n = state.nodes.find((n2) => n2.id === id);
    modal("\u8282\u70B9\u64CD\u4F5C", `<p class="muted" data-user-text>${esc(nodeName(id))}</p><div class="node-options-summary"><span class="badge">${esc(n.type.toUpperCase())}</span><span class="muted" data-user-text>${esc(n.source)}</span></div><div class="field"><label>\u5185\u6838\u504F\u597D</label>${n.bridgeNodeId ? '<span class="badge">\u6865\u63A5\u51FA\u53E3</span>' : `<select aria-label="\u8282\u70B9\u5185\u6838" data-change="preference" data-id="${id}">${options({ auto: "\u81EA\u52A8\u5185\u6838", ...n.mihomo ? { mihomo: "Mihomo" } : {}, ...n.xray ? { xray: "Xray" } : {}, ...n.singbox ? { singbox: "sing-box" } : {} }, n.preference)}</select>`}</div><div class="node-menu-tests" data-id="${esc(id)}">${ZyxNodeTests.result(id)}</div>
  <div class="node-context-options nd-options">
    ${menuAction("geRename", "\u91CD\u547D\u540D", "name", id)}${menuAction("geEdit", "\u7F16\u8F91\u8282\u70B9", "edit", id)}
    ${ZyxBridge.button(n).replace(">", ">" + glyph("bridge"))}
    ${menuAction("geMove", "\u79FB\u52A8\u5206\u7EC4", "folder", id)}${menuAction("nodeOrder", "\u8C03\u6574\u8282\u70B9\u987A\u5E8F", "sort", id)}
    ${menuAction("shareNode", "\u5206\u4EAB\u8282\u70B9", "share", id)}${menuAction("deleteNode", "\u5220\u9664\u8282\u70B9", "trash", id, "danger")}
  </div>`);
  }
  function shareOptions(id) {
    hideNodeDelete();
    modal("\u5206\u4EAB\u8282\u70B9", `<p class="muted">${esc(nodeName(id))}</p><div class="node-context-options">${button("nodeQr", "\u4E8C\u7EF4\u7801", "primary", id)}${button("nodeCopy", "\u590D\u5236\u5230\u526A\u8D34\u677F", "", id)}</div>`);
  }
  async function showNodeQr(id) {
    const data = await call("nodeShareData", { id });
    const image = ZyxShareQr.image(data.text);
    modal("\u8282\u70B9\u4E8C\u7EF4\u7801", `<p class="share-node-name">${esc(data.name)}</p><div class="node-qr-image"><img src="${image}" alt="\u8282\u70B9\u4E8C\u7EF4\u7801"></div><p class="note">\u4F7F\u7528\u5BA2\u6237\u7AEF\u626B\u7801\u5BFC\u5165\u6B64\u8282\u70B9\u3002</p><div class="modal-actions">${button("nodeCopy", "\u590D\u5236\u5230\u526A\u8D34\u677F", "", id)}${button("shareNode", "\u8FD4\u56DE\u5206\u4EAB", "", id)}</div>`);
  }
  async function selectCard(card) {
    if (card.dataset.nodeId === state.selected) return;
    if (busy()) {
      notice("\u8FDE\u63A5\u6B63\u5728\u5207\u6362\uFF0C\u8BF7\u7A0D\u5019");
      return;
    }
    if (card.dataset.selecting) return;
    card.dataset.selecting = "true";
    try {
      await call("select", { id: card.dataset.nodeId });
    } catch (error) {
      notice(error.message);
    } finally {
      delete card.dataset.selecting;
    }
  }
  document.addEventListener("pointerdown", (e) => {
    const card = e.target.closest(".node-selectable");
    if (!card || e.target.closest("button,select,option,input") || e.isPrimary === false || e.button > 0) return;
    if (gesture) clearTimeout(gesture.timer);
    gesture = { card, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, long: false };
    const current = gesture;
    current.timer = setTimeout(() => {
      if (gesture === current && !current.moved && card.isConnected) {
        current.long = true;
        showNodeMenu(card);
      }
    }, 500);
  });
  document.addEventListener("pointermove", (e) => {
    if (!gesture || e.pointerId !== gesture.id) return;
    if (!gesture.card.isConnected) {
      clearTimeout(gesture.timer);
      gesture = null;
      return;
    }
    const dx = e.clientX - gesture.x, dy = e.clientY - gesture.y;
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
      gesture.moved = true;
      clearTimeout(gesture.timer);
    }
    if (Math.abs(dx) > 18 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      suppressedNode = gesture.card.dataset.nodeId;
      suppressUntil = Date.now() + 700;
      const kind = dx < 0 ? "delete" : "share";
      if (gesture.action !== kind) {
        gesture.action = kind;
        revealNodeAction(gesture.card, kind);
      }
      const row = gesture.card.closest(".node-swipe-row");
      row.classList.add("dragging");
      const progress = Math.min(1, Math.max(0, (Math.abs(dx) - 18) / 54));
      row.style.setProperty("--action-progress", String(progress));
      row.style.setProperty("--swipe-offset", (dx < 0 ? -76 : 76) * progress + "px");
      gesture.revealed = true;
    }
  });
  document.addEventListener("pointerup", (e) => {
    if (!gesture || e.pointerId !== gesture.id) return;
    const g = gesture;
    gesture = null;
    clearTimeout(g.timer);
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    const row = g.card.closest(".node-swipe-row");
    if (!g.card.isConnected || !row) return;
    row.classList.remove("dragging");
    if (!g.long && Math.abs(dx) >= 36 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      revealNodeAction(g.card, dx < 0 ? "delete" : "share");
      row.style.setProperty("--action-progress", "1");
    } else if (g.revealed) hideNodeDelete();
  });
  document.addEventListener("pointercancel", () => {
    if (gesture) {
      clearTimeout(gesture.timer);
      if (gesture.revealed) hideNodeDelete();
    }
    gesture = null;
  });
  document.addEventListener("contextmenu", (e) => {
    const card = e.target.closest(".node-selectable");
    if (card && !e.target.closest("select,option")) {
      e.preventDefault();
      if (gesture) clearTimeout(gesture.timer);
      showNodeMenu(card);
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.target.matches(".node-current") && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      nodePicker();
      return;
    }
    const card = e.target.closest(".node-selectable");
    if (e.key === "Escape") hideNodeDelete();
    if (!card || e.target !== card) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      void selectCard(card);
    }
    if (e.key === "Delete") {
      e.preventDefault();
      revealNodeDelete(card);
    }
  });
  document.addEventListener("change", async (e) => {
    const el = e.target;
    if (["language", "theme"].includes(el.dataset.change)) {
      try {
        await call("settings", { [el.dataset.change]: el.value });
        state = await call("state");
        render(true);
      } catch (error) {
        notice(error.message);
      }
      return;
    }
    if (["preference", "node-group"].includes(el.dataset.change)) {
      try {
        el.disabled = true;
        await call(el.dataset.change === "preference" ? "preference" : "moveNodeGroup", { id: el.dataset.id, preference: el.value, groupId: el.value });
      } catch (error) {
        notice(error.message);
        render(true);
      } finally {
        el.disabled = false;
      }
    }
  });
  document.addEventListener("input", (e) => {
    if (e.target.id === "search") {
      const value = e.target.value.toLowerCase();
      ZyxGroups.filter(document, value);
    }
  });
  document.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target, data = Object.fromEntries(new FormData(f));
    const btn = f.querySelector("[type=submit]");
    btn.disabled = true;
    try {
      if (f.getAttribute("id") === "group-form") {
        await call("saveGroup", data);
        close();
      } else if (f.getAttribute("id") === "import-form") imported(await call("import", data));
      else if (f.getAttribute("id") === "subscription-form") imported(await call("subscription", data));
      else if (f.id === "batch-apps") {
        const items = f.selectedApps();
        if (!items.length) throw Error("\u8BF7\u9009\u62E9\u5E94\u7528");
        await call("saveApp", { items, mode: data.mode, nodeId: data.nodeId || "" });
        close();
      } else if (f.id === "batch-sites") {
        const overwrite = !!data.overwrite;
        const { list } = batchSites(data.urls, overwrite);
        if (!list.length) throw Error("\u6CA1\u6709\u53EF\u4FDD\u5B58\u7684\u57DF\u540D");
        await call("saveRule", { domains: list, mode: data.mode, overwrite });
        close();
      } else if (f.getAttribute("id") === "app-form") {
        await call("saveApp", { ...modalData, ...data });
        close();
      } else if (f.getAttribute("id") === "rule-form") {
        data.domain = websiteHost(data.domain);
        await call("saveRule", data);
        close();
      }
    } catch (error) {
      notice(error.message);
    } finally {
      btn.disabled = false;
    }
  });
  $("#close").addEventListener("click", close);
  $("#header-add").addEventListener("click", () => {
    if (page === "apps") appPicker().catch((e) => notice(e.message));
    else if (page === "subscriptions") subscriptionModal();
    else if (page === "rules") addSites();
    else if (page === "nodes") importModal();
  });
  call("state").then(receiveState).catch((e) => notice(e.message));
  ZyxGroupTransfer.init({ state: () => state, call, modal, notice, refresh: async () => {
    state = await call("state");
    render();
  } });
  ZyxGroupEditor.init({ close, state: () => state, call, modal, notice, refresh: async () => {
    state = await call("state");
    render();
  } });
  let backdropDialog = null;
  document.addEventListener("pointerdown", (e) => {
    const d = e.target.closest("dialog");
    if (!d) return;
    const r = d.getBoundingClientRect();
    backdropDialog = e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) ? d : null;
  }, true);
  document.addEventListener("click", (e) => {
    const d = e.target.closest("dialog");
    if (!d || d !== backdropDialog) return;
    const r = d.getBoundingClientRect();
    backdropDialog = null;
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (d.classList.contains("qr-dialog")) ZyxQr.stop();
    else close();
  }, true);
  ZyxNodeTests.init({ state: () => state, call, notice, modal, close, render: refreshDelayViews });
  document.addEventListener("input", (e) => {
    if (e.target.id === "node-picker-search") {
      filterNodePicker();
    }
  });
  document.addEventListener("submit", async (e) => {
    const f = e.target;
    if (f.getAttribute("id") !== "local-port-form") return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const b = f.querySelector("button");
    b.disabled = true;
    try {
      await call("settings", { localPort: Number(f.elements.port.value) });
      notice("\u672C\u5730\u4EE3\u7406\u7AEF\u53E3\u5DF2\u4FDD\u5B58");
      state = await call("state");
      render(true);
    } catch (error) {
      notice(error.message);
    } finally {
      b.disabled = false;
    }
  }, true);
  let uiSuspended = false;
  function settlePage() {
    pageSwipe = null;
    suppressPageClickUntil = 0;
    if (gesture) {
      clearTimeout(gesture.timer);
      gesture = null;
    }
    suppressedNode = "";
    suppressUntil = 0;
    hideNodeDelete();
    backdropDialog = null;
    ZyxDialogMotion.recover();
    const content = $("#content");
    if (content.getAnimations) content.getAnimations().forEach((a) => a.cancel());
    content.style.removeProperty("transform");
    content.style.removeProperty("opacity");
  }
  window.zyxSuspend = () => {
    uiSuspended = true;
    settlePage();
    if (window.ZyxQr) ZyxQr.pause();
  };
  window.zyxResume = () => {
    settlePage();
    uiSuspended = false;
    const viewport = $("#page-viewport"), scroll = viewport.scrollTop;
    renderKey = "";
    render(true);
    viewport.scrollTop = scroll;
    refreshNodePicker();
    ZyxI18n.apply();
    if (window.ZyxQr) ZyxQr.resume();
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) window.zyxSuspend();
    else window.zyxResume();
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted || uiSuspended) window.zyxResume();
  });
  ZyxBridge.init({ state: () => state, call, modal, close, notice, refresh: async () => {
    state = await call("state");
    render(true);
  } });
  ZyxGroupWorkflows.init({ state: () => state, call, refresh: async () => {
    state = await call("state");
    render(true);
  }, modal, close, notice });
  let pageSwipe = null;
  let suppressPageClickUntil = 0;
  const pageViewport = document.querySelector("#page-viewport");
  function pageSwipeBlocked(target) {
    return !!document.querySelector("dialog[open]") || !!target.closest(".node-selectable,.node-swipe-row,input,textarea,select,[contenteditable=true],.pick-list,.node-picker-list,.scroll-table,#toast,.batch-node-summary");
  }
  pageViewport.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0 || pageSwipeBlocked(e.target) || !Object.prototype.hasOwnProperty.call(labels, page)) {
      pageSwipe = null;
      return;
    }
    pageSwipe = { id: e.pointerId, x: e.clientX, y: e.clientY, started: performance.now(), horizontal: false };
  }, { capture: true, passive: true });
  pageViewport.addEventListener("pointermove", (e) => {
    const g = pageSwipe;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.horizontal && Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
      pageSwipe = null;
      return;
    }
    if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      g.horizontal = true;
      if (e.cancelable) e.preventDefault();
      try {
        pageViewport.setPointerCapture(e.pointerId);
      } catch (ignore) {
      }
    }
  }, { capture: true, passive: false });
  pageViewport.addEventListener("pointerup", (e) => {
    const g = pageSwipe;
    pageSwipe = null;
    if (!g || g.id !== e.pointerId || !g.horizontal) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (Math.abs(dx) < Math.max(50, pageViewport.clientWidth * 0.12) || Math.abs(dy) > Math.abs(dx) * 0.65 || performance.now() - g.started > 2e3) return;
    suppressPageClickUntil = performance.now() + 400;
    if (e.cancelable) e.preventDefault();
    const order = Object.keys(labels), index = order.indexOf(page), next = index + (dx < 0 ? 1 : -1);
    if (next >= 0 && next < order.length) switchMainPage(order[next]);
  }, { capture: true, passive: false });
  pageViewport.addEventListener("pointercancel", () => {
    pageSwipe = null;
  }, true);
  pageViewport.addEventListener("click", (e) => {
    if (performance.now() < suppressPageClickUntil) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);
  window.addEventListener("resize", () => requestAnimationFrame(syncNavIndicator));
  var _a;
  (_a = window.ZyxUpdates) == null ? void 0 : _a.init({ call, modal, close, current: () => state == null ? void 0 : state.version, mobile: true });
})();
