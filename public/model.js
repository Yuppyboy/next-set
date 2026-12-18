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
    let h={t:Date.parse(w.d),ord,sets:[],work:[]};seen.set(id,h);l.h.push(h)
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
function opportunities(l,step,o){
 let choices=[],loads=new Set(l.recent.slice(0,4).flatMap(h=>h.work.map(s=>s[0])))
 for(let w of [...loads])if(!l.body){loads.add(round(w+step));if(w>step)loads.add(round(w-step))}
 for(let w of loads){
  let p=predict(l,w,o),t=targets(l,w)
  if(!p.base||p.base<4||p.base>20||(!l.body&&w<Math.min(...l.recent.flatMap(f=>f.work.map(s=>s[0])))*.95))continue
  for(let k of l.body?['vol']:l.type==='bodyweight_weighted'?['max']:['vol','rm','max']){
   let reps=k==='max'?p.base:t[k]
   if(!t[k]||reps>p.base+2||reps>22)continue
   let gap=reps-p.base
   choices.push({w,k,reps:Math.max(p.base,reps),gap,score:Math.abs(gap-1)+Math.abs(reps-10)*.04+(p.same?0:.6)+(k==='max'?.3:0)})
  }
 }
 return choices.sort((a,b)=>a.score-b.score)[0]
}
