"""Exercise the packaged WebView UI with a deterministic Native bridge and no real profiles."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT / "assets/web/index.html").as_uri()
FIXTURE = """
const runtime={status:'connected',engine:'Mihomo',delaySession:5,delayNodeId:'a',delay:2196,delayAt:0,up:0,down:0,upload:0,download:0,logs:[]};
const nodes=['a','b','c'].map((id,i)=>({id,name:['东京 · 光速专线','新加坡 · 星海','香港 · 云端'][i],type:'vless',source:'Source',preference:'auto',mihomo:true,xray:true,groupId:'g',lastDelay:2000+i,lastDelayAt:Date.now()}));
window.fixture={nodes,groups:[{id:'g',name:'常用节点',count:3,kind:'custom'}],expandedGroups:['g'],subscriptions:[],rules:[],apps:[],selected:'a',version:'0.1.20',dark:true,runtime,settings:{mode:'smart',language:'zh-CN'}};
window.measured=38;window.hold=false;window.attempts=0;
window.pushFixture=()=>window.receiveState(JSON.parse(JSON.stringify(fixture)));
window.Native={post(text){
 const {action,id,payload}=JSON.parse(text);
 let value=action==='apps'?fixture.apps:fixture;
 if(action==='testNode'){
  window.attempts++;
  const sampled=window.measured;
  const finish=()=>window.receiveReply({id,ok:!!sampled,value:{delay:sampled,measuredAt:Date.now()},error:'timeout'});
  if(window.hold){window.late=finish;return;}
  return setTimeout(finish,65);
 }
 if(action==='groupExpansion')fixture.expandedGroups=payload.ids;
 if(action==='select'){fixture.selected=runtime.delayNodeId=payload.id;runtime.delaySession++;runtime.delayAt=0;}
 if(action==='reorderNode')window.moved=payload.direction;
 setTimeout(()=>{window.receiveReply({id,ok:true,value:JSON.parse(JSON.stringify(value))});if(action!=='state')pushFixture()},5);
}};
"""
with sync_playwright() as engine:
    browser=engine.chromium.launch(channel='chrome',headless=True)
    p=browser.new_page(viewport={'width':390,'height':816},has_touch=True)
    errors=[]
    p.on("pageerror",lambda err:errors.append(str(err)))
    p.add_init_script(FIXTURE)
    p.set_default_timeout(3500)
    p.goto(URL)
    at=p.locator
    def tap(selector):
        at(selector).first.click()
    def dismiss():
        tap('#close')
        expect(at('#modal')).not_to_be_visible()
    badge=at('.mobile-measure .badge')
    expect(badge).to_have_text("38 ms")
    assert ':' in at('.mobile-measure').inner_text()
    tap('.node-current')
    expect(at('.node-picker-item.selected .picker-delay')).to_have_text('38 ms')
    p.evaluate('window.measured=79')
    tap('[data-action=ntPickerDelay][data-id=a]')
    expect(at('.node-picker-item.selected .picker-delay')).to_have_text('79 ms')
    dismiss()
    expect(badge).to_have_text('79 ms')
    p.evaluate('window.measured=0')
    tap('.mobile-measure')
    expect(badge).to_have_text('失败')
    p.evaluate('window.measured=2123;window.hold=true')
    tap('.mobile-measure')
    expect(badge).to_have_text('测试中…')
    p.evaluate("""()=>{window.hold=false;window.measured=55;fixture.selected='b';
       fixture.runtime.delayNodeId='b';fixture.runtime.delaySession++;pushFixture();late()}""")
    expect(badge).to_have_text('55 ms')
    p.evaluate("""()=>{fixture.runtime.status='stopped';fixture.runtime.delayNodeId='';fixture.runtime.delaySession++;
       fixture.nodes[1].lastDelayAt=Date.now()-1000;pushFixture()}""")
    expect(badge).to_have_text('—')
    print('Live measurement, refresh, error, switch, stale reply and expiry passed')
    tap('[data-page=nodes]')
    expect(at('.page-count')).to_have_text('3')
    expect(at('.node-selectable')).to_have_count(3)
    expect(at('[data-node-drag]')).to_have_count(3)
    p.evaluate('fixture.nodes[0].lastDelayAt=Date.now()-250000;pushFixture()')
    expect(at('[data-node-id=a] .picker-delay')).to_have_text('未测试')
    tap('[data-node-id=b] .node-speed')
    expect(at('[data-node-id=b] .picker-delay')).to_have_text('55 ms')
    tap('[data-node-id=b] .node-more')
    expect(at('#modal [data-action=ntDelay]')).to_have_count(0)
    expect(at('[data-action=geRename]')).to_be_visible()
    expect(at('[data-action=geEdit]')).to_be_visible()
    expect(at('[data-action=shareNode]:visible')).to_have_count(1)
    tap('[data-action=nodeOrder]')
    tap('[data-node-order=top]')
    p.wait_for_function("window.moved==='top'")
    expect(at('#modal')).not_to_be_visible()
    tap('[data-action=groupTools]')
    expect(at('[data-action=ntGroupDelay]')).to_be_visible()
    dismiss()
    tap('.node-group-toggle')
    expect(at('.node-group-body')).not_to_be_visible()
    tap('.node-group-toggle')
    expect(at('.node-group-body')).to_be_visible()
    tap('[data-action=nodeTools]')
    tap('[data-action=batchStart]')
    expect(at('[data-batch-node]')).to_have_count(3)
    tap('[data-batch=all]')
    expect(at('[data-batch=move]')).to_be_enabled()
    tap('[data-batch=cancel]')
    print('Groups, reorder, test control and bulk selection passed')
    tap('[data-page=apps]')
    tap('#header-add')
    expect(at('#batch-apps')).to_be_visible()
    dismiss()
    tap('[data-action=goRules]')
    tap('#header-add')
    expect(at('#batch-sites')).to_be_visible()
    dismiss()
    tap('[data-page=settings]')
    expect(at('#content')).to_contain_text('0.1.20')
    p.emulate_media(reduced_motion='reduce')
    tap('[data-page=home]')
    tap('.node-current')
    assert p.evaluate("document.querySelector('#modal').getAnimations().length===0")
    dismiss()
    print('App/site dialog, packaged version display, reduced motion passed')
    expect(at('#header-add')).to_be_hidden()
    expect(at('.glass-link-card, .first-import')).to_have_count(0)
    expect(at('#content [data-action=mode]')).to_have_count(3)
    tap('#nav [data-page=settings]')
    expect(at('#header-add')).to_be_hidden()
    expect(at('#content [data-action=mode],#content [data-action=goRules]')).to_have_count(0)
    tap('[data-action=goLogs]')
    p.evaluate('window.goBack()')
    expect(at('#local-port-form')).to_be_visible()
    p.evaluate("()=>{fixture.nodes=[];fixture.groups=[];fixture.selected='';fixture.runtime={status:'stopped',logs:[]};pushFixture()}")
    tap('#nav [data-page=home]')
    expect(at('.node-current,.mobile-measure')).to_have_count(0)
    expect(at('.first-import')).to_have_count(1)
    tap('.first-import')
    expect(at('#import-form [data-action=scanQr]')).to_be_visible()
    dismiss()
    tap('#nav [data-page=nodes]')
    expect(at('.page-count')).to_have_text("0")
    tap('[data-action=manageGroups]')
    expect(at('[data-action=newGroup]')).to_be_visible()
    dismiss()
    tap('#header-add')
    expect(at('#import-form')).to_be_visible()
    dismiss()
    tap('#nav [data-page=subscriptions]')
    expect(at('.page-count')).to_have_text("0")
    expect(at('#content [data-action=addSubscription]')).to_have_count(0)
    tap('#header-add')
    expect(at('#subscription-form')).to_be_visible()
    dismiss()
    for lang, first in [('zh-CN','导入首个节点'),('en','Import your first node'),('zh-TW','匯入第一個節點')]:
        p.evaluate("(lang)=>{fixture.settings.language=lang;pushFixture()}",lang)
        tap('#nav [data-page=home]')
        expect(at('.first-import')).to_have_text(first)
        tap('#nav [data-page=apps]')
        expect(at('.route-tabs button:visible')).to_have_count(2)
        tap('#header-add')
        expect(at('#batch-apps')).to_be_visible()
        dismiss()
        tap('.route-tabs [data-action=goRules]')
        tap('#header-add')
        expect(at('#batch-sites')).to_be_visible()
        dismiss()
        tap('#nav [data-page=settings]')
        expect(at('#content')).to_contain_text('0.1.20')
        expect(at('#header-add')).to_be_hidden()
        assert p.evaluate("document.querySelector('#page-viewport').scrollWidth<=innerWidth")
    print('Compact navigation, empty onboarding, single add controls and three languages passed')
    assert not errors, errors
    browser.close()
