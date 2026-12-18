import { createServer } from 'node:http'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const files = new Map(['index.html','app.js','actions.js','data.js','model.js','style.css','privacy.html','icon.svg'].map(name => [
  '/' + name, [readFileSync(new URL('./public/' + name, import.meta.url)), {
    js: 'text/javascript', css: 'text/css', html: 'text/html', svg: 'image/svg+xml'
  }[name.split('.').at(-1)]]
]))
const nonce = () => randomBytes(32).toString('hex')
const cookie = (req,key) => (req.headers.cookie||'').split(/;\s*/).find(c=>c.startsWith(key+'='))?.slice(key.length+1)
const match = (value,expected) => typeof value==='string' && /^[a-f0-9]{64}$/.test(value) &&
  timingSafeEqual(Buffer.from(value), Buffer.from(expected))

// Drop free text, comments, user identifiers, images, and all non-set details.
function project(w) {
  return {
    id:w.id, start_time:w.start_time,
    exercises:w.exercises.map(e=>({
      exercise_template_id:e.exercise_template_id, title:e.title, index:e.index,
      sets:e.sets.map(({type,reps,weight_kg})=>({type,reps,weight_kg}))
    }))
  }
}

export function application(config=process.env, upstream=fetch, now=Date.now) {
  const base=new URL(config.APP_ORIGIN||'http://localhost:3000')
  const {origin}=base
  if (origin+'/'!==base.href || base.username || base.password ||
      (base.protocol!=='https:' && !(base.protocol==='http:' && ['localhost','127.0.0.1'].includes(base.hostname)))) {
    throw Error('Set APP_ORIGIN to an HTTPS origin, or HTTP on localhost.')
  }
  const enabled=Boolean(config.HEVY_CLIENT_ID&&config.HEVY_CLIENT_SECRET)
  const sessions=new Map(), flows=new Map()
  const secure=base.protocol==='https:'?'; Secure':''
  const prefix=secure?'__Host-ns-':'ns-'
  const bake=(key,value,age)=>prefix+key+'='+value+'; Max-Age='+age+'; Path=/; HttpOnly; SameSite=Lax'+secure
  function clean(){
    for(const store of [flows,sessions])for(const [id,s] of store)if(s.expires<=now())store.delete(id)
  }
  const timer=setInterval(clean,30000)
  timer.unref()
  const server=createServer(async(req,res)=>{
    res.setHeader('Cache-Control','private, no-store')
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self' https://hevy.com")
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Referrer-Policy','same-origin')
    res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()')
    const json=(status,payload)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(payload))}
    const redirect=location=>{res.writeHead(303,{Location:location});res.end()}
    try{
      if(req.headers.host!==base.host)return json(400,{status:'wrong_host'})
      const u=new URL(req.url,origin), path=u.pathname
      if(u.origin!==origin)return json(400,{status:'wrong_origin'})
      const asset=files.get(path==='/'?'/index.html':path)
      if(req.method==='GET'&&asset){
        res.writeHead(200,{'Content-Type':asset[1]+'; charset=utf-8'})
        return res.end(asset[0])
      }
      clean()
      const sid=cookie(req,prefix+'sid'), session=sessions.get(sid)
      if(path==='/oauth/callback'&&req.method==='GET'){
        const f=cookie(req,prefix+'flow'), flow=flows.get(f)
        if(!flow||!match(u.searchParams.get('state'),flow.state))return redirect('/?auth=invalid')
        flows.delete(f)
        res.setHeader('Set-Cookie',bake('flow','',0))
        if(u.searchParams.has('error'))return redirect('/?auth=declined')
        const code=u.searchParams.get('code')
        if(!code || code.length>4096)return redirect('/?auth=invalid')
        const response=await upstream('https://hevy.com/api/token',{
          method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
          body:new URLSearchParams({grant_type:'authorization_code',code,client_id:config.HEVY_CLIENT_ID,client_secret:config.HEVY_CLIENT_SECRET})
        })
        if(!response.ok)return redirect('/?auth=failed')
        const token=await response.json()
        if(typeof token.access_token!=='string'||!token.access_token)return redirect('/?auth=failed')
        const lifetime=Math.min(3600,Math.floor(Number(token.expires_in)||3600))-10
        if(lifetime<=0)return redirect('/?auth=failed')
        if(sid)sessions.delete(sid)
        const key=nonce()
        sessions.set(key,{access:token.access_token,expires:now()+lifetime*1000,active:0,backoff:0})
        res.setHeader('Set-Cookie',[bake('flow','',0),bake('sid',key,lifetime)])
        return redirect('/')
      }
      if(req.method!=='POST'||req.headers.origin!==origin)return json(403,{status:'forbidden'})
      if(path==='/oauth/start'){
        if(!enabled)return redirect('/?auth=setup')
        if(flows.size>=1000||sessions.size>=1000)return redirect('/?auth=busy')
        const state=nonce(),flow=nonce()
        flows.set(flow,{state,expires:now()+600000})
        res.setHeader('Set-Cookie',bake('flow',flow,600))
        const url=new URL('https://hevy.com/oauth/authorize')
        url.search=new URLSearchParams({client_id:config.HEVY_CLIENT_ID,redirect_uri:origin+'/oauth/callback',state})
        return redirect(url.href)
      }
      if(path==='/api/session')return json(200,{enabled,connected:!!session,expires:session?.expires})
      if(path==='/api/disconnect'){
        sessions.delete(sid)
        flows.delete(cookie(req,prefix+'flow'))
        res.setHeader('Set-Cookie',[bake('sid','',0),bake('flow','',0)])
        return json(200,{status:'cleared'})
      }
      if(path!=='/api/workouts')return json(404,{status:'not_found'})
      if(!session)return json(401,{status:'expired'})
      let raw=''
      for await(const chunk of req){raw+=chunk;if(raw.length>128)return json(413,{status:'too_large'})}
      let page
      try{page=JSON.parse(raw).page}catch{}
      if(!Number.isSafeInteger(page)||page<1||page>1000)return json(400,{status:'invalid_page'})
      if(session.active>=2||session.backoff>now())return json(429,{status:'rate_limited',retryAfterMs:Math.max(1000,session.backoff-now())})
      session.active++
      try{
        const resp=await upstream('https://api.hevyapp.com/v1/workouts?page='+page+'&pageSize=10',{
          headers:{Authorization:'Bearer '+session.access},redirect:'manual',signal:AbortSignal.timeout(25000)
        })
        if([401,403].includes(resp.status)||!sessions.has(sid)||session.expires<=now()){
          sessions.delete(sid)
          return json(401,{status:'expired'})
        }
        if(resp.status===429){
          const r=resp.headers.get('Retry-After')
          const retryAfterMs=Math.max(1000,Number(r)*1000||Date.parse(r)-now()||30000)
          session.backoff=now()+retryAfterMs
          return json(429,{status:'rate_limited',retryAfterMs})
        }
        if(!resp.ok)return json(502,{status:'unavailable'})
        const payload=await resp.json()
        if(!Array.isArray(payload.workouts)||!Number.isInteger(payload.page_count)||payload.page!==page)throw Error()
        return json(200,{status:'success',page,page_count:payload.page_count,workouts:payload.workouts.map(project)})
      }finally{session.active--}
    }catch{
      if(!res.headersSent && req.url?.startsWith('/oauth/callback'))return redirect('/?auth=failed')
      if(!res.headersSent)return json(502,{status:'unavailable'})
      res.end()
    }
  })
  server.on('close',()=>{clearInterval(timer);sessions.clear();flows.clear()})
  return server
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const port=Number(process.env.PORT||3000)
  const origin=process.env.APP_ORIGIN||'http://localhost:'+port
  const host=process.env.HOST||'127.0.0.1'
  application({...process.env,APP_ORIGIN:origin}).listen(port,host,()=>console.log('Next Set • '+origin))
}
