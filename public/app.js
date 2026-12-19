const $=id=>document.getElementById(id),esc=x=>String(x).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),fmt=n=>Number(n.toFixed(2)).toLocaleString('en-US'),date=t=>new Date(t).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}),reps=n=>fmt(n)+(n===1?' rep':' reps')
const icons={down:'M5 9l7 7 7-7',plus:'M12 5v14M5 12h14',minus:'M5 12h14',close:'M6 6l12 12M18 6 6 18',refresh:'M20 11a8 8 0 0 0-14-4L3 10m0-6v6h6m-5 3a8 8 0 0 0 14 4l3-3m0 6v-6h-6',tune:'M3 7h5m4 0h9M3 17h10m4 0h4M8 5v4h4V5zM13 15v4h4v-4z',cup:'M6 4h12v5a6 6 0 1 1-12 0ZM6 6H2v2a5 5 0 0 0 5 5m11-7h4v2a5 5 0 0 1-5 5m-5 2v5m-5 0h10',bolt:'M14 2 4 14h7l-1 8 10-12h-7z',info:'M12 11v5m0-9v.25M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0'}
const icon=(key,z=18)=>`<svg width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[key]}"/></svg>`
const medal=k=>`<svg viewBox="0 0 42 48" aria-hidden="true"><defs><linearGradient id="gold${k}" x2=".8" y2="1"><stop stop-color="#fff2bf"/><stop offset=".42" stop-color="#ffc85b"/><stop offset=".69" stop-color="#d28a24"/><stop offset="1" stop-color="#ffe192"/></linearGradient></defs><path fill="#b67a20" d="M4 2h12l11 19H15z"/><path fill="#ffcf70" d="M26 2h12L26 21H14z"/><path stroke="#69430e" stroke-opacity=".45" stroke-width="2" d="m10 2 9 14M32 2l-9 14"/><circle cx="21" cy="29" r="16" fill="url(#gold${k})"/><circle cx="21" cy="29" r="12.6" fill="none" stroke="#87570f" stroke-width="1.1"/><g transform="translate(11,19) scale(.83)" stroke="#69430b" stroke-width="2.25" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${({vol:'M4 19V12m5 7V9m5 10V6m5 13V3',rm:icons.bolt,max:'M2 12h20M5 8v8m3-11v14m8-14v14m3-11v8',sum:'M3 6h18M3 12h18M3 18h18'})[k]}"/></g></svg>`
function barbell(w,bar){
 const plates=[];let left=round((w-(unit==='kg'?20:45))/2)
 if(bar&&left>=0&&left%1.25===0){for(let size of (unit==='kg'?[25,20,15,10,5,2.5,1.25]:[45,35,25,10,5,2.5,1.25]))while(left>=size&&plates.length<12){plates.push(size);left-=size}}
 else {bar=false;plates.push(45,25)}
 const dims=plates.map(p=>[p>=35?23:p>=25?18:p>=10?13:8,Math.round(30+74*Math.sqrt(p/45))])
 let width=dims.reduce((v,[b])=>v+b+2,0),x=bar?98:50,scale=Math.min(1,101/(width||1)),end=x+width*scale+24
 const stack=dims.map(([b,h],i)=>{let start=x;x+=b+2;return `<g transform="translate(${start} ${-h/2})"><rect x="-1" y="-1" width="${b+2}" height="${h+2}" rx="5" fill="#070809"/><rect width="${b}" height="${h}" rx="4" fill="url(#plategrey)"/><rect width="2" x="2" y="3" height="${h-6}" fill="#ffffff" opacity=".14"/><rect width="2" x="${b-3}" y="3" height="${h-6}" fill="#020302" opacity=".6"/><path d="M1 8H${b-1}M1 ${h-9}H${b-1}" stroke="#000" opacity=".5"/>${b>=18?`<text transform="translate(${b/2+3.5} ${h/2}) rotate(-90)" font-size="10" font-family="Arial" font-weight="900" text-anchor="middle" fill="#c3f759">${bar?plates[i]:'NS'}</text>`:''}</g>`}).join('')
 let start=bar?98:50
 let half=`<rect x="-1" y="-6" width="${start}" height="12" fill="url(#steel)"/><rect x="15" y="-6" width="${start-38}" height="12" fill="url(#grip)"/><rect x="${start-9}" y="-10" width="${end-start+14}" height="20" rx="2" fill="url(#steel)"/><rect x="${start-10}" y="-15" width="9" height="30" rx="2" fill="url(#steel)"/><g transform="translate(${start} 0) scale(${scale} 1) translate(-${start} 0)">${stack}</g><rect x="${end-23}" y="-13" width="9" height="26" rx="2" fill="url(#green)"/><rect x="${end}" y="-10" width="3" height="20" fill="#111" opacity=".5"/>`
 return `<svg viewBox="${-end-25} -60 ${end*2+50} 120" aria-hidden="true"><defs>${Object.entries({steel:['#65686a','#f8f8f8','#94999c','#595c5e','#a8a9a9','#444','#181818'],plategrey:['#6e7274','#42474a','#303437','#131618','#24282b','#191b1d','#070809','#313336'],green:['#8aa937','#e5ffac','#c3f759','#84ac35','#55791e']}).map(([id,colors])=>`<linearGradient id="${id}" x2="0" y2="1">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`).join('')}<pattern id="grip" width="4" height="4" patternUnits="userSpaceOnUse"><path stroke="#1119" stroke-width=".9" d="M0 0l4 4M4 0 0 4"/></pattern></defs>${half}<g transform="scale(-1 1)">${half}</g></svg>`
}
let unit=cache.get('unit','lb'),original=demo(),mode='Demo',warm=cache.get('warm',false)
const converted=workouts=>unit==='lb'?workouts:workouts.map(a=>({...a,x:a.x.map(([k,t,ss])=>[k,t,ss.map(([w,r,b])=>[round(w/2.20462),r,b])])}))
let data=converted(original),lifts=indexHistory(data,warm),id='79D0BB3A',weight,step,order=0,logs=Object.create(null),busy=false,expanded=false
const partial=false,steps=new Map(),roles=new Map(),positions=new Map(),loads=new Map()
const currentRole=()=>roles.get(id)||'peak'
const estimate=(w,o=order)=>nextEstimate(lift(),w,o,sets(),currentRole())
let lift=()=>lifts.get(id),sets=()=>logs[id]||[],total=()=>round(sets().reduce((a,[w,r])=>a+(lift().body?1:w)*r,0)),group=l=>({upper_back:'upper back',quadriceps:'quads',abdominals:'core',other:'same muscle'})[l.group]||l.group
const isBar=l=>/barbell/i.test(l.name)&&!/ez bar/i.test(l.name)
const increment=l=>steps.get(unit+l.id)??(unit==='kg'?2.5:/cable|dumbbell/i.test(l.name)?2.5:5)
const title=l=>l.name.replace(/ \((Barbell|Dumbbell|Cable|Machine)\)$/i,''),equip=l=>l.name.match(/\((Barbell|Dumbbell|Cable|Machine)\)$/i)?.[1]
const types={vol:'Set volume',rm:'Estimated 1RM',max:'Heaviest weight',sum:'Session volume'}
function choose(i,w,o){
 id=lifts.has(i)?i:lifts.keys().next().value
 if(!id)return
 let l=lift();order=o??positions.get(id)??0;step=increment(l);weight=w??loads.get(id)??(mode==='Demo'&&id==='79D0BB3A'&&unit==='kg'?60:id==='79D0BB3A'&&l.h.some(h=>h.sets.some(s=>s[0]===135))?135:defaultWeight(l));expanded=false

 draw()
}
function draw(){
 const l=lift()
 $('exercise').innerHTML=`<div><button class="choose" id="choose" aria-label="Change exercise, ${esc(l.name)}">${esc(title(l))}${icon('down',25)}</button><div class="meta">${[equip(l),group(l)[0].toUpperCase()+group(l).slice(1),l.h.length+' session'+(l.h.length===1?'':'s')].filter(Boolean).map(s=>'<span>'+esc(s)+'</span>').join('')}</div></div><button class="alt" id="find">${icon('cup')}Find a PR</button>`
 $('choose').onclick=()=>pick(false);$('find').onclick=()=>pick(true)
 $('load').innerHTML=l.body?`<div class="head"><span class="kicker">${l.type==='bodyweight_assisted'?'Assisted':'Bodyweight'}</span></div><div class="plate">${barbell(100,false)}</div><div class="caption">Hevy counts completed reps${l.type==='bodyweight_assisted'?' across assistance levels':''}.</div>`:`<div class="head"><span class="kicker">${isBar(l)?'Bar weight · total':'Weight as logged'}</span><button class="step" id="step">± ${fmt(step)} ${unit} ${icon('down',14)}</button></div><div id="plate" class="plate"></div><div class="controls"><button class="round" id="minus" aria-label="Decrease weight">${icon('minus',24)}</button><label class="value"><input inputmode="decimal" enterkeyhint="done" id="weight" value="${weight}" aria-label="Weight in  ${unit}" maxlength="7"><span class="unit">${unit}</span></label><button class="round" id="plus" aria-label="Increase weight">${icon('plus',24)}</button></div><div id="caption" class="caption"></div>`
 $('load').insertAdjacentHTML('beforeend','<div id="quick"></div>')
 if(!l.body){
  $('minus').onclick=()=>change(round(weight-step));$('plus').onclick=()=>change(round(weight+step));$('step').onclick=settings
  let el=$('weight');el.onfocus=()=>el.select();el.oninput=()=>{let n=Number(el.value.replace(',','.'));if(n>=.1&&n<=9999){weight=round(n);update()}else{$('caption').textContent='Enter 0.1 to 9,999 '+unit;$('push').style.opacity=$('medals').style.opacity=$('compare').style.opacity='.35'}}
  el.onblur=()=>{if(Number(el.value)!==weight)change(weight)};el.onkeydown=e=>{if(e.key==='Enter')el.blur()}
 }
 $('past').innerHTML=`<details class="card history"><summary>Training history <span class="pastnum"> · ${l.h.length} sessions</span></summary>${l.h.map(h=>`<div class="row"><div>${date(h.t)}<span class="sub">${['First','Second','Third','Fourth or later'][h.ord]} for ${group(l)}</span></div><div class="sets">${h.sets.map(([w,r,b])=>(l.body?reps(r):fmt(w)+' × '+r)+(b?' (W)':'')).join(' &nbsp;·&nbsp; ')}</div></div>`).join('')}</details>`
 update();statusLine()
}
function change(n){if(n>=.1&&n<=9999)weight=n;if($('weight'))$('weight').value=weight;update()}
function update(){
 positions.set(id,order);loads.set(id,weight)
 const l=lift(),p=estimate(weight),won=achieved(l,sets()),t=targets(l,weight,total()),a=Date.now()-l.h[0].t<=90*day&&l.recent.length>=2?opportunities(l,step,order,sets(),currentRole()):null,assisted=l.type==='bodyweight_assisted',weighted=l.type==='bodyweight_weighted'
 for(let key of ['push','medals','compare'])$(key).style.opacity=''
 if(!l.body){
  $('minus').disabled=weight<=step;$('plus').disabled=weight+step>9999
  let el=$('weight'),num=String(weight).length;el.style.width=(Math.max(1,num)*.55+.22)+'em';el.style.fontSize=num>4?'2.15rem':num>3?'2.8rem':''
  $('plate').innerHTML=barbell(weight,isBar(l));let ref=l.h.flatMap(h=>h.work.filter(s=>s[0]===weight)).map(s=>s[1])
  $('caption').textContent=ref.length?'Best working set here · '+reps(Math.max(...ref)):'No working sets at this weight'
 }
 let keys=l.body?['vol','sum']:weighted?['max']:['vol','rm','max','sum']
 let nearest=keys.filter(k=>k!=='sum'&&!won.has(k)&&t[k]).sort((a,b)=>t[a]-t[b])[0],goal=t[nearest],diff=goal-p.push
 if($('notice').dataset.attempt){delete $('notice').dataset.attempt;$('notice').textContent='';statusLine()}
 renderPrediction(l,p,goal,diff,weighted)
 document.querySelectorAll('[data-order]').forEach(b=>b.onclick=()=>{order=+b.dataset.order;update();document.querySelector('[data-order="'+order+'"]').focus({preventScroll:true})})
 $('medals').innerHTML=`<div class="head"><h2>${partial?'Provisional targets':'Medal targets'}</h2><button class="subtle" id="warm">Warm-ups ${warm?'on':'off'} ${icon('down',15)}</button></div>`+keys.map(k=>{
  let rec=l.records[k],s=l.best[k],label=l.body?(k==='vol'?'Best set':'Session reps'):types[k],sub=l.body?'Record · '+reps(rec):k==='sum'?'Record · '+fmt(rec)+' '+unit:k==='max'?'Record · '+fmt(rec)+' '+unit:fmt(s.w)+' × '+s.r+(s.b?' (W)':'')+' · '+fmt(round(rec))+' '+unit
  let n=t[k],value=won.has(k)?'Beaten':n?reps(n):k==='max'?fmt(round(weight+step*(Math.floor((rec-weight)/step+1e-7)+1)))+' '+unit:k==='sum'?'Beaten':'Out of range'
  let extra=won.has(k)?'in this tally':k==='sum'?(!n?'this session':total()?'more across sets':'across sets'):k==='max'?(n?'at this load':'× 1 rep'):!n?'30-rep cap':p.push?(n>p.push?'+'+(n-p.push)+' vs target':n===p.push?'at target':'within target'):'in one set'
  return `<div class="medal">${medal(k)}<div class="label"><b>${label}</b><small>${sub}</small></div><div class="measure"><strong class="${k===nearest?'gold':''}">${value}</strong><small>${extra}</small></div></div>`
 }).join('')+(weighted?'<p class="foot">Weighted bodyweight volume needs additional data.</p>':`<div class="more"><span class="sub">${total()?fmt(total())+(l.body?' reps':' '+unit)+' done':'Session tally'}</span><button class="link" id="tally">${icon('plus',16)}${sets().length?'Edit sets':'Add completed sets'}</button></div>`)
 $('warm').onclick=settings;if($('tally'))$('tally').onclick=tally
 if(l.body||weighted){
  $('compare').innerHTML='<div class="head"><h2>Recent sets</h2></div>'+l.h.slice(0,5).map(h=>'<div class="setting"><span>'+date(h.t)+'</span><b>'+h.sets.map(([w,r])=>(weighted?w+' × ':'')+r).join(' · ')+'</b></div>').join('')
 }else{
  let count=expanded?11:5,min=Math.min(Math.floor((weight-.01)/step),Math.floor(count/2))
  let ws=Array.from({length:count},(_,i)=>round(weight+(i-min)*step)).filter(w=>w>0&&w<=9999)
  $('compare').innerHTML=`<div class="head"><h2>Compare loads</h2><button class="subtle" id="expand">${expanded?'Fewer':'More'} weights ${icon('down',15)}</button></div><div class="row headings"><span>Load (${unit})</span><span>Stretch</span><span>Set vol.</span><span>1RM PR</span></div>`+ws.map(w=>{
  let result=targets(l,w),est=estimate(w)
  return `<button class="row ${w===weight?'active':''}" data-weight="${w}"><span>${fmt(w)}</span><span>${est.push||'–'}</span><span>${result.vol}</span><span>${result.rm||'–'}</span></button>`
  }).join('')+`<div class="foot">Reps to beat your saved history. Tap a row to change weight.</div>`+(a?`<div class="more"><span class="sub">Nearby ${types[a.k].toLowerCase().replace('1rm','1RM')} PR</span><button id="nearby" class="link">${fmt(a.w)} ${unit} × ${a.reps}</button></div>`:'')
  $('expand').onclick=()=>{expanded=!expanded;update()};document.querySelectorAll('[data-weight]').forEach(b=>b.onclick=()=>change(+b.dataset.weight));if($('nearby'))$('nearby').onclick=()=>{change(a.w);attempt(a)}
 }
}

function renderPrediction(l,p,goal,diff,weighted){
 const count=sets().length
 const stale=Date.now()-l.h[0].t>90*day
 let note=p.why
 if(p.base){
  if(stale)note='Last trained '+date(l.h[0].t)+'. Treat this as a historical estimate.'
  else if(count){
   const [w,r]=sets().at(-1)
   note='Last set · '+(l.body?'':fmt(w)+' '+unit+' × ')+reps(r)+(p.pairs?' · '+p.pairs+' paired session'+(p.pairs===1?'':'s'):' · Limited history')
  }else if(p.kind==='personal'){
   note=p.exact+' of '+p.n+' recent '+(p.task==='first'?'first':'top')+' sets at this load · '+p.matched+' in this position'
  }else{
   note=order?(p.fresh?reps(p.fresh+1)+' stretch when fresh. ':'')+(p.matched||0)+' of '+p.n+' sessions in this position.':
   (p.same?'Same load':'Estimated')+' · '+p.n+' recent session'+(p.n===1?'':'s')+(p.n<3?' · Limited history':'')
  }
 }
 const bars=p.base?Math.min(36,goal&&diff>0&&diff<=5?goal:p.push+2):0
 const badge=!goal?'':diff<=0?'PR in range':diff<=5?diff+' more for a PR':''
 const canSwitch=!count&&!l.body&&!weighted
 $('push').innerHTML=`<div class="head"><span class="kicker">${icon('bolt',16)}${count?'Set '+(count+1)+' target':'Stretch target'}</span><button class="subtle" id="why">Why this target ${icon('info',16)}</button></div>
 ${p.base?`<div class="pushmain"><div><span class="number">${p.push}</span><span class="unit">reps</span></div>
 <div class="forecast"><b>${p.base} expected</b><span>${p.low}–${p.high} rep range</span></div></div>
 <div class="bar" aria-hidden="true">${Array.from({length:bars},(_,i)=>'<i class="'+(i+1===p.push?'target':i<p.base?'filled':i+1===goal?'goal':'')+'"></i>').join('')}</div>
 <div class="goalLine"><span>Stretch · one extra rep</span>${badge?'<strong>'+badge+'</strong>':''}</div>`:'<h2 style="margin:18px 0 8px">No reliable rep target</h2>'}
 <p>${note}</p>
 <div class="pushbottom">
 ${canSwitch?`<div class="roleRow"><span class="sub">Forecast for</span><div class="segments" role="group" aria-label="Forecast for">${['peak','first'].map((k,i)=>'<button data-role="'+k+'" aria-pressed="'+(currentRole()===k)+'">'+['Top set','First set'][i]+'</button>').join('')}</div></div>`:''}
 <div class="sub">Exercise order for ${group(l)}</div><div class="segments" role="group" aria-label="Exercise order">${['Fresh','2nd','3rd','4th+'].map((s,i)=>`<button data-order="${i}" aria-pressed="${order===i}">${s}</button>`).join('')}</div></div>`
 $('why').onclick=()=>why(p)
 document.querySelectorAll('[data-role]').forEach(b=>b.onclick=()=>{
  roles.set(id,b.dataset.role);update()
  document.querySelector('[data-role="'+currentRole()+'"]').focus({preventScroll:true})
 })
 const panel=$('quick')
 panel.innerHTML=''
 if(weighted)return
 panel.innerHTML=`<div class="quickHead"><b>Set ${count+1} · ${l.body?'Bodyweight':fmt(weight)+' '+unit}</b><button class="link" id="openTally">${count?'Edit sets ('+count+')':'Session tally'}</button></div>
 <form id="logQuick"><div class="repControl"><button type="button" id="lessRep" aria-label="One fewer rep">${icon('minus',16)}</button><input aria-label="Completed reps" id="quickReps" type="number" min="1" max="999" required step="1" inputmode="numeric" placeholder="Reps" value="${p.base||''}"><button type="button" id="moreRep" aria-label="One more rep">${icon('plus',16)}</button></div><button class="primary" type="submit">Add set</button></form>
 ${count?`<div class="lastSet"><span>${sets().slice(-3).map(([w,r])=>l.body?reps(r):fmt(w)+' × '+r).join(' &nbsp;·&nbsp; ')}</span><button class="subtle" id="undo">Undo</button></div>`:'<small>Completed reps · stays in this tab</small>'}`
 const entry=$('quickReps')
 entry.onfocus=()=>entry.select()
 $('lessRep').onclick=()=>entry.value=clamp((Number(entry.value)||1)-1,1,999)
 $('moreRep').onclick=()=>entry.value=clamp(Number(entry.value)+1,1,999)
 $('openTally').onclick=tally
 if(count)$('undo').onclick=()=>{sets().pop();update()}
 $('logQuick').onsubmit=e=>{
  e.preventDefault()
  if(!entry.reportValidity())return
  ;(logs[id]??=[]).push([l.body?1:weight,Number(entry.value)])
  update()
 }
}
