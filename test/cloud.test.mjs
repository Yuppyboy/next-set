import assert from 'node:assert/strict'
import test from 'node:test'
import {randomBytes} from 'node:crypto'
import {route} from '../cloud/worker.mjs'
const base='https://sample.example'
const env={APP_ORIGIN:base,HEVY_CLIENT_ID:'example',HEVY_CLIENT_SECRET:'test-only',SESSION_KEY:randomBytes(32).toString('base64')}
const post=(path,cookie='',body={},origin=base)=>new Request(base+path,{method:'POST',headers:{cookie,origin},body:JSON.stringify(body)})
test('hosted OAuth is disabled without configuration and rejects cross-origin calls',async()=>{
 const r=await route(post('/api/session'),{},{})
 assert.equal((await r.json()).enabled,false)
 assert.equal((await route(post('/oauth/start','','','https://other.example'),env,{})).status,403)
})
test('hosted sign-in, authorization, session, minimized workout data and sign-out',async()=>{
 const response=await route(post('/oauth/start'),env,{})
 assert.equal(response.headers.get('referrer-policy'),'same-origin')
 const cookie=response.headers.get('set-cookie').split(';')[0]
 const url=new URL(response.headers.get('location'))
 assert.equal(url.searchParams.get('redirect_uri'),base+'/oauth/callback')
 const callback=new Request(base+'/oauth/callback?code=demo&state='+url.searchParams.get('state'),{headers:{cookie}})
 const result=await route(callback,env,{},async(url,opts)=>{
  assert.equal(url,'https://hevy.com/api/token')
  assert.equal(opts.redirect,'manual')
  assert.equal(opts.body.get('code'),'demo')
  return Response.json({access_token:'mockupstream',expires_in:3600})
 })
 const set=result.headers.getSetCookie().find(k=>k.startsWith('__Host-ns-session='))
 assert.match(set,/Secure; HttpOnly/);assert.ok(!set.includes('mockupstream'))
 const session=set.split(';')[0]
 assert.equal((await (await route(post('/api/session',session),env,{})).json()).connected,true)
 const workouts=await route(post('/api/workouts',session,{page:1}),env,{},async(url,opts)=>{
  assert.equal(opts.redirect,'manual')
  assert.equal(opts.headers.Authorization,'Bearer mockupstream')
  return Response.json({page:1,page_count:1,workouts:[{id:'example',start_time:'2026-01-01',notes:'omit-me',exercises:[]}]})
 })
 assert.equal(workouts.status,200)
 assert.ok(!(await workouts.text()).includes('omit-me'))
 const quit=await route(post('/api/disconnect',session),env,{})
 assert.match(quit.headers.get('set-cookie'),/Max-Age=0/)
})
test('no authorization code is sent on a state mismatch or consent rejection',async()=>{
 const start=await route(post('/oauth/start'),env,{})
 const cookie=start.headers.get('set-cookie').split(';')[0]
 const state=new URL(start.headers.get('location')).searchParams.get('state')
 let sent=0
 for(const q of ['code=example&state=no','error=access_denied&state='+state]){
  const r=await route(new Request(base+'/oauth/callback?'+q,{headers:{cookie}}),env,{},async()=>{sent++})
  assert.ok(!r.headers.get('set-cookie')?.includes('__Host-ns-session='))
  if(q.startsWith('error'))assert.equal(r.headers.get('location'),'/?auth=declined')
 }
 assert.equal(sent,0)
})
