const net=require('node:net'),{domainToASCII}=require('node:url');
function normalizeLanding(input={},previous={}){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('落地代理配置无效');
 const enabled=input.enabled===true,type=input.type||'socks5';
 if(typeof input.enabled!=='boolean'||!['socks5','http'].includes(type))throw Error('请选择 SOCKS5 或 HTTP 落地代理');
 let server=String(input.server||'').trim().replace(/^\[([^\]]+)\]$/,'$1'),port=Number(input.port||0);
 const username=String(input.username||''),password=input.keepPassword===true&&!input.password?String(previous?.password||''):String(input.password||'');
 if(/[\r\n\0]/.test(username+password)||username.length>512||password.length>512)throw Error('落地代理账号或密码格式无效');
 if(type==='socks5'&&(Buffer.byteLength(username)>255||Buffer.byteLength(password)>255))throw Error('SOCKS5 账号和密码最多各 255 字节');
 if(password&&!username)throw Error('填写密码时请同时填写用户名');
 if(!enabled&&!server&&!port)return {enabled:false,type,server:'',port:0,username,password};
 if(!server||/[\s/@?#\\]/.test(server))throw Error('请输入代理 IP 或域名，不要包含协议和端口');
 if(!net.isIP(server)){server=domainToASCII(server);if(!server||server.length>253||!server.split('.').every(s=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(s)))throw Error('落地代理地址无效');}
 if(!Number.isInteger(port)||port<1||port>65535)throw Error('落地代理端口须为 1～65535 的整数');
 return {enabled,type,server,port,username,password};
}
function publicLanding(value){if(!value)return {enabled:false,type:'socks5',server:'',port:0,username:'',hasPassword:false};const {password,...safe}=value;return {...safe,hasPassword:!!password};}
function mihomoLanding(value,name,upstream){const v=normalizeLanding(value);return {name,type:v.type,server:v.server,port:v.port,...(v.username?{username:v.username,password:v.password}:{}),...(v.type==='socks5'?{udp:true}:{}),'dialer-proxy':upstream};}
module.exports={normalizeLanding,publicLanding,mihomoLanding};
