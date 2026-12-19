function modal(heading,body){
 $('heading').textContent=heading;$('content').innerHTML=body
 if(!$('modal').open)$('modal').showModal()
 $('modal').scrollTop=0
}
function closeModal(){$('modal').close()}
function pick(find){
 modal(find?'Find a PR':'Choose exercise',`<input class="field" type="search" id="query" placeholder="Search exercises" autocomplete="off">${find?'<p>Attempts within two reps of your estimate. Uses the selected position and completed sets for each lift. Includes lifts trained in the last 90 days with at least two sessions.</p>':''}<div id="options"></div>`)
 let options=[...lifts.values()].map(l=>({l,a:find&&l.recent.length>=2&&Date.now()-l.h[0].t<=90*day?opportunities(l,increment(l),positions.get(l.id)||0,logs[l.id]||[],roles.get(l.id)||"peak"):null})).filter(v=>!find||v.a)
 if(find)options.sort((a,b)=>a.a.score-b.a.score)
 function filter(){
  let q=$('query').value.toLowerCase().trim().split(/\s+/)
  $('options').innerHTML=options.map(({l,a},i)=>{
   if(!q.every(word=>(l.name+' '+group(l)).toLowerCase().includes(word)))return ''
   return `<button class="listrow" data-pick="${i}"><span>${esc(l.name)}<small>${a?(l.body?'Best set':types[a.k])+' · '+(logs[l.id]?.length?'set '+(logs[l.id].length+1):['fresh','second','third','fourth or later'][positions.get(l.id)||0]):group(l)+' · '+l.h.length+' sessions'}</small></span><span class="${find?'lime':'sub'}">${a?(l.body?'':fmt(a.w)+' '+unit+' × ')+a.reps:date(l.h[0].t)}</span></button>`
  }).join('')||'<div class="empty">No matches in this history.</div>'
  document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{let v=options[+b.dataset.pick];closeModal();choose(v.l.id,v.a?.w);if(v.a)attempt(v.a)})
 }
 $('query').oninput=filter;filter()
}
function attempt(a){
 $('notice').dataset.attempt='true'
 $('notice').textContent=(lift().body?'Best set':types[a.k])+' attempt · '+(lift().body?'':fmt(a.w)+' '+unit+' × ')+reps(a.reps)
}
function why(p){
 const l=lift()
 const slots=[0,1,2,3].map(i=>estimate(weight,i).push||0)
 const chart=slots.some(Boolean)?`<div class="evidence"><div class="row"><b>Stretch by exercise order</b><small>${l.body?'Reps':fmt(weight)+' '+unit}</small></div>
 <div class="breakdown">${slots.map((v,i)=>`<div class="slot ${i===order?'lime':''}"><span>${['Fresh','2nd','3rd','4th+'][i]}</span><i style="width:${100*v/Math.max(...slots)}%"></i><b>${v||'–'}</b></div>`).join('')}</div>
 <small>${p.matched||0} of ${p.n||0} sampled sessions match this position. Record thresholds stay fixed.</small></div>`:''
 let method=''
 if(p.kind==='personal'){
  method=`<b>Your ${p.task==='first'?'first':'top'} sets</b><p>${p.exact} of ${p.n} recent sessions matched this load in that role. The estimate balances sets close in weight, recent sets in the same position and your usual ${reps(p.usual)} for this role across lifts. Order has less influence when there are few matches.</p>`
 }else if(p.kind==='transition'||p.kind==='later'){
  let [w,r]=sets().at(-1)
  method=`<b>After ${l.body?'':fmt(w)+' '+unit+' × '}${reps(r)}</b><p>Set ${p.number} starts from your last set and accounts for the change in load and how your reps usually change between these two sets. ${p.pairs?'Based on '+p.pairs+' past transitions and a conservative starting assumption.':'No matching transitions. Assuming one fewer rep at the same weight.'} ${p.kind==='transition'?'Recent second sets also influence the result. If you normally do even reps, this estimate rounds to an even number.':'This is a rough estimate. Later sets can vary widely.'}</p><p>Once you add a set, your actual reps carry more weight than the exercise order. Identical targets across positions are possible.</p>`
 }else if(p.base){
  method=`<b>Recent working sets</b><p>${p.roleFits===false?'The selected load is outside the usual range for this set type. ':''}${p.same?'Using your best reps at this weight.':'Using nearby working sets and Hevy’s rep percentages.'} The estimate uses up to eight sessions. ${p.n<3?'This lift has limited history.':''}</p><b>Exercise order</b><p>The fallback estimate uses ${l.effect[order].n} matched pairs for this position and muscle group, with starting assumptions of 4%, 8% or 11% less capacity for second, third or later positions. These are estimates.</p>`
 }
 modal('Why this target',`${chart}<p>${p.base?'Expect about '+reps(p.base)+'. Aim for '+reps(p.push)+' if form holds.':p.why}</p>
 ${method}
 ${p.base?`<b>Range · ${p.low}–${p.high} reps</b><p>The range reflects how much comparable sets varied after adjusting for load, with at least one rep on either side. It is a guide, not a confidence interval or a prediction of failure. ${p.limited?'The estimate is capped because recent heavier sets provide little support for more reps.':''}</p>`:''}
 <p>Fresh means the first exercise for ${group(l)}. Exercise order follows your workout list. Rest, supersets, equipment, intended effort and technique can change the result.</p>`)
}
function about(){
 modal('How targets work',`<p>Each medal target is the first whole rep that strictly beats a record. Ties do not count. Hevy decides the actual award.</p>
 <b>Single-set records</b><p>Set volume equals weight × reps. Estimated 1RM divides the weight by Hevy’s rep percentage, capped at 30 reps. Heaviest weight needs one completed rep above your previous best. The displayed increment shows the record threshold only.</p>
 <b>Session volume</b><p>All sets for this exercise count toward the total. Add completed sets to see the reps still needed at your selected load. This temporary tally stays on this page and never writes to Hevy. Choose a top set or first set before you start. Each working set you add updates the next forecast. The stretch target is one rep above the estimate. Enter working sets in order. Selecting warm-ups affects historical records only.</p>
 <b>History</b><p>Weights are rounded to 0.01 in the selected unit. Zero-rep attempts are excluded. Match the warm-up setting to your log. Warm-ups never inform stretch targets. Bodyweight and assisted exercises use reps. The app infers primary muscles and exercise types from names and sets. Check unusual movements and non-English labels. Unclassified movements default to fresh.</p>
 <p>Find a PR checks recent weights and adjacent increments for sets of 4–22 reps, ranked by proximity to one extra rep. A rep improvement at a given weight can still fall short of all four medals.</p>
 <p><a href="https://help.hevyapp.com/hc/en-us/articles/35649367857175" target="_blank" rel="noopener">Hevy record definitions</a> · <a href="https://help.hevyapp.com/hc/en-us/articles/36954464726167" target="_blank" rel="noopener">1RM table</a></p>`)
}
function tally(){
 let l=lift(),body=l.body
 modal('Session tally',`<p>${esc(l.name)} · ${fmt(total())} ${body?'reps':unit} completed. Enter working sets in order. Remove a set to recalculate the forecast.</p>
 ${sets().map(([w,r],i)=>`<div class="setting"><span>${body?'':w+' '+unit+' × '}${reps(r)}</span><button class="subtle" data-remove="${i}">Remove</button></div>`).join('')}
 <form id="log"><div class="inline">${body?'':`<label>Weight (${unit})<input class="field" id="doneW" type="number" inputmode="decimal" step=".01" min=".1" max="9999" value="${weight}" required></label>`}<label>Reps<input class="field" id="doneR" type="number" inputmode="numeric" min="1" max="999" step="1" required></label></div><button class="primary">Add set</button></form><button id="finish" class="pill wide">Done</button>${sets().length?'<button class="pill wide" id="restart">Clear sets for this exercise</button>':''}<p class="sub">Temporary calculator only. Nothing is sent to Hevy.</p>`)
 $('log').onsubmit=e=>{e.preventDefault();(logs[id]??=[]).push([body?1:+$('doneW').value,+$('doneR').value]);update();tally()}
 $('finish').onclick=closeModal
 if($('restart'))$('restart').onclick=()=>{delete logs[id];closeModal();update()}
 document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{sets().splice(+b.dataset.remove,1);update();tally()})
}
let connected=false,enabled=false,expires=0,version=0
function settings(){
 modal('Settings',`<label class="setting"><span><b>Count warm-ups for PRs</b><small>Match your Hevy setting</small></span><input type="checkbox" id="toggle" ${warm?'checked':''}></label>
 <label class="setting"><span><b>Display unit</b><small>Changing units resets the temporary tally.</small></span><select id="units"><option ${unit==='lb'?'selected':''}>lb</option><option ${unit==='kg'?'selected':''}>kg</option></select></label>
 <label class="setting"><span><b>Weight increment</b><small>For this lift, in ${unit}</small></span><select id="jump">${[.5,1,1.25,2.5,5,7.5,10,15,20,25,45,90].map(n=>`<option ${step===n?'selected':''}>${n}</option>`).join('')}</select></label>
 <div class="setting"><div><b>${mode==='Demo'?'Sample data':mode+' history'}</b><small>${data.length} workouts · ${lifts.size} lifts</small></div></div>
 ${connected?'':'<label class="file">Import a Hevy workout CSV in this tab<input id="file" type="file" accept=".csv,text/csv"></label>'}<div class="error" id="error"></div>
 <p>Workout data stays in this tab until you close it or clear it. Only units and warm-up preferences are saved.</p>
 ${mode!=='Demo'||connected?`<button class="pill wide" id="clear">${connected?'Disconnect and clear history':'Clear imported history'}</button>`:''}
 <button class="pill wide" id="explain">How targets work</button><p><a target="_blank" rel="noopener" href="privacy.html">Privacy and permissions</a></p>`)
 $('toggle').onchange=e=>{
  const next=indexHistory(data,e.target.checked)
  if(!next.size){e.target.checked=warm;$('error').textContent='This history only contains warm-ups.';return}
  warm=e.target.checked;cache.set('warm',warm);lifts=next
  choose(id,lifts.has(id)?weight:undefined,order);closeModal()
 }
 $('units').onchange=e=>{
  unit=e.target.value;cache.set('unit',unit);logs=Object.create(null);loads.clear()
  data=converted(original);lifts=indexHistory(data,warm)
  choose(id,round(weight*(unit==='kg'?1/2.20462:2.20462)),order);closeModal()
 }
 $('jump').onchange=e=>{steps.set(unit+id,+e.target.value);step=+e.target.value;draw();closeModal()}
 $('explain').onclick=about
 if($('file'))$('file').onchange=async e=>{try{let f=e.target.files[0];if(!f)return;if(f.size>25000000)throw Error('CSV exceeds 25 MB.');let a=parseCSV(await f.text());apply(a,'CSV');closeModal()}catch(err){$('error').textContent=err.message}}
 if($('clear'))$('clear').onclick=async()=>{
  closeModal();let wasConnected=connected;reset()
  if(!wasConnected)return
  try{
   const r=await fetch('/api/disconnect',{method:'POST'})
   if(!r.ok)throw Error()
   $('notice').textContent='Local session ended. Revoke the app in Hevy under Apps and AI plugins to remove authorization.'
  }catch{$('notice').textContent='Tab cleared. Server disconnect failed. Revoke access in Hevy under Apps and AI plugins.'}
 }
}
function statusLine(){
 $('source').textContent='Next Set v2 · '+(mode==='Demo'?'Synthetic demo':mode)+' · '+data.length+' workouts · '+lifts.size+' lifts'
 $('demoFlag').textContent=mode
 $('sync').innerHTML=(connected?icon('refresh',16):'')+(busy?'Syncing…':connected?'Sync Hevy':'Connect Hevy')
 $('sync').disabled=busy
}
function apply(newData,newMode){
 const next=converted(newData),indexed=indexHistory(next,warm)
 if(!indexed.size)throw Error('No completed rep-based working sets found. Try including warm-ups in Settings.')
 const keep=mode===newMode&&indexed.has(id)
 closeModal();$('content').replaceChildren();original=newData;data=next;lifts=indexed;mode=newMode
 logs=Object.create(null);steps.clear();roles.clear();loads.clear();positions.clear();$('notice').textContent=''
 choose(keep?id:'79D0BB3A',keep?weight:undefined,keep?order:0)
}
function reset(){
 version++;busy=false;connected=false;expires=0;closeModal();$('content').replaceChildren()
 apply(demo(),'Demo')
}
function connect(){
 modal('Connect Hevy',`<p>Next Set reads your workouts to calculate personal records, compare loads and estimate how exercise order affects your next set.</p>
 <b>Read-only workout access</b><p>Hevy handles sign-in. The Next Set server and its host process your workout pages in memory. Your history stays in this tab. The connection lasts up to an hour. No workout edits, ads or AI services.</p>
 <p><a href="privacy.html" target="_blank" rel="noopener">Privacy and permissions</a></p>
 ${enabled?`<form action="/oauth/start" method="post"><button class="primary">Continue to Hevy</button></form>`:`<p class="fine">This installation is in demo mode. The operator must configure Hevy OAuth before sign-in.</p>`}
 <button id="csv" class="pill wide">Import a Hevy CSV instead</button>`)
 $('csv').onclick=settings
}
async function sync(){
 if(busy||!connected)return
 const seq=++version;busy=true;statusLine();$('notice').textContent='Reading your Hevy workouts…'
 try{
  const result=await pull((n,count)=>{if(seq!==version)throw Error('Cancelled');$('notice').textContent='Loading Hevy · '+n+' of '+count+' pages. Showing '+(mode==='Demo'?'sample workouts.':'previous results.')})
  if(seq!==version)return
  apply(result,'Hevy')
  $('notice').textContent='Synced '+data.length+' workouts · Latest '+date(data[0].d)
 }catch(err){
  if(seq!==version)return
  if(err.status==='expired'){reset();$('notice').textContent='Connection expired. Reconnect to load your workouts.';return}
  let reason=err.retry?'Hevy rate limit. Retry in '+Math.ceil(err.retry/1000)+' seconds.':/^(No saved|No completed|History changed|Unsupported)/.test(err.message)?err.message:'Could not sync. Try again.'
  $('notice').textContent=reason+(mode==='Demo'?' Showing sample workouts.':' Showing previous results.')
 }finally{if(seq===version){busy=false;statusLine()}}
}
async function init(){
 const auth=new URLSearchParams(location.search).get('auth')
 if(auth)history.replaceState(null,'',location.pathname)
 if(location.protocol!=='file:'){
  try{
   let r=await fetch('/api/session',{method:'POST'}),v=await r.json()
   enabled=!!v.enabled;connected=!!v.connected;expires=v.expires;statusLine()
  }catch{}
 }
 if(auth){$('notice').textContent=auth==='declined'?'Hevy connection declined. Demo is active.':'Could not connect Hevy. Try again.'}
 if(connected)await sync()
}
$('sync').onclick=()=>connected?sync():connect()
$('settings').innerHTML=icon('tune',19);$('settings').onclick=settings
$('about').onclick=about;$('close').innerHTML=icon('close');$('close').onclick=closeModal
$('modal').onclick=e=>{if(e.target===$('modal')&&!(e.clientX>=$('modal').getBoundingClientRect().left&&e.clientX<=$('modal').getBoundingClientRect().right&&e.clientY>=$('modal').getBoundingClientRect().top&&e.clientY<=$('modal').getBoundingClientRect().bottom))closeModal()}
choose(id);init()
function checkExpiry(){
 if(connected&&Date.now()>=expires){reset();$('notice').textContent='Session ended. Reconnect to refresh.'}
}
setInterval(checkExpiry,15000)
document.addEventListener('visibilitychange',checkExpiry)
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
