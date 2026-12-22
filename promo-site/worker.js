export default {
 async fetch(req,env){
 const u=new URL(req.url)
 if(!u.pathname.startsWith('/api/'))return env.ASSETS.fetch(req)
 const reply=(obj,status=200,extra={})=>Response.json(obj,{status,headers:{'Cache-Control':'no-store',...extra}})
 const sky=u.pathname==='/api/skyport-comments'
 const table=sky?'sky_comments':'comments'
 if(!sky&&u.pathname!='/api/comments')return reply({},404)
 const key=req.headers.get('Cookie')?.match(/(?:^|;\s*)fcid=([a-f0-9-]{36})(?:;|$)/)?.[1]||crypto.randomUUID()
 const owner=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key)))).join('-')
 if(req.method==='GET'){
 const list=await env.DB.prepare(`SELECT id,nick,body,created,owner=? AS mine FROM ${table} ORDER BY id DESC LIMIT 60`).bind(owner).all()
 return reply(list.results)
 }
 if(!['POST','DELETE'].includes(req.method)||req.headers.get('Origin')!==u.origin||req.headers.get('Content-Type')!=='application/json')return reply({},403)
 if(!await env.LIMIT.limit({key:req.headers.get('CF-Connecting-IP')||'anon'}).then(r=>r.success))return reply({error:'操作太快，请稍后重试'},429)
 if(Number(req.headers.get('Content-Length')||9999)>2500)return reply({},413)
 const obj=await req.json().catch(()=>null)
 if(req.method==='DELETE'){
 if(!Number.isSafeInteger(obj?.id))return reply({},400)
 const r=await env.DB.prepare(`DELETE FROM ${table} WHERE owner=? AND id=?`).bind(owner,obj.id).run()
 return reply({ok:!!r.meta.changes},r.meta.changes?200:403)
 }
 const nick=String(obj?.nick??'').trim()||(sky?'匿名飞行员':'匿名指挥官'),body=String(obj?.body??'').trim()
 if(!body||nick.length>16||body.length>240||/https?:|www\.|[<>\u202e]/i.test(nick+body))return reply({error:'请输入纯文字，勿含链接或尖括号。'},400)
 await env.DB.prepare(`INSERT INTO ${table}(nick,body,created,owner) VALUES(?,?,?,?)`).bind(nick,body,Date.now(),owner).run()
 return reply({ok:true},201,{'Set-Cookie':'fcid='+key+'; Path=/api; Secure; HttpOnly; SameSite=Strict; Max-Age=31536000'})
 }
}
