(function(root) {
  "use strict";
  const en = {
    "\u626B\u4E00\u626B": "Scan QR",
    "\u76F8\u518C": "Album",
    "\u4EC5\u5728\u672C\u673A\u8BC6\u522B": "Decoded on this device",
    "\u91CD\u65B0\u5F00\u542F\u76F8\u673A": "Retry camera",
    "\u7B2C\u4E00\u7248": "First release",
    "\u81EA\u7531\u884C": "Ziyouxing",
    "\u6982\u89C8": "Overview",
    "\u9996\u9875": "Home",
    "\u8282\u70B9\u7BA1\u7406": "Nodes",
    "\u8282\u70B9\u5206\u7EC4": "Node groups",
    "\u5E94\u7528\u5206\u6D41": "App routing",
    "\u89C4\u5219\u7BA1\u7406": "Rules",
    "\u8BA2\u9605\u7BA1\u7406": "Subscriptions",
    "\u8BBE\u7F6E": "Settings",
    "\u8FDE\u63A5\uFF0C \u81EA\u7531\u4E00\u70B9\u3002": "Connect freely.",
    "\u8FDE\u63A5\uFF0C\u81EA\u7531\u4E00\u70B9\u3002": "Connect freely.",
    "\u4F60\u7684\u7F51\u7EDC\uFF0C\u7531\u4F60\u51B3\u5B9A\u3002": "Your network, your way.",
    "\u8BA2\u9605\u3001\u81EA\u5EFA\u548C\u672C\u5730\u8282\u70B9\uFF0C\u7EDF\u4E00\u7BA1\u7406\u3002": "Manage subscriptions, custom nodes and local profiles.",
    "\u4E3A\u6BCF\u4E2A\u5E94\u7528\u9009\u62E9\u8FDE\u63A5\u65B9\u5F0F\u3002": "Choose how each app connects.",
    "\u56FD\u5185\u76F4\u8FDE\uFF0C\u56FD\u5916\u4EE3\u7406\uFF1B\u4E5F\u53EF\u4EE5\u81EA\u5DF1\u5B9A\u4E49\u3002": "Domestic direct, overseas proxied. Customize your rules.",
    "\u96C6\u4E2D\u7BA1\u7406\u8282\u70B9\u6765\u6E90\uFF0C\u6309\u9700\u66F4\u65B0\u3002": "Manage and update subscriptions.",
    "\u8BA9\u81EA\u7531\u884C\u66F4\u9002\u5408\u4F60\u7684\u4F7F\u7528\u4E60\u60EF\u3002": "Customize Ziyouxing.",
    "\u672A\u8FDE\u63A5": "Disconnected",
    "\u5DF2\u8FDE\u63A5": "Connected",
    "\u8FDE\u63A5\u5904\u7406\u4E2D": "Connecting",
    "\u5904\u7406\u4E2D\u2026": "Working\u2026",
    "\u6B63\u5728\u8FDE\u63A5\u2026": "Connecting\u2026",
    "\u6B63\u5728\u8FDE\u63A5": "Connecting",
    "\u8FDE\u63A5\u7F51\u7EDC": "Connect",
    "\u65AD\u5F00\u8FDE\u63A5": "Disconnect",
    "\u70B9\u51FB\u8FDE\u63A5": "Tap to connect",
    "\u70B9\u51FB\u65AD\u5F00": "Tap to disconnect",
    "\u4ECE\u8FD9\u91CC\uFF0C\u81EA\u7531\u51FA\u53D1": "Your freedom starts here",
    "\u81EA\u7531\u8FDE\u63A5\uFF0C\u5DF2\u5C31\u7EEA": "Connected and ready",
    "\u5BFC\u5165\u8BA2\u9605\u6216\u81EA\u5EFA\u8282\u70B9\uFF0C\u5F00\u542F\u7B2C\u4E00\u6B21\u8FDE\u63A5": "Import a subscription or node to get started",
    "Android VPN \u6B63\u5728\u8FD0\u884C": "Android VPN is running",
    "\u53CC\u5185\u6838 \xB7 \u81EA\u52A8\u9009\u62E9": "Dual core \xB7 Auto",
    "\u5F53\u524D\u8282\u70B9": "Current node",
    "\u70B9\u51FB\u5207\u6362": "Tap to switch",
    "\u81EA\u52A8\u9009\u62E9": "Auto",
    "\u81EA\u52A8\u5185\u6838": "Auto core",
    "\u5185\u6838\u504F\u597D": "Core preference",
    "\u8282\u70B9\u5185\u6838": "Node core",
    "\u5185\u6838": "Core",
    "\u5EF6\u8FDF": "Latency",
    "\u8282\u70B9\u51FA\u53E3": "Node exit",
    "\u67E5\u8BE2\u4E2D\u2026": "Looking up\u2026",
    "\u6682\u672A\u83B7\u53D6": "Unavailable",
    "\u667A\u80FD\u5206\u6D41": "Smart routing",
    "\u5168\u5C40\u4EE3\u7406": "Global proxy",
    "\u5168\u90E8\u76F4\u8FDE": "Direct only",
    "\u9ED8\u8BA4\u6A21\u5F0F": "Default mode",
    "\u8FDE\u63A5\u6A21\u5F0F": "Connection mode",
    "\u5185\u7F6E\u89C4\u5219": "Built-in rules",
    "\u56FD\u5185\u7F51\u7AD9\u76F4\u8FDE\uFF0C\u56FD\u5916\u7F51\u7AD9\u4EE3\u7406\u3002\u5E94\u7528\u548C\u81EA\u5B9A\u4E49\u57DF\u540D\u89C4\u5219\u4F18\u5148\u3002": "Domestic traffic goes direct; overseas traffic uses the proxy. App and custom domain rules take priority.",
    "\u5168\u90E8\u8282\u70B9": "All nodes",
    "\u8282\u70B9": "Nodes",
    "\u534F\u8BAE / \u6765\u6E90": "Protocol / Source",
    "\u5206\u7EC4": "Group",
    "\u64CD\u4F5C": "Actions",
    "\u6D4B\u8BD5\u7ED3\u679C": "Test results",
    "\u641C\u7D22\u6240\u6709\u5206\u7EC4\u4E2D\u7684\u8282\u70B9": "Search nodes in all groups",
    "\u641C\u7D22\u8282\u70B9\u540D\u79F0": "Search node names",
    "\u641C\u7D22\u8282\u70B9": "Search nodes",
    "\u626B\u7801\u5BFC\u5165": "Scan QR",
    "\u7BA1\u7406\u5206\u7EC4": "Manage groups",
    "\u5168\u90E8\u6536\u8D77": "Collapse all",
    "\u5168\u90E8\u5C55\u5F00": "Expand all",
    "\u65B0\u5EFA\u5206\u7EC4": "New group",
    "\u91CD\u547D\u540D\u5206\u7EC4": "Rename group",
    "\u5206\u7EC4\u540D\u79F0": "Group name",
    "\u91CD\u547D\u540D": "Rename",
    "\u81EA\u5EFA\u8282\u70B9": "Custom nodes",
    "\u672A\u5206\u7EC4": "Ungrouped",
    "\u7BA1\u7406": "Manage",
    "\u6D4B\u8BD5": "Test",
    "\u9009\u62E9": "Select",
    "\u5DF2\u9009\u62E9": "Selected",
    "\u5DF2\u9009\u4E2D": "Selected",
    "\u5F53\u524D\u6240\u9009\u8282\u70B9": "Current node",
    "\u7F16\u8F91\u5206\u7EC4": "Edit group",
    "\u7F16\u8F91\u8282\u70B9": "Edit node",
    "\u5220\u9664\u8282\u70B9": "Delete node",
    "\u8282\u70B9\u64CD\u4F5C": "Node actions",
    "\u79FB\u52A8": "Move",
    "\u76EE\u6807\u5206\u7EC4": "Target group",
    "\u8FD4\u56DE\u5206\u7EC4": "Back to group",
    "\u8FD4\u56DE\u6240\u6709\u5206\u7EC4": "All groups",
    "\u7F16\u8F91\u8282\u70B9\u5206\u7EC4": "Move node to group",
    "\u8282\u70B9\u540D\u79F0": "Node name",
    "\u8282\u70B9\u94FE\u63A5\u6216\u914D\u7F6E": "Node URL or configuration",
    "\u6765\u6E90\u540D\u79F0": "Source name",
    "\u5BFC\u5165\u8282\u70B9": "Import nodes",
    "\u5BFC\u5165": "Import",
    "\u7C98\u8D34\u8282\u70B9\u94FE\u63A5\u6216\u914D\u7F6E": "Paste node URLs or configuration",
    "\u4F8B\u5982\uFF1A\u6211\u7684\u81EA\u5EFA\u8282\u70B9": "e.g. My nodes",
    "\u4F8B\u5982\uFF1A\u81EA\u5EFA\u8282\u70B9": "e.g. Custom nodes",
    "\u9009\u62E9\u672C\u5730\u6587\u4EF6": "Local file",
    "\u8BA2\u9605\u5730\u5740": "Subscription URL",
    "\u6D4B\u5EF6\u8FDF": "Test latency",
    "\u6D4B\u901F": "Speed test",
    "\u5168\u90E8\u6D4B\u5EF6\u8FDF": "Test all latencies",
    "\u5168\u90E8\u6D4B\u901F": "Test all speeds",
    "\u672C\u7EC4\u6D4B\u5EF6\u8FDF": "Test group latency",
    "\u672C\u7EC4\u6D4B\u901F": "Test group speed",
    "\u505C\u6B62\u540E\u7EED\u6D4B\u8BD5": "Stop remaining tests",
    "\u672A\u6D4B\u8BD5": "Not tested",
    "\u6D4B\u8BD5\u4E2D\u2026": "Testing\u2026",
    "\u5EF6\u8FDF\u5931\u8D25": "Latency failed",
    "\u6D4B\u901F\u5931\u8D25": "Speed test failed",
    "\u6D4B\u8BD5\u5B8C\u6210": "Tests completed",
    "\u6D4B\u8BD5\u5DF2\u505C\u6B62": "Tests stopped",
    "\u6210\u529F": "Succeeded",
    "\u5931\u8D25": "Failed",
    "\u8D85\u65F6": "Timed out",
    "\u53D6\u6D88": "Cancel",
    "\u5173\u95ED": "Close",
    "\u4FDD\u5B58": "Save",
    "\u8FD4\u56DE": "Back",
    "\u5220\u9664\u5206\u7EC4\u53CA\u8282\u70B9": "Delete group and nodes",
    "\u4EC5\u5220\u9664\u5206\u7EC4\uFF0C\u4FDD\u7559\u8282\u70B9": "Delete group, keep nodes",
    "\u5220\u9664\u5206\u7EC4": "Delete group",
    "\u786E\u8BA4\u5220\u9664": "Confirm deletion",
    "\u5220\u9664": "Delete",
    "\u79FB\u9664": "Remove",
    "\u590D\u5236 / \u5206\u4EAB\u5206\u7EC4": "Copy / share group",
    "\u590D\u5236 / \u5206\u4EAB": "Copy / Share",
    "\u5206\u4EAB\u8BA2\u9605\u94FE\u63A5": "Share subscription URL",
    "\u9009\u62E9\u8282\u70B9\u5206\u4EAB": "Select nodes to share",
    "\u9009\u62E9\u8981\u5206\u4EAB\u7684\u8282\u70B9": "Select nodes to share",
    "\u5206\u4EAB\u6240\u9009\u8282\u70B9": "Share selected nodes",
    "\u5206\u4EAB\u8282\u70B9": "Share node",
    "\u5206\u4EAB": "Share",
    "\u663E\u793A\u4E8C\u7EF4\u7801": "Show QR code",
    "\u5206\u4EAB\u4E8C\u7EF4\u7801": "Share QR code",
    "\u8282\u70B9\u4E8C\u7EF4\u7801": "Node QR code",
    "\u4E8C\u7EF4\u7801": "QR code",
    "\u590D\u5236\u5230\u526A\u8D34\u677F": "Copy to clipboard",
    "\u5DF2\u590D\u5236\u5230\u526A\u8D34\u677F": "Copied to clipboard",
    "\u8282\u70B9\u5DF2\u590D\u5236\u5230\u526A\u8D34\u677F": "Node copied to clipboard",
    "\u8FD4\u56DE\u5206\u4EAB": "Back to sharing",
    "\u8FD4\u56DE\u5206\u7EC4\u7BA1\u7406": "Back to group",
    "\u5168\u9009 / \u5168\u4E0D\u9009": "Select / clear all",
    "\u5DF2\u9009": "Selected",
    "\u4E2A\u8282\u70B9": "nodes",
    "\u4E2A\u8BA2\u9605": "subscriptions",
    "\u6761\u5E94\u7528\u89C4\u5219": "app rules",
    "\u8BA2\u9605\u81EA\u52A8\u5206\u7EC4": "Subscription group",
    "\u4F7F\u7528\u5BA2\u6237\u7AEF\u626B\u7801\u5BFC\u5165\u6B64\u8282\u70B9\u3002": "Scan with a client to import this node.",
    "\u53E6\u4E00\u53F0\u624B\u673A\u4F7F\u7528\u626B\u7801\u5BFC\u5165\u3002": "Scan this code on the other phone.",
    "\u53E6\u4E00\u53F0\u624B\u673A\u53EF\u626B\u7801\u5BFC\u5165\uFF0C\u6216\u7C98\u8D34\u590D\u5236\u7684\u94FE\u63A5 / \u8282\u70B9\u5185\u5BB9\u5BFC\u5165\u3002": "On the other phone, scan this code or paste the copied URL / nodes.",
    "\u8282\u70B9\u8F83\u591A\u65F6\u8BF7\u590D\u5236\u5230\u526A\u8D34\u677F\uFF1B\u4E8C\u7EF4\u7801\u5BB9\u91CF\u6709\u9650\u3002": "For many nodes, use the clipboard; QR capacity is limited.",
    "\u6DFB\u52A0\u8BA2\u9605": "Add subscription",
    "\u4E0B\u8F7D\u5E76\u5BFC\u5165": "Download & import",
    "\u673A\u573A / \u8BA2\u9605\u540D\u79F0\uFF08\u53EF\u7559\u7A7A\uFF09": "Provider / subscription name (optional)",
    "\u8BA2\u9605\u540D\u79F0": "Subscription name",
    "\u673A\u573A / \u8BA2\u9605\u540D\u79F0": "Provider / subscription name",
    "\u6211\u7684\u8BA2\u9605": "My subscriptions",
    "\u66F4\u65B0\u8BA2\u9605": "Update subscription",
    "\u66F4\u65B0": "Update",
    "\u66F4\u65B0\u4E8E": "Updated",
    "\u5730\u5740\u52A0\u5BC6\u4FDD\u5B58\u5728\u6B64\u7535\u8111": "URLs are encrypted on this PC",
    "\u6DFB\u52A0\u4F60\u7684\u7B2C\u4E00\u4E2A\u8BA2\u9605": "Add your first subscription",
    "\u6DFB\u52A0\u7B2C\u4E00\u4E2A\u8BA2\u9605": "Add your first subscription",
    "\u652F\u6301\u5E38\u89C1 Clash YAML\u3001\u8282\u70B9 URI \u5217\u8868\u548C Base64 \u5185\u5BB9\u3002": "Supports Clash YAML, node URL lists and Base64.",
    "\u652F\u6301\u5E38\u89C1 Clash YAML\u3001URI \u5217\u8868\u548C Base64\u3002": "Supports Clash YAML, URL lists and Base64.",
    "\u8BA2\u9605\u81EA\u52A8\u6210\u4E3A\u4E00\u7EC4\uFF0C\u4F18\u5148\u663E\u793A\u8BC6\u522B\u5230\u7684\u673A\u573A\u540D\u79F0\uFF0C\u65E0\u6CD5\u8BC6\u522B\u65F6\u4F7F\u7528\u57DF\u540D\u3002": "Each subscription becomes a group. The provider name is detected, falling back to its domain.",
    "\u5E94\u7528\u89C4\u5219": "App rules",
    "\u5E94\u7528": "Apps",
    "\u6DFB\u52A0\u5E94\u7528": "Add app",
    "\u9009\u62E9\u5E94\u7528": "Select app",
    "\u641C\u7D22\u5E94\u7528": "Search apps",
    "\u6B63\u5728\u8BFB\u53D6\u5DF2\u5B89\u88C5\u7684\u5E94\u7528\u2026": "Loading installed apps\u2026",
    "\u6309\u5E94\u7528\u9009\u62E9\u8FDE\u63A5\u65B9\u5F0F": "Choose how each app connects",
    "\u9009\u62E9\u624B\u673A\u91CC\u5DF2\u5B89\u88C5\u7684\u5E94\u7528\u3002": "Choose an installed app.",
    "\u6309\u5E94\u7528\uFF0C\u9009\u62E9\u81EA\u5DF1\u7684\u8DEF\u7EBF": "Choose a route for each app",
    "\u53EF\u4EE5\u9009\u62E9\u6B63\u5728\u8FD0\u884C\u7684\u5E94\u7528\uFF0C\u6216\u624B\u52A8\u6DFB\u52A0 EXE\u3002": "Choose a running app or add an EXE.",
    "\u5E94\u7528\u8FDE\u63A5\u65B9\u5F0F": "App connection",
    "\u8FDE\u63A5\u65B9\u5F0F": "Connection",
    "\u6307\u5B9A\u8282\u70B9": "Assigned node",
    "\u4EE3\u7406\u8282\u70B9": "Proxy node",
    "\u9ED8\u8BA4\u8282\u70B9": "Default node",
    "\u8DDF\u968F\u9ED8\u8BA4": "Use default",
    "\u76F4\u8FDE": "Direct",
    "\u8D70\u4EE3\u7406": "Proxy",
    "\u963B\u6B62\u8FDE\u63A5": "Block",
    "\u963B\u6B62": "Block",
    "\u72B6\u6001 / \u64CD\u4F5C": "Status / Actions",
    "\u5DF2\u52A0\u8F7D": "Loaded",
    "\u5F85\u8FDE\u63A5": "Waiting for connection",
    "\u5EFA\u8BAE\u5F00\u542F TUN": "Enable TUN",
    "\u8FD0\u884C\u4E2D\u7684\u5E94\u7528": "Running apps",
    "\u9009\u62E9 EXE \u6587\u4EF6": "Choose EXE",
    "\u57DF\u540D\u89C4\u5219": "Domain rules",
    "\u81EA\u5B9A\u4E49\u57DF\u540D\u89C4\u5219": "Custom domain rules",
    "\u59CB\u7EC8\u76F4\u8FDE\u3001\u4EE3\u7406\u6216\u963B\u6B62\u6307\u5B9A\u7F51\u7AD9": "Always connect directly, proxy or block a site",
    "\u6DFB\u52A0\u57DF\u540D\u89C4\u5219": "Add domain rule",
    "\u6DFB\u52A0\u89C4\u5219": "Add rule",
    "\u81EA\u5B9A\u4E49\u57DF\u540D": "Custom domains",
    "\u57DF\u540D\u53CA\u5176\u5B50\u57DF\u540D": "Domain and subdomains",
    "\u57DF\u540D": "Domain",
    "\u8BF7\u4E0D\u8981\u586B\u5199\u534F\u8BAE\u548C\u8DEF\u5F84\u3002": "Do not include a scheme or path.",
    "\u5185\u7F6E\u667A\u80FD\u89C4\u5219": "Built-in smart rules",
    "\u968F\u5B89\u88C5\u5305\u63D0\u4F9B": "Bundled with the app",
    "\u5C40\u57DF\u7F51": "Local network",
    "\u4E2D\u56FD\u7AD9\u70B9\u548C IP": "Chinese sites and IPs",
    "\u5176\u4F59\u5730\u5740": "Other destinations",
    "\u5185\u7F51\u5730\u5740\u3001\u8DEF\u7531\u5668\u4E0E\u672C\u5730\u670D\u52A1 \u2192 \u76F4\u8FDE": "Local addresses, routers and services \u2192 Direct",
    "\u4E2D\u56FD\u57DF\u540D\u4E0E IP \u89C4\u5219\u96C6 \u2192 \u76F4\u8FDE": "Chinese domain and IP rules \u2192 Direct",
    "\u667A\u80FD\u6A21\u5F0F\u4E0B \u2192 \u9ED8\u8BA4\u4EE3\u7406\u8282\u70B9": "Smart mode \u2192 Default proxy node",
    "\u8BA9\u7279\u6B8A\u7F51\u7AD9\u8D70\u6307\u5B9A\u8DEF\u7EBF": "Set routes for specific sites",
    "\u4F8B\u5982\u5C06\u67D0\u4E2A\u57DF\u540D\u8BBE\u4E3A\u59CB\u7EC8\u76F4\u8FDE\u3002": "For example, always connect directly to a domain.",
    "\u6DFB\u52A0\u81EA\u5DF1\u7684\u89C4\u5219": "Add your own rules",
    "\u5BF9\u57DF\u540D\u53CA\u5176\u5B50\u57DF\u540D\u751F\u6548\u3002": "Applies to a domain and its subdomains.",
    "\u5916\u89C2\u4E3B\u9898": "Appearance",
    "\u5916\u89C2": "Appearance",
    "\u4E3B\u9898": "Theme",
    "\u6D45\u8272": "Light",
    "\u6DF1\u8272": "Dark",
    "\u8DDF\u968F\u7CFB\u7EDF": "System",
    "\u9009\u62E9\u4F60\u559C\u6B22\u7684\u5916\u89C2\uFF0C\u6216\u968F Windows \u81EA\u52A8\u5207\u6362\u3002": "Choose a theme or follow Windows.",
    "\u8DDF\u968F\u7CFB\u7EDF\u4F1A\u81EA\u52A8\u54CD\u5E94 Android \u7684\u6DF1\u6D45\u8272\u53D8\u5316\u3002": "System mode follows Android theme changes.",
    "\u8FDE\u63A5\u4E0E\u542F\u52A8": "Connection & startup",
    "\u7CFB\u7EDF\u4EE3\u7406": "System proxy",
    "\u8FDE\u63A5\u6210\u529F\u540E\u8BBE\u7F6E Windows \u4EE3\u7406\uFF0C\u65AD\u5F00\u548C\u9000\u51FA\u65F6\u6062\u590D\u539F\u8BBE\u7F6E\u3002": "Set the Windows proxy when connected; restore it on disconnect and exit.",
    "TUN \u6A21\u5F0F": "TUN mode",
    "\u63A5\u7BA1\u66F4\u591A\u5E94\u7528\u7684\u6D41\u91CF\uFF0C\u5E76\u652F\u6301\u6309\u5E94\u7528\u5206\u6D41\u3002\u9700\u8981\u7BA1\u7406\u5458\u6743\u9650\u3002": "Route more apps and support per-app rules. Requires administrator access.",
    "\u5173\u95ED\u7A97\u53E3\u65F6\u6700\u5C0F\u5316\u5230\u6258\u76D8": "Close window to tray",
    "\u53EF\u4EE5\u4ECE\u7CFB\u7EDF\u6258\u76D8\u6253\u5F00\u7A97\u53E3\u6216\u5B8C\u5168\u9000\u51FA\u3002": "Open the window or quit from the tray.",
    "\u5F00\u673A\u542F\u52A8": "Launch at login",
    "\u767B\u5F55 Windows \u540E\u542F\u52A8\uFF0C\u5E76\u6062\u590D\u9000\u51FA\u524D\u7684\u8FDE\u63A5\u5F00\u5173\u72B6\u6001\u3002": "Launch after Windows login and restore the previous connection state.",
    "\u9759\u9ED8\u542F\u52A8": "Silent startup",
    "\u542F\u52A8\u540E\u53EA\u663E\u793A\u7CFB\u7EDF\u6258\u76D8\u56FE\u6807\uFF0C\u4E0D\u5F39\u51FA\u4E3B\u7A97\u53E3\u3002": "Start in the system tray without opening the main window.",
    "\u7BA1\u7406\u5458\u6743\u9650": "Administrator access",
    "\u4EE5\u7BA1\u7406\u5458\u91CD\u542F": "Restart as administrator",
    "\u4F7F\u7528 TUN \u65F6\u53EF\u4EE5\u91CD\u542F\u4E3A\u7BA1\u7406\u5458\uFF1BWindows \u5C06\u663E\u793A\u6388\u6743\u7A97\u53E3\u3002": "For TUN, restart as administrator. Windows will ask for permission.",
    "\u9000\u51FA\u81EA\u7531\u884C": "Quit Ziyouxing",
    "\u663E\u793A\u4E3B\u7A97\u53E3": "Show window",
    "\u8FDE\u63A5\u5F00\u5173": "Connection toggle",
    "\u9000\u51FA": "Quit",
    "\u8BED\u8A00": "Language",
    "\u754C\u9762\u8BED\u8A00": "Interface language",
    "\u7ACB\u5373\u751F\u6548\uFF0C\u4E0B\u6B21\u542F\u52A8\u4FDD\u6301\u6B64\u9009\u62E9\u3002": "Applied immediately and remembered for next launch.",
    "\u8FD0\u884C\u8BB0\u5F55": "Activity log",
    "\u67E5\u770B\u672C\u6B21\u8FDE\u63A5\u4E8B\u4EF6": "View connection events",
    "\u4EC5\u663E\u793A\u672C\u6B21\u4F1A\u8BDD\u7684\u8FDE\u63A5\u4E8B\u4EF6\u3002": "Shows connection events for this session.",
    "\u672C\u6B21\u4F1A\u8BDD": "This session",
    "\u6682\u65E0\u8FD0\u884C\u8BB0\u5F55\u3002\u8FDE\u63A5\u540E\u4F1A\u663E\u793A\u5B9E\u9645\u4E8B\u4EF6\u3002": "No events yet. Connect to see activity.",
    "\u6682\u65E0\u8FD0\u884C\u8BB0\u5F55\u3002": "No events yet.",
    "\u5F53\u524D\u4E0B\u8F7D": "Download",
    "\u5F53\u524D\u4E0A\u4F20": "Upload",
    "\u7D2F\u8BA1": "Total",
    "\u672C\u6B21\u4E0A\u4F20": "Uploaded",
    "\u5DF2\u5BFC\u5165\u8282\u70B9": "Imported nodes",
    "\u8FDE\u63A5\u8DEF\u5F84": "Connection path",
    "\u4F60\u7684\u5E94\u7528": "Your apps",
    "\u5DF2\u9A8C\u8BC1\u8FDE\u63A5": "Connection verified",
    "\u6309\u89C4\u5219\u9009\u62E9": "Selected by rules",
    "\u672C\u5730\u7BA1\u7406 \xB7 \u53CC\u5185\u6838\u8FDE\u63A5": "Local management \xB7 Dual core",
    "\u672C\u5730\u4EE3\u7406": "Local proxy",
    "\u5185\u6838\u672A\u542F\u52A8": "Core stopped",
    "\u5185\u6838\u5904\u7406\u4E2D": "Core busy",
    "\u5185\u6838\u8FD0\u884C\u4E2D": "Core running",
    "\u8FD8\u6CA1\u6709\u8282\u70B9\uFF0C\u8BF7\u5148\u5BFC\u5165\u3002": "No nodes yet. Import some first.",
    "\u8FD8\u6CA1\u6709\u8282\u70B9": "No nodes yet",
    "\u5BFC\u5165\u8BA2\u9605\u3001\u7C98\u8D34\u94FE\u63A5\u3001\u626B\u7801\u6216\u9009\u62E9\u672C\u5730\u6587\u4EF6\u3002": "Import a subscription, paste a URL, scan a QR code or open a file.",
    "\u771F\u8FDE\u63A5\u5EF6\u8FDF\uFF1A\u4E24\u6B21\u6D4B\u91CF\u53D6\u8F83\u5C0F\u6709\u6548\u503C\u3002\u6D4B\u8BD5\u4E0D\u5207\u6362\u8282\u70B9\u3002": "Real connection latency: the lower valid value of two probes. Testing does not switch nodes.",
    "\u5F00\u542F\u76F8\u673A\u626B\u63CF": "Open camera",
    "\u4ECE\u56FE\u7247\u8BC6\u522B": "Read image",
    "\u5C06\u8282\u70B9\u6216\u8BA2\u9605\u4E8C\u7EF4\u7801\u653E\u5165\u753B\u9762": "Place a node or subscription QR code in the frame",
    "\u53EF\u5F00\u542F\u76F8\u673A\u626B\u63CF\uFF0C\u4E5F\u53EF\u9009\u62E9\u4E8C\u7EF4\u7801\u56FE\u7247\u3002": "Use the camera or choose a QR image.",
    "\u5728\u672C\u673A\u8BC6\u522B\u4E8C\u7EF4\u7801\uFF0C\u8BC6\u522B\u540E\u786E\u8BA4\u5BFC\u5165\u3002": "QR codes are decoded locally. Confirm before importing.",
    "\u76F8\u673A\u5DF2\u6682\u505C\uFF0C\u53EF\u91CD\u65B0\u5F00\u542F\u6216\u4ECE\u56FE\u7247\u8BC6\u522B\u3002": "Camera paused. Reopen it or choose an image.",
    "\u8282\u70B9\u5DF2\u4E0D\u5B58\u5728": "Node no longer exists",
    "\u8282\u70B9\u4E0D\u5B58\u5728": "Node not found",
    "\u8BF7\u9009\u62E9\u8981\u5206\u4EAB\u7684\u8282\u70B9": "Select nodes to share",
    "\u5206\u7EC4\u4E0D\u5B58\u5728": "Group not found",
    "\u5206\u7EC4\u5DF2\u5220\u9664": "Group deleted",
    "\u6B64\u5206\u7EC4\u6682\u65E0\u8282\u70B9\u3002": "No nodes in this group.",
    "\u6682\u65E0\u8282\u70B9": "No nodes",
    "\u4EC5\u63A5\u53D7\u4E00\u4E2A\u8282\u70B9\u3002\u4FEE\u6539\u8FDE\u63A5\u53C2\u6570\u540E\uFF0C\u6B63\u5728\u8FD0\u884C\u7684\u8FDE\u63A5\u4F1A\u91CD\u65B0\u8FDE\u63A5\u3002\u8BA2\u9605\u5237\u65B0\u53EF\u80FD\u8986\u76D6\u8282\u70B9\u4FEE\u6539\u3002": "One node only. Editing connection parameters restarts an active connection. Subscription refresh may overwrite edits.",
    "\u79FB\u52A8\u5206\u7EC4\u4E0D\u4F1A\u4E2D\u65AD\u8FDE\u63A5\u3002": "Moving groups does not interrupt the connection.",
    "\u5220\u9664\u540E\u65E0\u6CD5\u64A4\u9500\uFF0C\u5F53\u524D\u8FDE\u63A5\u53EF\u80FD\u4E2D\u65AD\u3002": "Deletion cannot be undone and may interrupt the connection.",
    "\u5220\u9664\u540E\u4E0D\u80FD\u76F4\u63A5\u64A4\u9500\u3002\u8FD0\u884C\u4E2D\u7684\u8FDE\u63A5\u53EF\u80FD\u4F1A\u91CD\u8FDE\u3002": "Deletion cannot be undone. An active connection may restart.",
    "\u53EA\u79FB\u9664\u5206\u7EC4\uFF0C\u4FDD\u7559\u8282\u70B9\u3002\u8282\u70B9\u5C06\u56DE\u5230\u539F\u8BA2\u9605\u5206\u7EC4\u6216\u672A\u5206\u7EC4\u3002": "Remove the group and keep its nodes in their original subscription or Ungrouped.",
    "\u4EC5\u5220\u9664\u5206\u7EC4\uFF1A\u4FDD\u7559\u8282\u70B9\u5E76\u6062\u590D\u5230\u539F\u8BA2\u9605\u5206\u7EC4\u6216\u672A\u5206\u7EC4\u3002": "Delete group only: keep nodes in their original subscription or Ungrouped.",
    "\u6B64\u8BA2\u9605\u94FE\u63A5\u4E5F\u4F1A\u79FB\u9664\uFF0C\u4E0D\u518D\u5237\u65B0\u3002": "The subscription URL is also removed and will no longer refresh.",
    "\u540C\u65F6\u5220\u9664\u8282\u70B9\uFF1A\u5220\u9664\u6B64\u5206\u7EC4\u5F53\u524D\u5305\u542B\u7684\u6240\u6709\u8282\u70B9\uFF0C\u65E0\u6CD5\u64A4\u9500\u3002": "Delete nodes too: permanently remove all nodes currently in this group.",
    "\u672A\u5206\u7EC4\u4E0D\u80FD\u5220\u9664": "Ungrouped cannot be deleted",
    "\u6B64\u5206\u7EC4\u6CA1\u6709\u8BA2\u9605\u94FE\u63A5": "This group has no subscription URL",
    "\u8BF7\u9009\u62E9 1\uFF5E300 \u4E2A\u8282\u70B9\u5206\u6279\u5206\u4EAB": "Select 1\u2013300 nodes per batch",
    "\u90E8\u5206\u8282\u70B9\u5DF2\u79FB\u52A8\u6216\u5220\u9664\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9": "Some nodes moved or were deleted. Select again.",
    "\u8FDE\u63A5\u6B63\u5728\u5207\u6362\uFF0C\u8BF7\u7A0D\u5019": "Connection is switching. Please wait.",
    "\u8FDE\u63A5\u6B63\u5728\u8FD0\u884C\u6216\u5207\u6362": "Connection is active or switching",
    "\u64CD\u4F5C\u7B49\u5F85\u8D85\u65F6\uFF0C\u8BF7\u7A0D\u540E\u67E5\u770B\u72B6\u6001": "Request timed out. Check the status shortly.",
    "\u6D4B\u8BD5\u7248": "Preview",
    "\u53CA\u4EE5\u4E0A": "or later",
    "\u539F\u8BA2\u9605": "Original subscription",
    "\u81EA\u5EFA": "Custom",
    "\u6D4B\u8BD5\u5B8C\u6210\uFF1A": "Tests completed:",
    "\u6D4B\u8BD5\u5B8C\u6210 \xB7": "Tests completed \xB7",
    "\u5DF2\u505C\u6B62": "Stopped",
    "\u5DF2\u5BFC\u5165": "Imported",
    "\u8FDE\u63A5\u5931\u8D25": "Connection failed",
    "\u8BA2\u9605\u4E0B\u8F7D\u5931\u8D25": "Subscription download failed",
    "\u8BF7\u5148\u5BFC\u5165\u8282\u70B9": "Import nodes first",
    "\u8282\u70B9\u914D\u7F6E\u8FC7\u957F\uFF0C\u65E0\u6CD5\u751F\u6210\u5355\u5F20\u4E8C\u7EF4\u7801\uFF0C\u8BF7\u590D\u5236\u5230\u526A\u8D34\u677F\u3002": "Configuration is too large for one QR code. Use the clipboard.",
    "\u81EA\u52A8\u5185\u6838\u5148\u5C1D\u8BD5\u517C\u5BB9\u7684 Mihomo\uFF0C\u8FDE\u63A5\u5931\u8D25\u65F6\u53EF\u5C1D\u8BD5 Xray\u3002\u6539\u52A8\u8282\u70B9\u6216\u89C4\u5219\u65F6\uFF0C\u8FD0\u884C\u4E2D\u7684 VPN \u4F1A\u91CD\u65B0\u8FDE\u63A5\u3002": "Auto tries a compatible Mihomo core, then Xray on failure. Editing nodes or rules restarts an active VPN.",
    "\u5B89\u5353\u901A\u8FC7\u7CFB\u7EDF VPN \u63A5\u7BA1\u6D41\u91CF\uFF0C\u9996\u6B21\u8FDE\u63A5\u9700\u8981\u6388\u6743\u3002\u4E0D\u9700\u8981 Root\u3002": "Android uses the system VPN. Permission is required on first connection. Root is not required.",
    "\u9996\u7248\u901A\u8FC7\u6309\u94AE\u624B\u52A8\u66F4\u65B0\u8BA2\u9605\u3002\u5BFC\u5165\u65F6\u4EC5\u63D0\u53D6\u8282\u70B9\uFF0C\u4E0D\u6267\u884C\u8FDC\u7A0B\u811A\u672C\u6216\u5916\u90E8\u63A7\u5236\u8BBE\u7F6E\u3002": "Use the update button to refresh subscriptions. Imports extract nodes without executing remote scripts or external control settings.",
    "\u8282\u70B9\u8D44\u6599\u4F7F\u7528 Android Keystore \u52A0\u5BC6\u3002\u5B89\u5353 VPN \u63A5\u7BA1\u59CB\u7EC8\u5F00\u542F\uFF0C\u65E0\u9700\u5355\u72EC\u542F\u7528\u684C\u9762\u7248 TUN \u5F00\u5173\u3002": "Node data is encrypted with Android Keystore. Android always uses VPN routing; no separate TUN switch is needed.",
    "\u6B64\u7248\u672C\u9700\u8981\u771F\u673A\u9A8C\u6536 VPN\u3001DNS\u3001UDP\u3001\u5E94\u7528 UID \u5339\u914D\u4E0E\u540E\u53F0\u7A33\u5B9A\u6027\u3002\u5207\u6362\u5185\u6838\u6216\u89C4\u5219\u4F1A\u4E2D\u65AD\u5DF2\u6709\u8FDE\u63A5\u3002": "VPN, DNS, UDP, app UID routing and background stability require device testing. Switching cores or rules interrupts active connections."
  };
  Object.assign(en, { "\u672C\u5730\u4EE3\u7406\u7AEF\u53E3": "Local proxy port", "\u4EC5\u76D1\u542C 127.0.0.1\uFF1B\u8FDE\u63A5\u4E2D\u4FEE\u6539\u4F1A\u91CD\u65B0\u8FDE\u63A5\u3002": "Listen on 127.0.0.1 only. Changing the port restarts an active connection.", "\u672C\u5730\u4EE3\u7406\u7AEF\u53E3\u5DF2\u4FDD\u5B58": "Local proxy port saved", "\u7AEF\u53E3\u987B\u4E3A 1024\uFF5E65535 \u7684\u6574\u6570": "Port must be an integer from 1024 to 65535", "\u5207\u6362\u8282\u70B9": "Switch node", "\u6253\u5F00\u81EA\u7531\u884C": "Open Ziyouxing", "\u89C4\u5219\u6A21\u5F0F\uFF08\u667A\u80FD\u5206\u6D41\uFF09": "Rules (smart routing)", "\u6B63\u5728\u5207\u6362\u8FDE\u63A5\u2026": "Switching connection\u2026", "\u53CC\u5185\u6838": "Dual core", "Android \u5E93": "Android library", "\u81EA\u52A8\u9009\u62E9\u6839\u636E\u914D\u7F6E\u517C\u5BB9\u6027\u548C\u5B9E\u9645\u63A2\u6D4B\u7ED3\u679C\u51B3\u5B9A\u3002\u8FDE\u7EED\u4E24\u6B21\u63A2\u6D4B\u5931\u8D25\u65F6\uFF0C\u517C\u5BB9\u8282\u70B9\u53EF\u5C1D\u8BD5\u53E6\u4E00\u5185\u6838\uFF1B\u5207\u6362\u4F1A\u4E2D\u65AD\u5DF2\u6709\u8FDE\u63A5\u3002": "Auto selects a core based on compatibility and connection tests. After two consecutive failures, compatible nodes may try another core, interrupting active connections.", "\u6B64\u7248\u672C\u5C1A\u9700\u771F\u5B9E\u7F51\u7EDC\u548C\u591A\u53F0\u7535\u8111\u9A8C\u6536\u3002\u8282\u70B9\u8D44\u6599\u4F7F\u7528 Windows \u7528\u6237\u51ED\u636E\u52A0\u5BC6\u4FDD\u5B58\uFF1B\u8FD0\u884C\u65F6\u5185\u6838\u914D\u7F6E\u77ED\u6682\u5199\u5165\u672C\u5730\uFF0C\u65AD\u5F00\u540E\u6E05\u7406\u3002\u5185\u6838\u8BB8\u53EF\u548C\u5BF9\u5E94\u6E90\u7801\u968F\u5B89\u88C5\u5305\u63D0\u4F9B\u3002": "This version still needs testing on real networks and multiple PCs. Node data is encrypted using Windows user credentials. Temporary core configurations are removed after disconnecting. Core licenses and corresponding source are bundled.", "\u24D8 \u6BCF\u4E2A\u8BA2\u9605\u81EA\u52A8\u5206\u7EC4\uFF0C\u70B9\u51FB\u6807\u9898\u5C55\u5F00\u6216\u6536\u8D77\uFF1B\u81EA\u5EFA\u5206\u7EC4\u53EF\u4EE5\u91CD\u547D\u540D\u3001\u79FB\u5165\u8282\u70B9\u3002\u5206\u7EC4\u8C03\u6574\u4E0D\u5F71\u54CD\u5F53\u524D\u8FDE\u63A5\u3002": "\u24D8 Subscriptions are grouped automatically. Click a header to expand or collapse. Custom groups support renaming and moving nodes without interrupting the connection.", "\u24D8 \u81EA\u52A8\u6A21\u5F0F\u4F18\u5148\u4F7F\u7528\u53EF\u517C\u5BB9\u7684 Mihomo\uFF0C\u5FC5\u8981\u65F6\u5C1D\u8BD5 Xray\u3002\u66F4\u6539\u8282\u70B9\u6216\u5185\u6838\u4F1A\u65AD\u5F00\u5F53\u524D\u8FDE\u63A5\uFF0C\u8BF7\u91CD\u65B0\u8FDE\u63A5\u3002": "\u24D8 Auto prefers a compatible Mihomo core and tries Xray when needed. Changing nodes or cores disconnects the current session; reconnect afterward.", "\u24D8 \u56FD\u5185\u7AD9\u70B9\u548C\u5C40\u57DF\u7F51\u9ED8\u8BA4\u76F4\u8FDE\uFF1B\u56FD\u5916\u7AD9\u70B9\u4F7F\u7528\u6240\u9009\u8282\u70B9\u3002": "\u24D8 Domestic and local traffic goes direct; overseas traffic uses the selected node.", "\u24D8 \u5E94\u7528\u89C4\u5219\u4F18\u5148\u4E8E\u7F51\u7AD9\u89C4\u5219\u3002\u5E94\u7528\u667A\u80FD\u5206\u6D41\u4ECD\u4F1A\u8BA9\u56FD\u5185\u76F4\u8FDE\u3001\u56FD\u5916\u8D70\u6307\u5B9A\u8282\u70B9\u3002\u4FEE\u6539\u89C4\u5219\u540E\u9700\u91CD\u65B0\u8FDE\u63A5\u3002": "\u24D8 App rules override website rules. Smart app routing keeps domestic traffic direct and uses the assigned node for overseas traffic. Reconnect after editing rules.", "\u8981\u8986\u76D6\u672A\u4F7F\u7528\u7CFB\u7EDF\u4EE3\u7406\u7684\u5E94\u7528\uFF0C\u8BF7\u5F00\u542F TUN \u6A21\u5F0F\u3002\u90E8\u5206\u8F6F\u4EF6\u4F7F\u7528\u540E\u53F0\u8FDB\u7A0B\u8054\u7F51\uFF0C\u9700\u8981\u53E6\u884C\u6DFB\u52A0\u76F8\u5173 EXE\u3002": "Enable TUN to include apps that ignore the system proxy. Some apps use background processes; add their EXE files separately.", "\u24D8 \u4F18\u5148\u987A\u5E8F\uFF1A\u5C40\u57DF\u7F51\u4E0E\u5185\u6838\u9632\u56DE\u73AF \u2192 \u5E94\u7528\u89C4\u5219 \u2192 \u81EA\u5B9A\u4E49\u57DF\u540D \u2192 \u9ED8\u8BA4\u6A21\u5F0F\u3002\u9996\u7248\u5185\u7F6E\u89C4\u5219\u968F\u8F6F\u4EF6\u7248\u672C\u66F4\u65B0\u3002": "\u24D8 Priority: local traffic and core loop prevention \u2192 app rules \u2192 custom domains \u2192 default mode. Built-in rules are updated with the app.", "\u24D8 \u66F4\u65B0\u524D\u4F1A\u4E0B\u8F7D\u5E76\u68C0\u67E5\u5185\u5BB9\uFF1B\u4E0D\u4F1A\u6267\u884C\u8BA2\u9605\u5185\u7684\u811A\u672C\u3001\u8FDC\u7A0B\u89C4\u5219\u6216\u63A7\u5236\u7AEF\u53E3\u8BBE\u7F6E\u3002\u9996\u7248\u91C7\u7528\u624B\u52A8\u66F4\u65B0\u3002": "\u24D8 Downloads are validated before updating. Subscription scripts, remote rules and control settings are not executed. Updates are manual.", "\u667A\u80FD\u5206\u6D41\u53EA\u8BA9\u8BE5\u5E94\u7528\u7684\u56FD\u5916\u8BF7\u6C42\u4F7F\u7528\u6240\u9009\u8282\u70B9\u3002": "Smart routing uses the selected node only for overseas requests from this app.", "\u4F18\u5148\u4E8E\u9ED8\u8BA4\u7684\u56FD\u5185\u5916\u5206\u6D41\u3002": "Takes priority over default domestic / overseas routing.", "\u9ED8\u8BA4\u5185\u7F6E\uFF1A\u5C40\u57DF\u7F51\u76F4\u8FDE\u3001\u4E2D\u56FD\u57DF\u540D\u4E0E IP \u76F4\u8FDE\u3001\u5176\u4ED6\u5730\u5740\u4EE3\u7406\u3002\u89C4\u5219\u968F\u8F6F\u4EF6\u7248\u672C\u66F4\u65B0\u3002": "Defaults: local and Chinese domains / IPs go direct; other destinations use the proxy. Rules are updated with the app.", "\u5EFA\u8BAE\u4F7F\u7528 HTTPS\u3002HTTP \u8BA2\u9605\u5185\u5BB9\u548C\u51ED\u636E\u53EF\u80FD\u88AB\u7F51\u7EDC\u4E2D\u95F4\u65B9\u8BFB\u53D6\u3002": "Use HTTPS. HTTP subscription contents and credentials may be readable by network intermediaries.", "\u8BF7\u5148\u89E3\u9664\u5E94\u7528\u5BF9\u8FD9\u4E9B\u8282\u70B9\u7684\u6307\u5B9A": "Remove app assignments to these nodes first", "\u672C\u5730\u4EE3\u7406\u7AEF\u53E3 ": "Local proxy port ", " \u5DF2\u88AB\u5360\u7528\u6216\u65E0\u6CD5\u4F7F\u7528": " is occupied or unavailable", "\u672A\u9009\u62E9\u8282\u70B9": "No node selected", "\u5EF6\u8FDF / \u901F\u5EA6": "Latency / Speed", "\u6D4B\u8BD5\u8303\u56F4": "Test scope", "\u5BF9\u6240\u6709\u8282\u70B9\u6D4B\u8BD5\uFF0C\u4E0D\u4F1A\u6539\u53D8\u5F53\u524D\u8FDE\u63A5\u3002": "Tests all nodes without changing the current connection.", "\u590D\u5236": "Copy", "\u5DF2\u9009 0 \u4E2A": "Selected 0", "\u6B64\u8282\u70B9\u4E0D\u517C\u5BB9\u6240\u9009\u5185\u6838": "This node is incompatible with the selected core", "\u6682\u65E0\u5E94\u7528": "No apps", "\u5168\u90E8": "All" });
  const twWords = { "\u8282\u70B9": "\u7BC0\u9EDE", "\u8FDE\u63A5": "\u9023\u7DDA", "\u8BA2\u9605": "\u8A02\u95B1", "\u5185\u6838": "\u6838\u5FC3", "\u9ED8\u8BA4": "\u9810\u8A2D", "\u4FE1\u606F": "\u8CC7\u8A0A", "\u526A\u8D34\u677F": "\u526A\u8CBC\u7C3F", "\u6587\u4EF6": "\u6A94\u6848", "\u4E8C\u7EF4\u7801": "QR \u78BC", "\u8F6F\u4EF6": "\u8EDF\u9AD4", "\u7F51\u7EDC": "\u7DB2\u8DEF", "\u8BBE\u7F6E": "\u8A2D\u5B9A", "\u5E94\u7528": "\u61C9\u7528\u7A0B\u5F0F", "\u52A0\u8F7D": "\u8F09\u5165", "\u7F13\u5B58": "\u5FEB\u53D6", "\u8FD0\u884C": "\u57F7\u884C", "\u65E5\u5FD7": "\u8A18\u9304", "\u6743\u9650": "\u6B0A\u9650", "\u5BFC\u5165": "\u532F\u5165", "\u5BFC\u51FA": "\u532F\u51FA", "\u542F\u52A8": "\u555F\u52D5", "\u5173\u95ED": "\u95DC\u9589", "\u7A97\u53E3": "\u8996\u7A97", "\u7CFB\u7EDF\u6258\u76D8": "\u7CFB\u7D71\u5323", "\u7BA1\u7406\u5458": "\u7CFB\u7D71\u7BA1\u7406\u54E1", "\u7528\u6237": "\u4F7F\u7528\u8005", "\u652F\u6301": "\u652F\u63F4", "\u670D\u52A1\u5668": "\u4F3A\u670D\u5668", "\u54CD\u5E94": "\u56DE\u61C9", "\u914D\u7F6E": "\u7D44\u614B", "\u5220\u9664": "\u522A\u9664", "\u9009\u9879": "\u9078\u9805", "\u5206\u7EC4": "\u7FA4\u7D44", "\u7BA1\u7406": "\u7BA1\u7406", "\u5F00\u673A": "\u958B\u6A5F", "\u7B80\u4F53\u4E2D\u6587": "\u7B80\u4F53\u4E2D\u6587", "\u7E41\u9AD4\u4E2D\u6587": "\u7E41\u9AD4\u4E2D\u6587" };
  const pairs = "\u4E07\u842C\u4E0E\u8207\u4E13\u5C08\u4E1A\u696D\u4E1C\u6771\u4E1D\u7D72\u4E24\u5169\u4E2A\u500B\u4E34\u81E8\u4E3A\u70BA\u4E3D\u9E97\u4E3E\u8209\u4E49\u7FA9\u4E4C\u70CF\u4E50\u6A02\u4E66\u66F8\u4E70\u8CB7\u4E91\u96F2\u4E9A\u4E9E\u4EA7\u7522\u4EC5\u50C5\u4ECE\u5F9E\u4ED3\u5009\u4EEC\u5011\u4F1A\u6703\u4F20\u50B3\u4F18\u512A\u4F17\u773E\u4F53\u9AD4\u4F59\u9918\u4FA7\u5074\u50A8\u5132\u513F\u5152\u5165\u5165\u5173\u95DC\u5174\u8208\u518C\u518A\u5199\u5BEB\u519B\u8ECD\u519C\u8FB2\u51B2\u885D\u51B3\u6C7A\u51B5\u6CC1\u51BB\u51CD\u51C0\u6DE8\u51C6\u6E96\u51E0\u5E7E\u51E4\u9CF3\u51ED\u6191\u51EF\u51F1\u51FB\u64CA\u5212\u5283\u5218\u5289\u5219\u5247\u521A\u525B\u521B\u5275\u5220\u522A\u522B\u5225\u5236\u88FD\u5242\u5291\u5251\u528D\u52A8\u52D5\u52A1\u52D9\u529D\u52F8\u529E\u8FA6\u52BF\u52E2\u533A\u5340\u533B\u91AB\u534E\u83EF\u534F\u5354\u5355\u55AE\u5356\u8CE3\u5360\u4F54\u5361\u5361\u5382\u5EE0\u5385\u5EF3\u5386\u6B77\u538B\u58D3\u538C\u53AD\u53BF\u7E23\u53C2\u53C3\u53CC\u96D9\u53D1\u767C\u53D8\u8B8A\u53E0\u758A\u53F6\u8449\u53F7\u865F\u53F9\u5606\u542C\u807D\u542F\u555F\u5458\u54E1\u5457\u5504\u54CD\u97FF\u56E2\u5718\u56ED\u5712\u56F4\u570D\u56FD\u570B\u56FE\u5716\u5706\u5713\u5723\u8056\u573A\u5834\u574F\u58DE\u5757\u584A\u575A\u5805\u575B\u58C7\u575D\u58E9\u58F0\u8072\u58F3\u6BBC\u5904\u8655\u5907\u5099\u590D\u8907\u591F\u5920\u5934\u982D\u5939\u593E\u593A\u596A\u594B\u596E\u5956\u734E\u5965\u5967\u5987\u5A66\u5988\u5ABD\u5B66\u5B78\u5B81\u5BE7\u5B9D\u5BF6\u5B9E\u5BE6\u5BA1\u5BE9\u5BBD\u5BEC\u5BF9\u5C0D\u5BFB\u5C0B\u5BFC\u5C0E\u5C06\u5C07\u5C14\u723E\u5C1D\u5617\u5C42\u5C64\u5C5E\u5C6C\u5C81\u6B72\u5C97\u5D17\u5C9B\u5CF6\u5D29\u5D29\u5E01\u5E63\u5E05\u5E25\u5E10\u5E33\u5E26\u5E36\u5E2E\u5E6B\u5E72\u4E7E\u5E76\u4E26\u5E7F\u5EE3\u5E84\u838A\u5E86\u6176\u5E93\u5EAB\u5E94\u61C9\u5F00\u958B\u5F02\u7570\u5F03\u68C4\u5F20\u5F35\u5F52\u6B78\u5F53\u7576\u5F55\u9304\u5F7B\u5FB9\u5F81\u5FB5\u5F84\u5F91\u5FC6\u61B6\u6001\u614B\u603B\u7E3D\u6076\u60E1\u60AC\u61F8\u60CA\u9A5A\u60EF\u6163\u620F\u6232\u6237\u6236\u6251\u64B2\u6267\u57F7\u6269\u64F4\u626B\u6383\u626C\u63DA\u6270\u64FE\u629A\u64AB\u62A2\u6436\u62A4\u8B77\u62A5\u5831\u62C5\u64D4\u62DF\u64EC\u62E6\u6514\u62E9\u64C7\u6302\u639B\u631A\u646F\u6362\u63DB\u636E\u64DA\u635F\u640D\u6447\u6416\u6444\u651D\u6446\u64FA\u654C\u6575\u6570\u6578\u65AD\u65B7\u65E0\u7121\u65F6\u6642\u663E\u986F\u6682\u66AB\u672F\u8853\u673A\u6A5F\u6742\u96DC\u6743\u6B0A\u6761\u689D\u6765\u4F86\u6768\u694A\u6781\u6975\u6784\u69CB\u6807\u6A19\u6837\u6A23\u6865\u6A4B\u68C0\u6AA2\u697C\u6A13\u6B22\u6B61\u6B7C\u6BB2\u6B8B\u6B98\u6BC1\u6BC0\u6BD5\u7562\u6C14\u6C23\u6C49\u6F22\u6C47\u532F\u6C64\u6E6F\u6C9F\u6E9D\u6CA1\u6C92\u6CAA\u6EEC\u6D01\u6F54\u6D4B\u6E2C\u6D4E\u6FDF\u6D53\u6FC3\u6D4F\u700F\u6E10\u6F38\u6E14\u6F01\u6E29\u6EAB\u6E7E\u7063\u6E7F\u6FD5\u6EE1\u6EFF\u6EE4\u6FFE\u70B9\u9EDE\u70BC\u7149\u70ED\u71B1\u7231\u611B\u7237\u723A\u7275\u727D\u72B6\u72C0\u72EC\u7368\u72ED\u72F9\u73B0\u73FE\u73AF\u74B0\u7535\u96FB\u753B\u756B\u7545\u66A2\u7597\u7642\u76D1\u76E3\u76D6\u84CB\u76D8\u76E4\u7740\u8457\u77FF\u7926\u7801\u78BC\u7840\u790E\u786E\u78BA\u788D\u7919\u793C\u79AE\u79BB\u96E2\u79CD\u7A2E\u79EF\u7A4D\u79F0\u7A31\u7A33\u7A69\u7A77\u7AAE\u7A83\u7ACA\u7ADE\u7AF6\u7B14\u7B46\u7B80\u7C21\u7C7B\u985E\u7C98\u8CBC\u7EA0\u7CFE\u7EA6\u7D04\u7EA7\u7D1A\u7EAA\u7D00\u7EAF\u7D14\u7EB3\u7D0D\u7EB5\u7E31\u7EB7\u7D1B\u7EB8\u7D19\u7EB9\u7D0B\u7EBF\u7DDA\u7EC3\u7DF4\u7EC4\u7D44\u7EC8\u7D42\u7ED3\u7D50\u7ED5\u7E5E\u7ED8\u7E6A\u7ED9\u7D66\u7EDC\u7D61\u7EDD\u7D55\u7EDF\u7D71\u7EE7\u7E7C\u7EE9\u7E3E\u7EED\u7E8C\u7EFF\u7DA0\u7F16\u7DE8\u7F18\u7DE3\u7F1D\u7E2B\u7F29\u7E2E\u7F34\u7E73\u7F51\u7DB2\u7F57\u7F85\u7F5A\u7F70\u804C\u8077\u8054\u806F\u8042\u8076\u8083\u8085\u80DC\u52DD\u80F6\u81A0\u811A\u8173\u8131\u812B\u817E\u9A30\u8230\u8266\u827A\u85DD\u8282\u7BC0\u8303\u7BC4\u82CF\u8607\u8350\u85A6\u83B7\u7372\u8425\u71DF\u84DD\u85CD\u8651\u616E\u865A\u865B\u866B\u87F2\u867D\u96D6\u8865\u88DC\u88C5\u88DD\u89C1\u898B\u89C2\u89C0\u89C4\u898F\u89C6\u8996\u89C8\u89BD\u89C9\u89BA\u89E6\u89F8\u8BA1\u8A08\u8BA4\u8A8D\u8BA8\u8A0E\u8BA9\u8B93\u8BAD\u8A13\u8BAE\u8B70\u8BAF\u8A0A\u8BB0\u8A18\u8BB2\u8B1B\u8BB8\u8A31\u8BBA\u8AD6\u8BBE\u8A2D\u8BBF\u8A2A\u8BC1\u8B49\u8BC4\u8A55\u8BC6\u8B58\u8BC9\u8A34\u8BCD\u8A5E\u8BD1\u8B6F\u8BD5\u8A66\u8BED\u8A9E\u8BEF\u8AA4\u8BF4\u8AAA\u8BF7\u8ACB\u8BFB\u8B80\u8C03\u8ABF\u8C08\u8AC7\u8C0B\u8B00\u8C22\u8B1D\u8C28\u8B39\u8C31\u8B5C\u8D1D\u8C9D\u8D1F\u8CA0\u8D22\u8CA1\u8D23\u8CAC\u8D25\u6557\u8D26\u5E33\u8D27\u8CA8\u8D28\u8CEA\u8D2D\u8CFC\u8D39\u8CBB\u8D3A\u8CC0\u8D44\u8CC7\u8D4B\u8CE6\u8D4F\u8CDE\u8D56\u8CF4\u8D5E\u8B9A\u8D62\u8D0F\u8D75\u8D99\u8D8B\u8DA8\u8DC3\u8E8D\u8DF5\u8E10\u8F66\u8ECA\u8F6C\u8F49\u8F6E\u8F2A\u8F6F\u8EDF\u8F7B\u8F15\u8F7D\u8F09\u8F83\u8F03\u8F85\u8F14\u8F86\u8F1B\u8F88\u8F29\u8F89\u8F1D\u8F91\u8F2F\u8F93\u8F38\u8FB9\u908A\u8FBE\u9054\u8FC1\u9077\u8FC7\u904E\u8FD8\u9084\u8FD9\u9019\u8FDB\u9032\u8FDC\u9060\u8FDD\u9055\u8FDE\u9023\u8FDF\u9072\u9002\u9069\u9009\u9078\u9012\u905E\u903B\u908F\u9057\u907A\u90AE\u90F5\u90BB\u9130\u90D1\u912D\u915D\u919E\u91CA\u91CB\u91CC\u88E1\u9274\u9451\u9488\u91DD\u949F\u9418\u94A2\u92FC\u94A5\u9470\u94A9\u9264\u94B1\u9322\u94C1\u9435\u94C3\u9234\u94C5\u925B\u94ED\u9298\u94F6\u9280\u94FE\u93C8\u9501\u9396\u9505\u934B\u953B\u935B\u952E\u9375\u9519\u932F\u955C\u93E1\u957F\u9577\u95E8\u9580\u95EA\u9583\u95ED\u9589\u95EE\u554F\u95F4\u9593\u95FB\u805E\u9608\u95BE\u961F\u968A\u9633\u967D\u9634\u9670\u9635\u9663\u9636\u968E\u9645\u969B\u9646\u9678\u9648\u9673\u9669\u96AA\u968F\u96A8\u9690\u96B1\u96BE\u96E3\u96FE\u9727\u9759\u975C\u9875\u9801\u9876\u9802\u9879\u9805\u987A\u9806\u987B\u9808\u987E\u9867\u987F\u9813\u9884\u9810\u9886\u9818\u9891\u983B\u9898\u984C\u989D\u984D\u989C\u984F\u98CE\u98A8\u98D8\u98C4\u98DE\u98DB\u996D\u98EF\u997C\u9905\u996E\u98F2\u9A71\u9A45\u9A8C\u9A57\u9AA4\u9A5F\u9AEE\u9AEE\u9C7C\u9B5A\u9E1F\u9CE5\u9EC4\u9EC3\u9F50\u9F4A\u9F7F\u9F52\u9F99\u9F8D";
  const chars = {};
  for (let i = 0; i < pairs.length; i += 2) chars[pairs[i]] = pairs[i + 1];
  const langs = ["zh-CN", "zh-TW", "en"];
  let language = "zh-CN", observer, queued = false;
  const originals = /* @__PURE__ */ new WeakMap();
  const patterns = /* @__PURE__ */ new WeakMap();
  function replace(text, map) {
    let pattern = patterns.get(map);
    if (!pattern) {
      const keys = Object.keys(map).sort((a, b) => b.length - a.length);
      pattern = new RegExp(keys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g");
      patterns.set(map, pattern);
    }
    return text.replace(pattern, (k) => map[k]);
  }
  function translate(text, lang = language) {
    if (lang === "en") return replace(text, en);
    if (lang === "zh-TW") return replace(text, twWords).replace(/[\u4e00-\u9fff]/g, (c) => chars[c] || c);
    return text;
  }
  const excluded = "script,style,textarea,input,[data-user-text],.node-name,.node-heading,.group-title,.ge-name,.ge-group-open strong,.gt-node span,.picker-name,.share-node-name,.node-current strong,.app-name,.app-icon,.app-letter,.logs,.log,.status-field:nth-child(2) strong";
  function source(node, key, current) {
    let record = originals.get(node);
    if (!record) {
      record = {};
      originals.set(node, record);
    }
    const prev = record[key];
    if (prev && prev.last === current) return prev.original;
    record[key] = { original: current, last: current };
    return current;
  }
  function apply() {
    if (typeof document === "undefined") return;
    observer == null ? void 0 : observer.disconnect();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while (node = walker.nextNode()) {
      if (!node.parentElement || node.parentElement.closest(excluded)) continue;
      const option = node.parentElement.closest("option");
      if (option && option.value && !["auto", "system", "light", "dark", "smart", "global", "direct", "proxy", "reject", "default", "zh-CN", "zh-TW", "en", "mihomo", "xray"].includes(option.value)) continue;
      const current = node.nodeValue, original = source(node, "text", current), next = translate(original);
      if (next !== current) node.nodeValue = next;
      originals.get(node).text.last = next;
    }
    document.querySelectorAll("[placeholder],[aria-label],[title]").forEach((el) => {
      if (el.closest(excluded.replace("textarea,input,", ""))) return;
      for (const key of ["placeholder", "aria-label", "title"]) if (el.hasAttribute(key)) {
        const current = el.getAttribute(key), original = source(el, key, current), next = translate(original);
        if (current !== next) el.setAttribute(key, next);
        originals.get(el)[key].last = next;
      }
    });
    document.documentElement.lang = language;
    observer == null ? void 0 : observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "aria-label", "title"] });
  }
  function schedule() {
    if (queued) return;
    queued = true;
    Promise.resolve().then(() => {
      queued = false;
      apply();
    });
  }
  function set(lang) {
    language = langs.includes(lang) ? lang : "zh-CN";
    schedule();
  }
  if (typeof document !== "undefined") {
    observer = new MutationObserver(schedule);
    if (document.body) observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  const api = { translate, set, apply, languages: langs };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ZyxI18n = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
