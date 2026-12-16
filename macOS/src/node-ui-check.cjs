// Opt-in integration check for the selected node. Only retain measurements and error categories.
async function nodeCheck(win,context) {
  const read = fn=>win.webContents.executeJavaScript('('+fn.toString()+')()')
  const wait = async fn=>{
    for(let i=0;i<300;i++){
      const value=await read(fn)
      if(value)return value
      await new Promise(r=>setTimeout(r,200))
    }
    throw Error('UI timeout')
  }
  await wait(()=>document.querySelector('[data-page="nodes"]')!=null)
  await read(()=>document.querySelector('[data-page="nodes"]').click())
  await wait(()=>document.querySelector('.nt-tools')!=null)
  const report={context}
  for (const action of ['ntDelay','ntSpeed']) {
    const started=Date.now()
    const selector=JSON.stringify(action)
    const ok=await win.webContents.executeJavaScript(`(()=>{
      const button=Array.from(document.querySelectorAll('[data-action="'+${selector}+'"]')).find(el=>el.dataset.id===S.selected)
      if(!button||button.disabled)return false
      button.click()
      return true
    })()`)
    if(!ok)throw Error('Missing selected node button')
    await wait(()=>!document.querySelector('[data-action="ntAllDelay"]')?.disabled)
    const values=await read(()=>{
      const row=Array.from(document.querySelectorAll('tr')).find(row=>row.querySelector('[data-action="ntDelay"]')?.dataset.id===S.selected)
      return Array.from(row?.querySelectorAll('.nt-results span')||[],x=>({text:x.textContent,samples:x.title.match(/\d+ \/ \d+ ms/)?.[0],failed:x.classList.contains('nt-failed')||/失败|失敗|failed/i.test(x.textContent),error:(x.title.match(/超时|失败|未响应|接口响应 \d+|ECONNRESET|TLS|证书|无效|处理中|不存在|配置校验|进行中|Cannot read|undefined|not a function|not defined|请求无效|ENOENT|EACCES|端口|服务响应 \d+/gi)||[]).join(' ')}))
    })
    report[action]={ms:Date.now()-started,...values[action==='ntDelay'?0:1]}
    await require('fs/promises').writeFile(require('path').join(require('electron').app.getPath('userData'),'node-check.json'),JSON.stringify(report),{mode:0o600})
  }
}
module.exports=nodeCheck
