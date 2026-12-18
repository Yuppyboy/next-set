import test from 'node:test'
import assert from 'node:assert/strict'
import {application} from '../server.mjs'

async function setup(t){
 let clock=0, calls=0, status=200
 const upstream=async(url,options)=>{
  calls++
  if(url==='https://hevy.com/api/token'){
   assert.equal(options.body.get('grant_type'),'authorization_code')
   assert.equal(options.body.get('client_secret'),'fixture-secret')
   return Response.json({access_token:'fixture-access',refresh_token:'fixture-refresh',expires_in:3600})
  }
  assert.equal(url,'https://api.hevyapp.com/v1/workouts?page=1&pageSize=10')
  assert.equal(options.headers.Authorization,'Bearer fixture-access')
  if(status!==200)return new Response('',{status,headers:{'Retry-After':'7'}})
  return Response.json({page:1,page_count:1,workouts:[{id:'sample',start_time:'2026-12-11',description:'private note',exercises:[{title:'Squat',notes:'private note',sets:[{reps:8,weight_kg:100,type:'normal'}]}]}]})
 }
 // Exercise the real HTTP routes using a local host and port.
 const config={APP_ORIGIN:'http://127.0.0.1',HEVY_CLIENT_ID:'fixture-id',HEVY_CLIENT_SECRET:'fixture-secret'}
 const local=application(config,upstream,()=>clock)
 await new Promise(resolve=>local.listen(0,'127.0.0.1',resolve))
 t.after(()=>{local.closeAllConnections();local.close()})
 const {request}=await import('node:http')
 const call=(path,cookie='',body,source=config.APP_ORIGIN)=>new Promise((resolve,reject)=>{
  const r=request({host:'127.0.0.1',port:local.address().port,path,method:body===undefined?'GET':'POST',headers:{Host:'127.0.0.1',origin:source,cookie,'Content-Type':'application/json'}},res=>{
   let str='';res.on('data',c=>str+=c);res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:str}))
  });r.on('error',reject);r.end(JSON.stringify(body))
 })
 async function start(){
  const a=await call('/oauth/start','',{})
  assert.equal(a.headers['referrer-policy'],'same-origin')
  const url=new URL(a.headers.location)
  assert.equal(url.origin,'https://hevy.com')
  assert.equal(url.searchParams.get('redirect_uri'),config.APP_ORIGIN+'/oauth/callback')
  assert.ok(!url.href.includes('fixture-secret'))
  return {path:'/oauth/callback?code=sample&state='+url.searchParams.get('state'),cookie:a.headers['set-cookie'][0].split(';')[0]}
 }
 async function login(){
  const a=await start(),r=await call(a.path,a.cookie)
  assert.equal(r.headers.location,'/')
  const entry=r.headers['set-cookie'][1]
  assert.match(entry,/HttpOnly/);assert.match(entry,/SameSite=Lax/)
  assert.ok(!entry.includes('fixture-access'))
  return entry.split(';')[0]
 }
 return {start,login,call,calls:()=>calls,advance:ms=>clock+=ms,respond:s=>status=s}
}
test('reject wrong state, cross-session, replay and late callback',async t=>{
 const a=await setup(t),f=await a.start(),g=await a.start()
 assert.equal((await a.call(f.path,g.cookie)).headers.location,'/?auth=invalid')
 assert.equal(a.calls(),0)
 assert.equal((await a.call(f.path,f.cookie)).headers.location,'/')
 assert.equal((await a.call(f.path,f.cookie)).headers.location,'/?auth=invalid')
 a.advance(601000)
 assert.equal((await a.call(g.path,g.cookie)).headers.location,'/?auth=invalid')
 assert.equal(a.calls(),1)
})
test('deny consent, reject cross-origin POST and invalid page',async t=>{
 const a=await setup(t),f=await a.start()
 assert.equal((await a.call(f.path.replace('code=sample','error=access_denied'),f.cookie)).headers.location,'/?auth=declined')
 assert.equal(a.calls(),0)
 assert.equal((await a.call('/oauth/start','',{},'https://unrelated.example')).status,403)
 const sid=await a.login()
 assert.equal((await a.call('/api/workouts',sid,{page:0})).status,400)
})
test('workout projection, cache policy, session isolation and logout',async t=>{
 const a=await setup(t),s=await a.login(),second=await a.login()
 const page=()=>a.call('/api/workouts',s,{page:1})
 const r=await page()
 assert.equal(r.status,200)
 assert.equal(JSON.parse(r.body).workouts[0].exercises[0].sets[0].reps,8)
 assert.doesNotMatch(r.body,/private note|fixture-/)
 assert.match(r.headers['cache-control'],/no-store/)
 await a.call('/api/disconnect',s,{})
 assert.equal((await page()).status,401)
 assert.equal((await a.call('/api/workouts',second,{page:1})).status,200)
 a.advance(3600000)
 assert.equal((await a.call('/api/workouts',second,{page:1})).status,401)
})
test('honor rate limits and clear refused authorization', async t=>{
 const a=await setup(t),s=await a.login()
 const page=()=>a.call('/api/workouts',s,{page:1})
 a.respond(429)
 assert.equal(JSON.parse((await page()).body).retryAfterMs,7000)
 await page();assert.equal(a.calls(),2)
 a.advance(7100);a.respond(401)
 assert.equal((await page()).status,401)
 assert.equal(JSON.parse((await a.call('/api/session',s,{})).body).connected,false)
})
