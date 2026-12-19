const catalog={'79D0BB3A':['chest','weight_reps']}

// Hevy's one-rep max percentages, indexed by reps. Values stop changing at 30.
const pct=[0,100,97,94,92,89,86,83,81,78,75,73,71,70,68,67,65,64,63,61,60,59,58,57,56,55,54,53,52,51,50]
const rm=(w,r)=>100*w/pct[Math.min(r,30)], med=a=>{let b=[...a].sort((x,y)=>x-y);return b.length?(b[Math.floor((b.length-1)/2)]+b[Math.floor(b.length/2)])/2:0}
const day=86400000, round=x=>Math.round(x*100)/100
function identify(id,name,sets){
 let [group,type]=Object.hasOwn(catalog,id)?catalog[id]:[]
 if(!group)group=([
  ['forearms',/wrist|gripper/],
  ['triceps',/tricep|jm press|pushdown|skullcrusher|tricep kickback/],
  ['shoulders',/overhead press|shoulder|lateral raise|front raise|y.raise|reverse fly|bent over fly|rear delt|face pull|upright/],
  ['chest',/bench press|chest|fly|pec deck|crossover|dip|push.up/],
  ['hamstrings',/leg curl|romanian|good morning|glute ham/],
  ['calves',/calf|tibia/],
  ['quadriceps',/squat|leg press|leg extension|lunge|step up/],
  ['biceps',/curl|bicep/],
  ['upper_back',/row|shrug/],
  ['lats',/pull.up|pulldown|pull up|chin up/],
  ['glutes',/hip thrust|glute|hip abduction/],
  ['abdominals',/crunch|twist|leg raise/]
 ].find(x=>x[1].test(name.toLowerCase()))||['other'])[0]
 return [group,type||(/assisted/i.test(name)?'bodyweight_assisted':/weighted/i.test(name)?'bodyweight_weighted':sets.some(s=>s[0]>0)?'weight_reps':'reps_only')]
}
// A workout holds [template ID, title, sets]. Each set is [load, reps, warmup].
function indexHistory(workouts,warm){
 let lifts=new Map(),effects=new Map()
 for(let w of [...workouts].sort((a,b)=>Date.parse(b.d)-Date.parse(a.d))){
  let counts={},seen=new Map()
  for(let [id,name,sets,sup] of w.x){
   let [group,type]=identify(id,name,sets),body=['reps_only','bodyweight_assisted'].includes(type)
   let valid=sets.filter(s=>s[1]>0&&(s[0]>0||body)),work=valid.filter(s=>!s[2])
   if(!valid.length)continue
   if(!lifts.has(id))lifts.set(id,{id,name,group,type,body,h:[]})
   let l=lifts.get(id),ord=group==='other'?0:Math.min(3,counts[group]||0)
   if(!seen.has(id)){
    let h={t:Date.parse(w.d),position:seen.size,ord,sets:[],work:[]};seen.set(id,h);l.h.push(h)
    if(work.length) counts[group]=ord+1
   }
   let h=seen.get(id);h.sets.push(...(warm?valid:work));h.work.push(...work)
  }
 }
 for(let [id,l] of lifts){
  l.h=l.h.filter(h=>h.sets.length)
  if(!l.h.length){lifts.delete(id);continue}
  l.recent=l.h.filter(h=>h.work.length&&l.h[0].t-h.t<=240*day).slice(0,8)
  l.records={vol:0,max:0,rm:0,sum:0}
  l.best={}
  function track(k,val,h,w,r,b){if(val>l.records[k]+1e-7){l.records[k]=val;l.best[k]={t:h.t,w,r,b}}}
  for(let h of l.h){
   let sum=0
   for(let [w,r,b] of h.sets){
    let v=l.body?r:round(w*r);sum+=v
    track('vol',v,h,w,r,b);track('max',w,h,w,r,b);track('rm',rm(w,r),h,w,r,b)
   }
   track('sum',round(sum),h)
  }
  if(l.body||l.type==='bodyweight_weighted')continue
  // Avoid counting a fresh performance more than once for this lift.
  let used=new Set()
  for(let h of l.h){
   if(!h.ord||!h.work.length||l.h[0].t-h.t>365*day)continue
   let match=l.h.filter(f=>f.ord===0&&!used.has(f)&&Math.abs(f.t-h.t)<=60*day&&h.work.some(s=>f.work.some(t=>t[0]===s[0]))).sort((a,b)=>Math.abs(a.t-h.t)-Math.abs(b.t-h.t))[0]
   if(!match)continue
   let ratios=[]
   for(let w of new Set(h.work.map(s=>s[0]))){
    let best=f=>Math.max(0,...f.work.filter(s=>s[0]===w).map(s=>rm(w,s[1])))
    if(best(match)>0)ratios.push(best(h)/best(match)-1)
   }
   if(!ratios.length)continue
   used.add(match)
   let key=l.group+h.ord
   if(!effects.has(key))effects.set(key,[])
   effects.get(key).push(med(ratios))
  }
 }
 for(let l of lifts.values()){
  // Use an explicit prior when personal history is thin. See docs/METHOD.md.
  l.effect=[0,1,2,3].map(o=>{
   let a=l.body?[]:effects.get(l.group+o)||[],prior=[0,-.04,-.08,-.11][o],n=a.length
   return {val:Math.min(0,Math.max(-.18,(med(a)*n+prior*8)/(n+8))),n}
  })
  for(let i=2;i<=3;i++)l.effect[i].val=Math.min(l.effect[i].val,l.effect[i-1].val)
 }
 repHabits(lifts)
 return lifts
}
function targets(l,w,done=0){
 let {vol,max,rm:best,sum}=l.records
 let count=l.body?1:w,more=v=>Math.max(0,Math.floor(v/count+1e-8)+1)
 let result={vol:more(vol),sum:more(sum-done),max:w>max?1:null,rm:null}
 for(let r=1;r<=30;r++)if(rm(w,r)>best+1e-7){result.rm=r;break}
 return result
}
function predict(l,w,o){
 if(l.type==='bodyweight_assisted')return {why:'Assistance varies across sets. Compare rep records at the same assistance.'}
 if(l.type==='bodyweight_weighted')return {why:'Added load alone cannot estimate a bodyweight lift.'}
 let h=l.recent,exact=h.filter(f=>f.work.some(s=>s[0]===w)),same=exact.length>=3||l.body
 let sample=same?exact:h,scale=i=>1+l.effect[i].val
 if(!sample.length)return {why:'No comparable working sets.'}
 let max=Math.max(...h.flatMap(f=>f.work.map(s=>s[0]))),min=Math.min(...h.flatMap(f=>f.work.map(s=>s[0])))
 if(!l.body&&(w>max*1.08||w<min*.85))return {why:'Outside your recent weight range.'}
 let scores=sample.map(f=>{
  let sets=f.work.filter(s=>s[0]===w)
  if(!sets.length){
   let distance=Math.min(...f.work.map(s=>Math.abs(w-s[0])))
   sets=f.work.filter(s=>Math.abs(w-s[0])===distance)
  }
  return Math.max(...sets.map(s=>l.body?s[1]:rm(s[0],s[1])))/scale(f.ord)
 })
 let capacity=med(scores),project=i=>{
  let value=capacity*scale(i)
  if(l.body)return Math.round(value)
  if(w>value*1.01)return 0
  if(w/value<.495)return null
  let best=1
  for(let r=2;r<=30;r++)if(Math.abs(pct[r]-w/value*100)<Math.abs(pct[best]-w/value*100))best=r
  return best
 }
 let base=project(o),fresh=project(0)
 if(!l.body&&base>=30)return {why:'At the 30-rep table limit.'}
 if(!base||(!l.body&&base<=2))return {why:base===null?'Beyond the 30-rep estimate.':'Too heavy for a working-set estimate.'}
 return {base,fresh,push:base+1,n:sample.length,exact:exact.length,same,matched:sample.filter(h=>h.ord===o).length}
}
function defaultWeight(l){
 let s=l.recent[0]?.work||l.h[0].sets
 return l.body?s[0][0]:s.reduce((a,b)=>Math.abs(a[1]-10)<=Math.abs(b[1]-10)?a:b)[0]
}
function opportunities(l,step,o,completed=[],role="peak"){
 const won=achieved(l,completed)
 let choices=[],loads=new Set(l.recent.slice(0,4).flatMap(h=>h.work.map(s=>s[0])))
 for(let w of [...loads])if(!l.body){loads.add(round(w+step));if(w>step)loads.add(round(w-step))}
 for(let w of loads){
  let p=nextEstimate(l,w,o,completed,role),t=targets(l,w)
  if(!p.base||p.base<4||p.base>20||(!l.body&&w<Math.min(...l.recent.flatMap(f=>f.work.map(s=>s[0])))*.95))continue
  for(let k of l.body?['vol']:l.type==='bodyweight_weighted'?['max']:['vol','rm','max']){
   let reps=k==='max'?p.base:t[k]
   if(won.has(k)||!t[k]||reps>p.base+2||reps>22)continue
   let gap=reps-p.base
   choices.push({w,k,reps:Math.max(p.base,reps),gap,score:Math.abs(gap-1)+Math.abs(reps-10)*.04+(p.exact>=3?0:.6)+(k==='max'?.3:0)})
  }
 }
 return choices.sort((a,b)=>a.score-b.score)[0]
}

// Preserve the on-screen order of exercises when collecting recent rep habits.
// The current session never enters this history. Warm-ups are never samples.
function repHabits(lifts) {
 const byTask={peak:[],first:[],second:[]}
 for(const l of lifts.values()){
  if(l.type!=='weight_reps')continue
  const history=l.h.filter(h=>h.work.length)
  for(let i=0;i+3<history.length;i++){
   if(history[i+1].t-history[i+3].t>240*day)continue
   const h=history[i]
   for(const task of Object.keys(byTask)){
    if(task==='second'&&h.work.length<2)continue
    byTask[task].push([h.t,h.position,taskSet(h.work,task)[1]])
   }
  }
 }
 const habits={}
 for(const [key,series] of Object.entries(byTask)){
  series.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  habits[key]=series.length?med(series.slice(-40).map(x=>x[2])):null
 }
 for(const l of lifts.values())l.habits=habits
}
function taskSet(sets,task){
 if(task==='peak')return sets.reduce((a,b)=>b[0]>a[0]||b[0]===a[0]&&b[1]>a[1]?b:a)
 return sets[Math.min(task==='first'?0:1,sets.length-1)]
}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
function weightedMiddle(rows,order){
 const ranked=rows.map(s=>[s.r,.8**s.i*Math.exp(-8*Math.abs(s.d))/(1+(order===null?0:.75*Math.abs(s.ord-order)))]).sort((a,b)=>a[0]-b[0])
 let remaining=ranked.reduce((sum,a)=>sum+a[1],0)/2
 for(const [r,k] of ranked)if((remaining-=k)<=1e-10)return r
 return ranked.at(-1)[0]
}
function personalEstimate(l,w,o,task,prior){
 const rows=l.recent.map((h,i)=>{
  const [u,r]=taskSet(h.work,task),d=Math.log(u/w)
  return {r,u,i,ord:h.ord,d,k:.75**i*Math.exp(-6*Math.abs(d)),adjusted:r+clamp(d*12,-6,6)}
 })
 const slot=rows.reduce((z,s)=>z+s.k*s.adjusted,0)/rows.reduce((z,s)=>z+s.k,0)
 const exact=rows.filter(s=>s.u===w), matched=rows.filter(s=>s.ord===o).length
 const usual=l.habits?.[task]??med(rows.map(s=>s.r))
 const middle=weightedMiddle(rows,null)
 let value=med([middle,weightedMiddle(rows,o),slot,usual,usual])
 let pairs=0,change=null
 if(prior){
  const [u,r]=prior
  const deltas=l.recent.filter(h=>h.work.length>=2).map(h=>{
   const [[u1,r1],[u2,r2]]=h.work
   return r2-r1-clamp(14*Math.log(u1/u2),-6,6)
  })
  pairs=deltas.length
  change=med([...deltas,-1,-1])
  const transfer=r+14*clamp(Math.log(u/w),-.35,.35)+change
  const short=med(rows.slice(0,4).map(s=>s.r+clamp(s.d*10,-4,4)))
  const same=exact.length?med(exact.slice(0,3).map(s=>s.r)):med(rows.map(s=>s.r+clamp(s.d*12,-5,5)))
  const baseline=.75*(.4*slot+.3*short+.3*same)+.25*10
  value=.65*transfer+.35*baseline
  // Only apply the even-rep tie preference to lifters with a clear pattern.
  const recent=l.recent.flatMap(h=>h.work.slice(0,2))
  if(recent.filter(s=>s[1]%2===0).length>=.75*recent.length)value=2*Math.round(value/2)
 }
 return {value,matched,exact:exact.length,pairs,change,usual,spread:rows.map(s=>s.adjusted)}
}
function nextEstimate(l,w,o,completed=[],role='peak'){
 const ref=predict(l,w,o)
 const task=completed.length?'second':role
 const result={...ref,kind:'reference',task,number:completed.length+1}
 if(!ref.base)return result
 let spread=l.recent.map(h=>Math.max(...h.work.map(s=>l.body?s[1]:s[1]+clamp(12*Math.log(s[0]/w),-6,6))))
 const weighted=l.type==='weight_reps'

 const roleLoads=l.recent.map(h=>taskSet(h.work,task)[0])
 const roleFits=!weighted||(task==='first'?w<=1.08*Math.max(...roleLoads):
  task!=='peak'||w>=.85*Math.min(...roleLoads))
 const eligible=weighted&&roleFits&&l.recent.length>=3&&predict({...l,effect:l.effect.map(()=>({val:0}))},w,o).base
 if(eligible){
  const a=personalEstimate(l,w,o,task,completed[0])
  Object.assign(result,{kind:completed.length?'transition':'personal',base:Math.round(a.value),n:l.recent.length,matched:a.matched,exact:a.exact,pairs:a.pairs,change:a.change,usual:a.usual})
  spread=a.spread
 }
 // A third or later set uses the observed adjacent transitions at this set
 // number. Keep the live history local, without claiming a calibrated interval.
 if(completed.length&&(!eligible||completed.length>1)){
  const [lastW,lastR]=completed.at(-1),index=completed.length
  const change=(a,b)=>l.body?0:clamp(14*Math.log(a/b),-5,5)
  const deltas=l.recent.filter(h=>h.work.length>index).map(h=>{
   const [a,x]=h.work[index-1],[b,y]=h.work[index]
   return y-x-change(a,b)
  })
  const delta=med([...deltas,-1,-1])
  const projection=lastR+change(lastW,w)+delta
  result.base=Math.round(.75*projection+.25*ref.base)
  Object.assign(result,{kind:'later',pairs:deltas.length,change:delta})
 }
 // Avoid suggesting a familiar rep count at a much heavier load.
 if(weighted){
  const bestAtOrAbove=l.recent.flatMap(h=>h.work).filter(([u])=>u>=w).map(([,r])=>r)
  const ceiling=Math.max(...bestAtOrAbove,ref.base)+3
  if(result.base>ceiling){
   result.base=ceiling
   result.limited=true
  }
 }
 if(result.base<3||result.base>=30)return {why:'Too close to the limits of the rep estimate. Try another load.',task,number:completed.length+1}
 const center=med(spread)
 const radius=Math.max(1,Math.ceil(med(spread.map(x=>Math.abs(x-center)))))
 result.low=Math.max(1,result.base-radius)
 result.high=Math.min(30,result.base+radius)
 result.push=result.base+1
 result.roleFits=roleFits
 return result
}
function achieved(l,completed){
 const won=new Set()
 let sum=0
 for(const [w,r] of completed){
  const t=targets(l,w,sum)
  for(const k of ['vol','rm','max'])if(t[k]&&r>=t[k])won.add(k)
  sum=round(sum+(l.body?1:w)*r)
  if(sum>l.records.sum+1e-7)won.add('sum')
 }
 return won
}
