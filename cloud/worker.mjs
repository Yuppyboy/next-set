// Stateless HTTPS deployment. Only temporary, authenticated cookies cross requests.
// No account data, workout responses or credentials are written to a database.
const enc = new TextEncoder()
const dec = new TextDecoder()
const as64 = arr => btoa(String.fromCharCode(...arr))
const un64 = str => Uint8Array.from(atob(str), ch => ch.charCodeAt(0))
const asCookie = (key, value, age) =>
  '__Host-ns-' + key + '=' + value + '; Path=/; SameSite=Lax; Secure; HttpOnly; Max-Age=' + age

async function cookieKey(env) {
  return crypto.subtle.importKey('raw', un64(env.SESSION_KEY), 'AES-GCM', false, ['encrypt', 'decrypt'])
}
async function seal(env, key, object) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const bytes = enc.encode(JSON.stringify(object))
  const encrypted = await crypto.subtle.encrypt(
    {name:'AES-GCM', iv, additionalData:enc.encode(key)}, await cookieKey(env), bytes)
  return as64(iv) + '.' + as64(new Uint8Array(encrypted))
}
async function openCookie(env, request, key) {
  const prefix = '__Host-ns-' + key + '='
  const raw = (request.headers.get('cookie') || '').split(/;\s*/).find(v => v.startsWith(prefix))
  if (!raw || raw.length > 4060) return null
  try {
    const [iv, ciphertext] = raw.slice(prefix.length).split('.')
    const data = await crypto.subtle.decrypt(
      {name:'AES-GCM', iv:un64(iv), additionalData:enc.encode(key)}, await cookieKey(env), un64(ciphertext))
    const result = JSON.parse(dec.decode(data))
    return result.expires > Date.now() ? result : null
  } catch { return null }
}

function filteredWorkout(w) {
  return {id:w.id, start_time:w.start_time, exercises:w.exercises.map(e => ({
    title:e.title, index:e.index, exercise_template_id:e.exercise_template_id,
    sets:e.sets.map(({type, reps, weight_kg}) => ({type, reps, weight_kg}))
  }))}
}

export async function route(request, env, assets, upstream=(...args)=>fetch(...args)) {
  const url = new URL(request.url)
  const path = url.pathname
  const headers = new Headers({
    'Cache-Control':'private, no-store',
    'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self' https://hevy.com https://www.hevy.com",
    'X-Content-Type-Options':'nosniff',
    'Referrer-Policy':'same-origin',
    'Permissions-Policy':'camera=(), microphone=(), geolocation=()'
  })
  const json = (status, data) => Response.json(data, {status, headers})
  const redirect = location => {
    headers.set('Location', location)
    return new Response(null, {status:303, headers})
  }
  const clear = key => headers.append('Set-Cookie', asCookie(key,'',0))
  const enabled = Boolean(env.HEVY_CLIENT_ID && env.HEVY_CLIENT_SECRET &&
    env.SESSION_KEY && env.APP_ORIGIN && url.origin === env.APP_ORIGIN)
  let phase='start'
  const problem = tag => {
    headers.set('Content-Type','text/html; charset=utf-8')
    return new Response('<title>Next Set · Connection</title><body style="font:18px system-ui;margin:8%;background:#18191c;color:white"><h1>Hevy connection interrupted</h1><p>Sign-in did not finish. Reference '+tag+'.</p><a style="color:#cf5" href="/">Return to Next Set</a></body>', {headers})
  }
  try {
    const file = path === '/' ? '/index.html' : path
    if (['GET','HEAD'].includes(request.method) && Object.hasOwn(assets, file)) {
      const [mime, value, download] = assets[file]
      headers.set('Content-Type', mime)
      if (download) headers.set('Content-Disposition','attachment; filename="'+download+'"')
      return new Response(request.method === 'HEAD' ? null : download ? un64(value) : value, {headers})
    }
    if (path === '/oauth/callback' && request.method === 'GET') {
      if (!enabled) return redirect('/?auth=setup')
      const flow = await openCookie(env, request, 'flow')
      if (!flow) return problem(request.headers.get('cookie')?.includes('__Host-ns-flow=')?'expired':'missing')
      if (!flow.state || url.searchParams.get('state') !== flow.state) return problem('state')
      clear('flow')
      if (url.searchParams.has('error')) return redirect('/?auth=declined')
      const code = url.searchParams.get('code')
      if (!code || code.length > 4096) return problem('code')
      phase='send'
      const exchange = await upstream('https://hevy.com/api/token', {
        method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded','Accept':'application/json'},redirect:'manual', signal:AbortSignal.timeout(15000),
        body:new URLSearchParams({grant_type:'authorization_code',code,
          client_id:env.HEVY_CLIENT_ID,client_secret:env.HEVY_CLIENT_SECRET})
      })
      if (!exchange.ok) return problem('exchange-'+exchange.status)
      phase='json'
      const token = await exchange.json()
      const age = Math.min(3600, Math.floor(Number(token.expires_in)||3600))-10
      if (age <= 0 || !token.access_token || typeof token.access_token !== 'string') return problem(phase)
      phase='session'
      const sealed = await seal(env, 'session', {access:token.access_token, expires:Date.now()+age*1000})
      if (sealed.length > 3900) return problem(phase)
      headers.append('Set-Cookie',asCookie('session',sealed,age))
      return redirect('/')
    }
    if (request.method !== 'POST') return json(404,{status:'not_found'})
    if (request.headers.get('origin') !== url.origin) return json(403,{status:'forbidden'})
    if (path === '/oauth/start') {
      if (!enabled) return redirect('/?auth=setup')
      const state = crypto.randomUUID()+crypto.randomUUID()
      const sealed = await seal(env,'flow',{state,expires:Date.now()+600000})
      headers.append('Set-Cookie',asCookie('flow',sealed,600))
      const params = new URLSearchParams({client_id:env.HEVY_CLIENT_ID,
        redirect_uri:env.APP_ORIGIN+'/oauth/callback',state})
      return redirect('https://hevy.com/oauth/authorize?'+params)
    }
    if (path === '/api/disconnect') {
      clear('session'); clear('flow')
      return json(200,{status:'cleared'})
    }
    const session = enabled ? await openCookie(env,request,'session') : null
    if (path === '/api/session') return json(200,{enabled,connected:!!session,expires:session?.expires})
    if (path !== '/api/workouts') return json(404,{status:'not_found'})
    if (!session) return json(401,{status:'expired'})
    if (Number(request.headers.get('content-length'))>128) return json(413,{status:'too_large'})
    const page = (await request.json().catch(()=>null))?.page
    if (!Number.isSafeInteger(page)||page<1||page>1000) return json(400,{status:'invalid_page'})
    const resp = await upstream('https://api.hevyapp.com/v1/workouts?page='+page+'&pageSize=10',{
      headers:{Authorization:'Bearer '+session.access},redirect:'manual',signal:AbortSignal.timeout(25000)
    })
    if ([401,403].includes(resp.status)) {
      clear('session')
      return json(401,{status:'expired'})
    }
    if (resp.status===429) {
      const r=resp.headers.get('retry-after')
      return json(429,{status:'rate_limited',retryAfterMs:Math.max(1000,Number(r)*1000||Date.parse(r)-Date.now()||30000)})
    }
    if (!resp.ok) return json(502,{status:'unavailable'})
    const result = await resp.json()
    if (result.page!==page||!Number.isInteger(result.page_count)||!Array.isArray(result.workouts)) throw Error()
    return json(200,{status:'success',page,page_count:result.page_count,workouts:result.workouts.map(filteredWorkout)})
  } catch (e) {
    return path==='/oauth/callback' ? problem(phase+(['TypeError','ReferenceError','TimeoutError','SyntaxError'].includes(e.name)?'-'+e.name:'')) : json(502,{status:'unavailable'})
  }
}
