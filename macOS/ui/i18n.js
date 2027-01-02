(function(root){
 'use strict';
 const en={'分流':'Routing','展开':'Expand','收起':'Collapse','按应用或网站选择连接方式。':'Route traffic by app or website.','← 返回应用分流':'← Back to app routing','网站分流':'Website routing','网址或域名':'URL or domain','添加网站':'Add website','＋ 添加网站':'+ Add website','管理网站':'Manage websites','编辑网站':'Edit website','处理方式':'Action','网站规则':'Website rules','屏蔽':'Block','按网址屏蔽、直连或走代理':'Block, connect directly or use a proxy','匹配该域名及其子域名，忽略端口、路径和参数。':'Matches this domain and its subdomains. Ports, paths and queries are ignored.',
"桥接":"Bridge","已桥接":"Bridged","桥接设置":"Bridge settings","桥接出口":"Bridged exit","中转：":"Upstream:","节点已失效":"Node unavailable","代理 IP":"Proxy IP","添加代理 IP":"Add proxy IP","节点名称（可选）":"Node name (optional)","不使用桥接（直接连接）":"No bridge (connect directly)","手动选择中转节点":"Choose upstream node","测试中转延迟":"Test upstream latency","本机 → 所选中转节点 → 当前代理 IP → 网站":"This device → Chosen upstream → This proxy IP → Website","选择一个可用节点作为前置中转，保存后选择当前代理 IP 连接。直连规则保持不变，连接中修改会重新连接。":"Choose an upstream, save, then connect using this proxy IP node. Direct rules stay unchanged. Editing restarts an active connection.","添加后可在节点的“桥接”中手动选择中转节点。HTTP 仅支持 TCP。":"After adding, use Bridge on the node to select its upstream. HTTP supports TCP only.","请先选择中转节点":"Choose an upstream node first","保存桥接":"Save bridge","桥接已保存":"Bridge saved","代理 IP 已添加":"Proxy IP added",
"落地代理":"Exit proxy","本机 → 当前节点 → 代理 IP → 网站":"This device → Selected node → Exit proxy → Website","配置":"Configure","已启用":"Enabled","未启用":"Disabled","未配置落地出口":"No exit proxy configured","启用落地代理":"Enable exit proxy","代理类型":"Proxy type","端口":"Port","代理 IP 或域名":"Proxy IP or hostname","例如：203.0.113.10":"e.g. 203.0.113.10","用户名（可选）":"Username (optional)","密码（可选）":"Password (optional)","留空保留已保存密码":"Leave blank to keep saved password","无需认证可留空":"Leave blank without authentication","清除已保存密码":"Clear saved password","落地代理已保存":"Exit proxy saved","只影响走代理的流量，直连规则保持不变。启用后测试完整链路，连接中修改会重新连接。":"Applies to proxied traffic. Direct rules stay unchanged. Tests include the exit proxy. Editing restarts an active connection.","HTTP 仅支持 TCP；SOCKS5 的 UDP 取决于代理服务及前置节点是否支持。落地不可用时不会自动绕过。":"HTTP supports TCP only. SOCKS5 UDP requires support from both hops. An unavailable exit proxy is never bypassed.",
 '第一版':'First release',
 '自由行':'Ziyouxing','概览':'Overview','首页':'Home','节点管理':'Nodes','节点分组':'Node groups','应用分流':'App routing','规则管理':'Rules','订阅管理':'Subscriptions','设置':'Settings',
 '连接， 自由一点。':'Connect freely.','连接，自由一点。':'Connect freely.','你的网络，由你决定。':'Your network, your way.','订阅、自建和本地节点，统一管理。':'Manage subscriptions, custom nodes and local profiles.','为每个应用选择连接方式。':'Choose how each app connects.','国内直连，国外代理；也可以自己定义。':'Domestic direct, overseas proxied. Customize your rules.','集中管理节点来源，按需更新。':'Manage and update subscriptions.','让自由行更适合你的使用习惯。':'Customize Ziyouxing.',
 '未连接':'Disconnected','已连接':'Connected','连接处理中':'Connecting','处理中…':'Working…','正在连接…':'Connecting…','正在连接':'Connecting','连接网络':'Connect','断开连接':'Disconnect','点击连接':'Tap to connect','点击断开':'Tap to disconnect','从这里，自由出发':'Your freedom starts here','自由连接，已就绪':'Connected and ready','导入订阅或自建节点，开启第一次连接':'Import a subscription or node to get started','Android VPN 正在运行':'Android VPN is running','双内核 · 自动选择':'Dual core · Auto','当前节点':'Current node','点击切换':'Tap to switch','自动选择':'Auto','自动内核':'Auto core','内核偏好':'Core preference','节点内核':'Node core','内核':'Core','延迟':'Latency','节点出口':'Node exit','查询中…':'Looking up…','暂未获取':'Unavailable',
 '智能分流':'Smart routing','全局代理':'Global proxy','全部直连':'Direct only','默认模式':'Default mode','连接模式':'Connection mode','内置规则':'Built-in rules','国内网站直连，国外网站代理。应用和自定义域名规则优先。':'Domestic traffic goes direct; overseas traffic uses the proxy. App and custom domain rules take priority.',
 '全部节点':'All nodes','节点':'Nodes','协议 / 来源':'Protocol / Source','分组':'Group','操作':'Actions','测试结果':'Test results','搜索所有分组中的节点':'Search nodes in all groups','搜索节点名称':'Search node names','搜索节点':'Search nodes','扫码导入':'Scan QR','管理分组':'Manage groups','全部收起':'Collapse all','全部展开':'Expand all','新建分组':'New group','重命名分组':'Rename group','分组名称':'Group name','重命名':'Rename','自建节点':'Custom nodes','未分组':'Ungrouped','管理':'Manage','测试':'Test','选择':'Select','已选择':'Selected','已选中':'Selected','当前所选节点':'Current node','编辑分组':'Edit group','编辑节点':'Edit node','删除节点':'Delete node','节点操作':'Node actions','移动':'Move','目标分组':'Target group','返回分组':'Back to group','返回所有分组':'All groups','编辑节点分组':'Move node to group','节点名称':'Node name','节点链接或配置':'Node URL or configuration','来源名称':'Source name','导入节点':'Import nodes','导入':'Import','粘贴节点链接或配置':'Paste node URLs or configuration','例如：我的自建节点':'e.g. My nodes','例如：自建节点':'e.g. Custom nodes','选择本地文件':'Local file','订阅地址':'Subscription URL',
 '测延迟':'Test latency','测速':'Speed test','全部测延迟':'Test all latencies','全部测速':'Test all speeds','本组测延迟':'Test group latency','本组测速':'Test group speed','停止后续测试':'Stop remaining tests','未测试':'Not tested','测试中…':'Testing…','延迟失败':'Latency failed','测速失败':'Speed test failed','测试完成':'Tests completed','测试已停止':'Tests stopped','成功':'Succeeded','失败':'Failed','超时':'Timed out','取消':'Cancel','关闭':'Close','保存':'Save','返回':'Back','删除分组及节点':'Delete group and nodes','仅删除分组，保留节点':'Delete group, keep nodes','删除分组':'Delete group','确认删除':'Confirm deletion','删除':'Delete','移除':'Remove',
 '复制 / 分享分组':'Copy / share group','复制 / 分享':'Copy / Share','分享订阅链接':'Share subscription URL','选择节点分享':'Select nodes to share','选择要分享的节点':'Select nodes to share','分享所选节点':'Share selected nodes','分享节点':'Share node','分享':'Share','显示二维码':'Show QR code','分享二维码':'Share QR code','节点二维码':'Node QR code','二维码':'QR code','复制到剪贴板':'Copy to clipboard','已复制到剪贴板':'Copied to clipboard','节点已复制到剪贴板':'Node copied to clipboard','返回分享':'Back to sharing','返回分组管理':'Back to group','全选 / 全不选':'Select / clear all','已选':'Selected','个节点':'nodes','个订阅':'subscriptions','条应用规则':'app rules','订阅自动分组':'Subscription group','使用客户端扫码导入此节点。':'Scan with a client to import this node.','另一台手机使用扫码导入。':'Scan this code on the other phone.','另一台手机可扫码导入，或粘贴复制的链接 / 节点内容导入。':'On the other phone, scan this code or paste the copied URL / nodes.','节点较多时请复制到剪贴板；二维码容量有限。':'For many nodes, use the clipboard; QR capacity is limited.',
 '添加订阅':'Add subscription','下载并导入':'Download & import','机场 / 订阅名称（可留空）':'Provider / subscription name (optional)','订阅名称':'Subscription name','机场 / 订阅名称':'Provider / subscription name','我的订阅':'My subscriptions','更新订阅':'Update subscription','更新':'Update','更新于':'Updated','地址加密保存在此电脑':'URLs are encrypted on this PC','添加你的第一个订阅':'Add your first subscription','添加第一个订阅':'Add your first subscription','支持常见 Clash YAML、节点 URI 列表和 Base64 内容。':'Supports Clash YAML, node URL lists and Base64.','支持常见 Clash YAML、URI 列表和 Base64。':'Supports Clash YAML, URL lists and Base64.','订阅自动成为一组，优先显示识别到的机场名称，无法识别时使用域名。':'Each subscription becomes a group. The provider name is detected, falling back to its domain.',
 '应用规则':'App rules','应用':'Apps','添加应用':'Add app','选择应用':'Select app','搜索应用':'Search apps','正在读取已安装的应用…':'Loading installed apps…','按应用选择连接方式':'Choose how each app connects','选择手机里已安装的应用。':'Choose an installed app.','按应用，选择自己的路线':'Choose a route for each app','可以选择正在运行的应用，或手动选择 macOS 应用。':'Choose a running app or select a macOS app.','应用连接方式':'App connection','连接方式':'Connection','指定节点':'Assigned node','代理节点':'Proxy node','默认节点':'Default node','跟随默认':'Use default','直连':'Direct','走代理':'Proxy','阻止连接':'Block','阻止':'Block','状态 / 操作':'Status / Actions','已加载':'Loaded','待连接':'Waiting for connection','建议开启 TUN':'Enable TUN','运行中的应用':'Running apps','选择 macOS 应用':'Choose a macOS app',
 '域名规则':'Domain rules','自定义域名规则':'Custom domain rules','始终直连、代理或阻止指定网站':'Always connect directly, proxy or block a site','添加域名规则':'Add domain rule','添加规则':'Add rule','自定义域名':'Custom domains','域名及其子域名':'Domain and subdomains','域名':'Domain','请不要填写协议和路径。':'Do not include a scheme or path.','内置智能规则':'Built-in smart rules','随安装包提供':'Bundled with the app','局域网':'Local network','中国站点和 IP':'Chinese sites and IPs','其余地址':'Other destinations','内网地址、路由器与本地服务 → 直连':'Local addresses, routers and services → Direct','中国域名与 IP 规则集 → 直连':'Chinese domain and IP rules → Direct','智能模式下 → 默认代理节点':'Smart mode → Default proxy node','让特殊网站走指定路线':'Set routes for specific sites','例如将某个域名设为始终直连。':'For example, always connect directly to a domain.','添加自己的规则':'Add your own rules','对域名及其子域名生效。':'Applies to a domain and its subdomains.',
 '外观主题':'Appearance','外观':'Appearance','主题':'Theme','浅色':'Light','深色':'Dark','跟随系统':'System','选择你喜欢的外观，或随 macOS 自动切换。':'Choose a theme or follow macOS.','跟随系统会自动响应 Android 的深浅色变化。':'System mode follows Android theme changes.','连接与启动':'Connection & startup','系统代理':'System proxy','连接成功后设置 macOS 代理，断开和退出时恢复原设置。':'Set the macOS proxy when connected; restore it on disconnect and exit.','TUN 模式':'TUN mode','接管更多应用的流量，并支持按应用分流。需要管理员权限。':'Route more apps and support per-app rules. Requires administrator access.','关闭窗口后在菜单栏保留图标':'Keep the menu bar icon when closing the window','可以从菜单栏打开窗口或完全退出。':'Open the window or quit from the menu bar.','登录时启动':'Launch at login','登录 macOS 后启动，并恢复退出前的连接开关状态。':'Launch after macOS login and restore the previous connection state.','静默启动':'Silent startup','启动后只显示菜单栏图标，不弹出主窗口。':'Start in the menu bar without opening the main window.','管理员权限':'Administrator access','系统授权':'System authorization','设置或恢复系统代理时，macOS 会请求管理员授权。':'macOS asks for administrator permission to set or restore the system proxy.','退出自由行':'Quit Ziyouxing','显示主窗口':'Show window','连接开关':'Connection toggle','退出':'Quit','语言':'Language','界面语言':'Interface language','立即生效，下次启动保持此选择。':'Applied immediately and remembered for next launch.',
 '运行记录':'Activity log','查看本次连接事件':'View connection events','仅显示本次会话的连接事件。':'Shows connection events for this session.','本次会话':'This session','暂无运行记录。连接后会显示实际事件。':'No events yet. Connect to see activity.','暂无运行记录。':'No events yet.','当前下载':'Download','当前上传':'Upload','累计':'Total','本次上传':'Uploaded','已导入节点':'Imported nodes','连接路径':'Connection path','你的应用':'Your apps','已验证连接':'Connection verified','按规则选择':'Selected by rules','本地代理':'Local proxy','内核未启动':'Core stopped','内核处理中':'Core busy','内核运行中':'Core running','还没有节点，请先导入。':'No nodes yet. Import some first.','还没有节点':'No nodes yet','导入订阅、粘贴链接、扫码或选择本地文件。':'Import a subscription, paste a URL, scan a QR code or open a file.','真连接延迟：两次测量取较小有效值。测试不切换节点。':'Real connection latency: the lower valid value of two probes. Testing does not switch nodes.',
 '开启相机扫描':'Open camera','从图片识别':'Read image','将节点或订阅二维码放入画面':'Place a node or subscription QR code in the frame','可开启相机扫描，也可选择二维码图片。':'Use the camera or choose a QR image.','在本机识别二维码，识别后确认导入。':'QR codes are decoded locally. Confirm before importing.','相机已暂停，可重新开启或从图片识别。':'Camera paused. Reopen it or choose an image.',
 '节点已不存在':'Node no longer exists','节点不存在':'Node not found','请选择要分享的节点':'Select nodes to share','分组不存在':'Group not found','分组已删除':'Group deleted','此分组暂无节点。':'No nodes in this group.','暂无节点':'No nodes','仅接受一个节点。修改连接参数后，正在运行的连接会重新连接。订阅刷新可能覆盖节点修改。':'One node only. Editing connection parameters restarts an active connection. Subscription refresh may overwrite edits.','移动分组不会中断连接。':'Moving groups does not interrupt the connection.','删除后无法撤销，当前连接可能中断。':'Deletion cannot be undone and may interrupt the connection.','删除后不能直接撤销。运行中的连接可能会重连。':'Deletion cannot be undone. An active connection may restart.','只移除分组，保留节点。节点将回到原订阅分组或未分组。':'Remove the group and keep its nodes in their original subscription or Ungrouped.',
 '仅删除分组：保留节点并恢复到原订阅分组或未分组。':'Delete group only: keep nodes in their original subscription or Ungrouped.','此订阅链接也会移除，不再刷新。':'The subscription URL is also removed and will no longer refresh.','同时删除节点：删除此分组当前包含的所有节点，无法撤销。':'Delete nodes too: permanently remove all nodes currently in this group.','未分组不能删除':'Ungrouped cannot be deleted','此分组没有订阅链接':'This group has no subscription URL','请选择 1～300 个节点分批分享':'Select 1–300 nodes per batch','部分节点已移动或删除，请重新选择':'Some nodes moved or were deleted. Select again.',
 '连接正在切换，请稍候':'Connection is switching. Please wait.','连接正在运行或切换':'Connection is active or switching','操作等待超时，请稍后查看状态':'Request timed out. Check the status shortly.','测试版':'Preview','及以上':'or later','原订阅':'Original subscription','自建':'Custom','测试完成：':'Tests completed:','测试完成 ·':'Tests completed ·','已停止':'Stopped','已导入':'Imported','连接失败':'Connection failed','订阅下载失败':'Subscription download failed','请先导入节点':'Import nodes first','节点配置过长，无法生成单张二维码，请复制到剪贴板。':'Configuration is too large for one QR code. Use the clipboard.',
 '自动内核先尝试兼容的 Mihomo，连接失败时可尝试 Xray。改动节点或规则时，运行中的 VPN 会重新连接。':'Auto tries a compatible Mihomo core, then Xray on failure. Editing nodes or rules restarts an active VPN.','安卓通过系统 VPN 接管流量，首次连接需要授权。不需要 Root。':'Android uses the system VPN. Permission is required on first connection. Root is not required.',
 '首版通过按钮手动更新订阅。导入时仅提取节点，不执行远程脚本或外部控制设置。':'Use the update button to refresh subscriptions. Imports extract nodes without executing remote scripts or external control settings.',
 '节点资料使用 Android Keystore 加密。安卓 VPN 接管始终开启，无需单独启用桌面版 TUN 开关。':'Node data is encrypted with Android Keystore. Android always uses VPN routing; no separate TUN switch is needed.',
 '此版本需要真机验收 VPN、DNS、UDP、应用 UID 匹配与后台稳定性。切换内核或规则会中断已有连接。':'VPN, DNS, UDP, app UID routing and background stability require device testing. Switching cores or rules interrupts active connections.'
 };
 Object.assign(en,{"本地代理端口": "Local proxy port", "仅监听 127.0.0.1；连接中修改会重新连接。": "Listen on 127.0.0.1 only. Changing the port restarts an active connection.", "本地代理端口已保存": "Local proxy port saved", "端口须为 1024～65535 的整数": "Port must be an integer from 1024 to 65535", "切换节点": "Switch node", "打开自由行": "Open Ziyouxing", "规则模式（智能分流）": "Rules (smart routing)", "正在切换连接…": "Switching connection…", "双内核": "Dual core", "Android 库": "Android library", "自动选择根据配置兼容性和实际探测结果决定。连续两次探测失败时，兼容节点可尝试另一内核；切换会中断已有连接。": "Auto selects a core based on compatibility and connection tests. After two consecutive failures, compatible nodes may try another core, interrupting active connections.", "此版本尚需真实网络和多台电脑验收。节点资料使用 macOS 登录钥匙串加密保存；运行时内核配置短暂写入本地，断开后清理。内核许可和对应源码随安装包提供。": "This version still needs testing on real networks and multiple Macs. Node data is encrypted using the macOS login keychain. Temporary core configurations are removed after disconnecting. Core licenses and corresponding source are bundled.", "ⓘ 每个订阅自动分组，点击标题展开或收起；自建分组可以重命名、移入节点。分组调整不影响当前连接。": "ⓘ Subscriptions are grouped automatically. Click a header to expand or collapse. Custom groups support renaming and moving nodes without interrupting the connection.", "ⓘ 自动模式优先使用可兼容的 Mihomo，必要时尝试 Xray。更改节点或内核会断开当前连接，请重新连接。": "ⓘ Auto prefers a compatible Mihomo core and tries Xray when needed. Changing nodes or cores disconnects the current session; reconnect afterward.", "ⓘ 国内站点和局域网默认直连；国外站点使用所选节点。": "ⓘ Domestic and local traffic goes direct; overseas traffic uses the selected node.", "ⓘ 应用规则优先于网站规则。应用智能分流仍会让国内直连、国外走指定节点。修改规则后需重新连接。": "ⓘ App rules override website rules. Smart app routing keeps domestic traffic direct and uses the assigned node for overseas traffic. Reconnect after editing rules.", "此版暂不接管未使用代理的应用。部分软件通过后台进程联网，需要单独添加该进程。": "Apps that ignore the proxy are not covered. Add background processes separately if needed.", "ⓘ 优先顺序：局域网与内核防回环 → 应用规则 → 自定义域名 → 默认模式。首版内置规则随软件版本更新。": "ⓘ Priority: local traffic and core loop prevention → app rules → custom domains → default mode. Built-in rules are updated with the app.", "ⓘ 更新前会下载并检查内容；不会执行订阅内的脚本、远程规则或控制端口设置。首版采用手动更新。": "ⓘ Downloads are validated before updating. Subscription scripts, remote rules and control settings are not executed. Updates are manual.", "智能分流只让该应用的国外请求使用所选节点。": "Smart routing uses the selected node only for overseas requests from this app.", "优先于默认的国内外分流。": "Takes priority over default domestic / overseas routing.", "默认内置：局域网直连、中国域名与 IP 直连、其他地址代理。规则随软件版本更新。": "Defaults: local and Chinese domains / IPs go direct; other destinations use the proxy. Rules are updated with the app.", "建议使用 HTTPS。HTTP 订阅内容和凭据可能被网络中间方读取。": "Use HTTPS. HTTP subscription contents and credentials may be readable by network intermediaries.", "请先解除应用对这些节点的指定": "Remove app assignments to these nodes first", "本地代理端口 ": "Local proxy port ", " 已被占用或无法使用": " is occupied or unavailable", "未选择节点": "No node selected", "延迟 / 速度": "Latency / Speed", "测试范围": "Test scope", "对所有节点测试，不会改变当前连接。": "Tests all nodes without changing the current connection.", "复制": "Copy", "已选 0 个": "Selected 0", "此节点不兼容所选内核": "This node is incompatible with the selected core", "暂无应用": "No apps", "全部": "All"});
 Object.assign(en,{
  "更多操作": "More actions",
  "分组操作": "Group actions",
  "代理内核": "Proxy core",
  "切换": "Switch",
  "当前": "Current",
  "选择内核": "Choose core",
  "调整顺序": "Reorder",
  "本组管理": "Manage group",
  "停止测试": "Stop testing",
  "未找到匹配的节点": "No matching nodes",
  "批量管理": "Manage in bulk",
  "拖动排序": "Drag to reorder",
  "拖动分组": "Drag group",
  "移动分组": "Move to group",
  "选中节点": "Select node",
  "节点延迟": "Node latency",
  "上次测速": "Last test",
  "重新测延迟": "Retest latency",
  "测速中…": "Testing…",
  "测试失败": "Test failed",
  "暂无测速结果": "Not tested yet",
  "测速已过期": "Test expired",
  "本地管理": "Local management",
  "当前节点 · 切换节点": "Current node · Switch node",
  "三内核协同 · 智能分流 · 你的网络，由你决定。": "Three cores · Smart routing · Your network, your way.",
  "重新测速": "Retest",
  "停止测速": "Stop testing",
  "三内核": "Three cores",
  "节点管理工具": "Node tools",
  "移动到分组": "Move to group",
  "快捷导入": "Quick import",
  "粘贴导入": "Paste link",
  "选择节点": "Select node",
  "排序": "Order",
  "调整节点顺序": "Reorder node",
  "上移至顶": "Move to top",
  "上移": "Move up",
  "下移": "Move down",
  "下移至底": "Move to bottom",
  "创建并选择": "Create and select",
  "批量移动节点": "Move nodes",
  "分组已创建": "Group created",
  "清空": "Clear",
  "完成": "Done",
  "已移动": "Moved",
  "分组已创建，请刷新后选择": "Group created. Refresh to select it.",
  "已就绪。": "ready to go.",
  "路由规则": "Routing rules",
  "分享订阅": "Share subscription",
  "链接": "Link",
  "分享链接": "Share link",
  "完整配置链接": "Full configuration link",
  "复制链接": "Copy link",
  "链接已复制": "Link copied",
  "仅分享当前节点，桥接设置保留在本机。": "Only this node is shared. Bridge settings stay on this device.",
  "内容过长，无法生成单张二维码，请复制链接。": "Too long for one QR code. Copy the link instead."
});
 Object.assign(en,{'管理节点':'Manage nodes','暂未开放':'Unavailable','切换节点':'Switch node'});
 Object.assign(en,{
  '连接':'Connection','说明':'Help','已导入 1 个节点':'Imported 1 node',
  '选择应用 · 可多选':'Select one or more apps','全选当前结果':'Select all results','已设置':'Configured',
  '选择 EXE 文件（可多选）':'Choose EXE files','选择应用文件（可多选）':'Choose apps',
  '统一连接方式':'Connection for selected apps','批量添加网站':'Add websites',
  '每行一个，也可用空格或逗号分隔。匹配域名及子域名，忽略路径和参数。':'Separate entries with spaces, commas or new lines. Rules include subdomains and ignore paths and parameters.',
  '统一处理方式':'Action for these domains','同时修改已有网站的规则':'Also update existing rules',
  '新增 ':'New ',' 个节点':' nodes',' 个订阅':' subscriptions',' 个':'','已选 ':'Selected ','跳过已有 ':'Skipped ','去重 ':'Duplicates ','编辑':'Edit',
  '仅代理流量':'Proxy only','节点链接或配置内容':'Node link or configuration','改用订阅地址':'Use subscription URL',
  '将自动创建同名分组。优先识别订阅提供的机场名称，无法识别时使用域名。':'A matching group is created using the provider name or, if unavailable, the domain.',
  '运行中':'Running','直连 / 代理':'Direct / Proxy','暂无运行记录。连接后会显示实际事件。':'No events yet. Connect to see activity.',
  '自动选择根据配置兼容性和实际探测结果决定。探测超时会保留连接，内核意外退出时会尝试恢复。':'Automatic selection uses compatibility and probe results. Timeouts keep the connection open. If the core exits unexpectedly, the app tries to reconnect.',
  '自动选择根据配置兼容性和实际探测结果决定。连接检测使用多个测试地址；测试失败时保留当前连接并继续复查。':'Automatic selection uses compatibility and probe results. Connection checks use several endpoints. After a failed check, the app stays connected and checks again.',
  '导入首个节点':'Import first node','当前节点 · 点击切换 ▾':'Current node · Switch ▾',
  '导入节点后即可连接':'Import a node to connect','选择节点后连接':'Select a node to connect',
  '流量接管':'Traffic capture','仅代理受支持的应用':'Proxy-aware apps only','接管系统流量':'System traffic',
  '需手动设置应用代理':'Set the proxy in your apps','系统代理已开启':'System proxy on',
  'TUN 已开启':'TUN on','仅本地代理':'Local proxy only','本地代理':'Local proxy',
  '连接模式':'Connection mode','管理本组':'Manage this group','全部分组':'All groups',
  '从右上角“导入节点”开始添加。':'Use Import nodes at the top right to get started.',
  '还没有订阅':'No subscriptions yet','点击右上角的“添加订阅”开始。':'Use Add subscription at the top right to get started.',
  '订阅地址加密保存在此电脑，点击“更新”可刷新节点。':'Addresses are encrypted on this device. Click Update to refresh nodes.',
  '添加网站':'Add website','添加应用':'Add app','规则包含子域名，优先匹配更具体的域名。':'Rules include subdomains. The most specific domain takes priority.',
  '启动与后台':'Startup and background','关闭窗口后保留菜单栏图标':'Keep menu bar icon when closing the window',
  '修改系统代理时由 macOS 请求授权':'macOS requests access when changing the system proxy',
  '仅监听 127.0.0.1，连接中修改会重新连接。':'Listens only on 127.0.0.1. Changing this while connected will reconnect.',
  '使用 TUN 时可以重启为管理员，Windows 将显示授权窗口。':'Restart as administrator to use TUN. Windows will ask for permission.',
  '关于自由行':'About Ziyouxing',' · 说明':' · Help'
 });
 Object.assign(en,{'检查更新':'Check for updates','应用更新':'App updates'});
 const twWords={'节点':'節點','连接':'連線','订阅':'訂閱','内核':'核心','默认':'預設','信息':'資訊','剪贴板':'剪貼簿','文件':'檔案','二维码':'QR 碼','软件':'軟體','网络':'網路','设置':'設定','应用':'應用程式','加载':'載入','缓存':'快取','运行':'執行','日志':'記錄','权限':'權限','导入':'匯入','导出':'匯出','启动':'啟動','关闭':'關閉','窗口':'視窗','菜单栏':'選單列','管理员':'系統管理員','用户':'使用者','支持':'支援','服务器':'伺服器','响应':'回應','配置':'組態','删除':'刪除','选项':'選項','分组':'群組','管理':'管理','开机':'開機','简体中文':'简体中文','繁體中文':'繁體中文'};
 const pairs='万萬与與专專业業东東丝絲两兩个個临臨为為丽麗举舉义義乌烏乐樂书書买買云雲亚亞产產仅僅从從仓倉们們会會传傳优優众眾体體余餘侧側储儲儿兒入入关關兴興册冊写寫军軍农農冲衝决決况況冻凍净淨准準几幾凤鳳凭憑凯凱击擊划劃刘劉则則刚剛创創删刪别別制製剂劑剑劍动動务務劝勸办辦势勢区區医醫华華协協单單卖賣占佔卡卡厂廠厅廳历歷压壓厌厭县縣参參双雙发發变變叠疊叶葉号號叹嘆听聽启啟员員呗唄响響团團园園围圍国國图圖圆圓圣聖场場坏壞块塊坚堅坛壇坝壩声聲壳殼处處备備复複够夠头頭夹夾夺奪奋奮奖獎奥奧妇婦妈媽学學宁寧宝寶实實审審宽寬对對寻尋导導将將尔爾尝嘗层層属屬岁歲岗崗岛島崩崩币幣帅帥帐帳带帶帮幫干乾并並广廣庄莊庆慶库庫应應开開异異弃棄张張归歸当當录錄彻徹征徵径徑忆憶态態总總恶惡悬懸惊驚惯慣戏戲户戶扑撲执執扩擴扫掃扬揚扰擾抚撫抢搶护護报報担擔拟擬拦攔择擇挂掛挚摯换換据據损損摇搖摄攝摆擺敌敵数數断斷无無时時显顯暂暫术術机機杂雜权權条條来來杨楊极極构構标標样樣桥橋检檢楼樓欢歡歼殲残殘毁毀毕畢气氣汉漢汇匯汤湯沟溝没沒沪滬洁潔测測济濟浓濃浏瀏渐漸渔漁温溫湾灣湿濕满滿滤濾点點炼煉热熱爱愛爷爺牵牽状狀独獨狭狹现現环環电電画畫畅暢疗療监監盖蓋盘盤着著矿礦码碼础礎确確碍礙礼禮离離种種积積称稱稳穩穷窮窃竊竞競笔筆简簡类類粘貼纠糾约約级級纪紀纯純纳納纵縱纷紛纸紙纹紋线線练練组組终終结結绕繞绘繪给給络絡绝絕统統继繼绩績续續绿綠编編缘緣缝縫缩縮缴繳网網罗羅罚罰职職联聯聂聶肃肅胜勝胶膠脚腳脱脫腾騰舰艦艺藝节節范範苏蘇荐薦获獲营營蓝藍虑慮虚虛虫蟲虽雖补補装裝见見观觀规規视視览覽觉覺触觸计計认認讨討让讓训訓议議讯訊记記讲講许許论論设設访訪证證评評识識诉訴词詞译譯试試语語误誤说說请請读讀调調谈談谋謀谢謝谨謹谱譜贝貝负負财財责責败敗账帳货貨质質购購费費贺賀资資赋賦赏賞赖賴赞讚赢贏赵趙趋趨跃躍践踐车車转轉轮輪软軟轻輕载載较較辅輔辆輛辈輩辉輝辑輯输輸边邊达達迁遷过過还還这這进進远遠违違连連迟遲适適选選递遞逻邏遗遺邮郵邻鄰郑鄭酝醞释釋里裡鉴鑑针針钟鐘钢鋼钥鑰钩鉤钱錢铁鐵铃鈴铅鉛铭銘银銀链鏈锁鎖锅鍋锻鍛键鍵错錯镜鏡长長门門闪閃闭閉问問间間闻聞阈閾队隊阳陽阴陰阵陣阶階际際陆陸陈陳险險随隨隐隱难難雾霧静靜页頁顶頂项項顺順须須顾顧顿頓预預领領频頻题題额額颜顏风風飘飄飞飛饭飯饼餅饮飲驱驅验驗骤驟髮髮鱼魚鸟鳥黄黃齐齊齿齒龙龍';const chars={};for(let i=0;i<pairs.length;i+=2)chars[pairs[i]]=pairs[i+1];
 const langs=['zh-CN','zh-TW','en'];let language='zh-CN',observer,queued=false;const originals=new WeakMap();
 const patterns=new WeakMap();function replace(text,map){let pattern=patterns.get(map);if(!pattern){const keys=Object.keys(map).sort((a,b)=>b.length-a.length);pattern=new RegExp(keys.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g');patterns.set(map,pattern);}return text.replace(pattern,k=>map[k]);}
 function translate(text,lang=language){if(lang==='en')return replace(text,en);if(lang==='zh-TW')return replace(text,twWords).replace(/[\u4e00-\u9fff]/g,c=>chars[c]||c);return text;}
 const excluded='script,style,textarea,input,[data-user-text],.node-name,.node-heading,.group-title,.ge-name,.ge-group-open strong,.gt-node span,.picker-name,.share-node-name,.node-current strong,.app-name,.app-icon,.app-letter,.log-row,.log,.status-field:nth-child(2) strong';
 function source(node,key,current){let record=originals.get(node);if(!record){record={};originals.set(node,record);}const prev=record[key];if(prev&&prev.last===current)return prev.original;record[key]={original:current,last:current};return current;}
 function apply(){if(typeof document==='undefined')return;observer?.disconnect();const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let node;while(node=walker.nextNode()){if(!node.parentElement||node.parentElement.closest(excluded))continue;const option=node.parentElement.closest('option');if(option&&option.value&&!['auto','system','light','dark','smart','global','direct','proxy','reject','default','zh-CN','zh-TW','en','mihomo','xray'].includes(option.value))continue;const current=node.nodeValue,original=source(node,'text',current),next=translate(original);if(next!==current)node.nodeValue=next;originals.get(node).text.last=next;}
  document.querySelectorAll('[placeholder],[aria-label],[title]').forEach(el=>{if(el.closest(excluded.replace('textarea,input,','')))return;for(const key of ['placeholder','aria-label','title'])if(el.hasAttribute(key)){const current=el.getAttribute(key),original=source(el,key,current),next=translate(original);if(current!==next)el.setAttribute(key,next);originals.get(el)[key].last=next;}});document.documentElement.lang=language;observer?.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['placeholder','aria-label','title']});}
 function schedule(){if(queued)return;queued=true;Promise.resolve().then(()=>{queued=false;apply();});}
 function set(lang){language=langs.includes(lang)?lang:'zh-CN';schedule();}
 if(typeof document!=='undefined'){observer=new MutationObserver(schedule);if(document.body)observer.observe(document.body,{childList:true,subtree:true,characterData:true});}
 const api={translate,set,apply,languages:langs};if(typeof module==='object'&&module.exports)module.exports=api;else root.ZyxI18n=api;
})(typeof globalThis!=='undefined'?globalThis:window);
