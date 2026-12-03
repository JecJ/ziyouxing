function clean(text){return String(text||'').replace(/[\r\n\u0000-\u001f]/g,' ').replace(/\.(ya?ml|json|txt)$/i,'').trim().slice(0,80);}
function suggestedName(headers,url){
  let title=headers.get('profile-title')||headers.get('subscription-title')||'';
  if(/^base64:/i.test(title)){try{title=Buffer.from(title.slice(7),'base64').toString('utf8');}catch{title='';}}
  try{if(title.includes('%'))title=decodeURIComponent(title);}catch{}
  title=clean(title);if(title)return {name:title,recognized:true};
  const disposition=headers.get('content-disposition')||'';
  let file=(disposition.match(/filename\*\s*=\s*UTF-8''([^;]+)/i)||[])[1]||(disposition.match(/filename\s*=\s*"([^"]+)"/i)||[])[1]||(disposition.match(/filename\s*=\s*([^;]+)/i)||[])[1];
  if(file){try{file=decodeURIComponent(file);}catch{}file=clean(file);if(file&&!/^(config|clash|subscription|sub|download|profile)$/i.test(file))return {name:file,recognized:true};}
  const u=new URL(url);const name=clean(u.searchParams.get('name')||u.searchParams.get('remarks')||'');return {name:name||u.hostname,recognized:!!name};
}
module.exports={suggestedName};
