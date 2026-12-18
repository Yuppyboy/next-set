// Synthetic sessions exercise the same calculation path as a live account.
function demo(){
 return [12,10,11,9,12,10,11,9,12,10,8,12].map((r,i)=>{
  const bench=['79D0BB3A','Bench Press (Barbell)',[[95,18,1],[135,r,0],[155,6,0],[175,4,0],[135,7,0]]]
  const fly=['fly','Chest Fly (Machine)',[[70,12,0],[70,10,0],[60,10,0]]]
  const incline=['incline','Incline Bench Press (Dumbbell)',[[50,r,0],[50,8,0],[45,9,0]]]
  const push=[[bench,fly,incline],[fly,bench,incline],[bench,incline,fly],[incline,fly,bench]][i%4]
  return {i:'demo'+i,d:new Date(Date.now()-(i*6+1)*86400000).toISOString(),x:[
   ...push,
   ['leg','Leg Press (Machine)',[[270,14,0],[315,8,0],[315,7,0]]],
   ['trx','Triceps Pushdown',[[50,r,0],[45,9,0],[40,8,0]]],
   ['row','Bent Over Row (Barbell)',[[115,10,0],[125,8,0],[125,8,0]]],
   ['pull','Pull Up',[[0,9,0],[0,7,0]]]
  ]}
 })
}
const cache={get(k,f){try{return JSON.parse(localStorage.getItem('nsLabs.'+k))??f}catch{return f}},set(k,v){try{localStorage.setItem('nsLabs.'+k,JSON.stringify(v));return true}catch{return false}}}
function compact(workouts){
 return workouts.map(w=>({i:w.id,d:w.start_time,x:[...w.exercises].sort((a,b)=>a.index-b.index).map(e=>[e.exercise_template_id,e.title,e.sets.filter(s=>s.reps>0).map(s=>[round((s.weight_kg||0)*2.20462),s.reps,s.type==='warmup'?1:0]),null]).filter(e=>e[2].length)}))
}
function parseCSV(raw){
 let rows=[],row=[],s='',q=false
 for(let i=0;i<=raw.length;i++){
  let c=raw[i]??'\n'
  if(c==='"'){if(q&&raw[i+1]==='"'){s+='"';i++}else q=!q}
  else if(c===','&&!q){row.push(s);s=''}
  else if(c==='\n'&&!q){row.push(s.trim());rows.push(row);row=[];s=''}
  else s+=c
 }
 let header=rows.shift().map(s=>s.trim().toLowerCase().replaceAll(' ','_'))
 let col=k=>header.indexOf(k),lbs=col('weight_lbs')>=0||col('weight_lb')>=0
 if(['start_time','exercise_title','reps'].some(k=>col(k)<0)||(!lbs&&col('weight_kg')<0))throw Error('Select a Hevy workout CSV with exercise_title, start_time, reps and weight_kg or weight_lbs.')
 let all=new Map()
 for(let r of rows){
  let val=k=>r[col(k)],t=Date.parse(val('start_time')),name=val('exercise_title'),reps=Number(val('reps'))
  if(!name||!(reps>0)||!Number.isInteger(reps)||!isFinite(t))continue
  let w=all.get(t)||{i:'csv'+t,d:new Date(t).toISOString(),x:[]}
  let x=w.x.find(a=>a[1]===name)
  if(!x){x=[name==='Bench Press (Barbell)'?'79D0BB3A':'csv'+name,name,[]];w.x.push(x)}
  let weight=lbs?Number(val('weight_lbs')||val('weight_lb')||0):Number(val('weight_kg'))*2.20462
  if(!Number.isFinite(weight)||weight<0||weight>9999||reps>10000)throw Error('Unsupported weight or rep count in CSV.')
  x[2].push([round(weight||0),reps,/warm/i.test(val('set_type'))?1:0]);all.set(t,w)
 }
 if(!all.size)throw Error('No completed rep sets found.')
 return [...all.values()].sort((a,b)=>Date.parse(b.d)-Date.parse(a.d))
}
async function pull(progress){
 async function page(n){
  let res=await fetch('/api/workouts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({page:n}),signal:AbortSignal.timeout(50000)})
  let data=await res.json()
  if(!res.ok||data.status!=='success')throw Object.assign(Error(data.message||'Hevy unavailable'),{status:data.status,signin:data.signin,retry:data.retryAfterMs})
  if(!Array.isArray(data.workouts)||data.page!==n)throw Error('Unexpected workout page.')
  return data
 }
 let first=await page(1),count=first.page_count,pages=[compact(first.workouts)]
 if(!first.workouts.length)throw Error('No saved Hevy workouts found.')
 if(!Number.isInteger(count)||count<1||count>1000)throw Error('Unsupported history length.')
 progress(1,count)
 for(let n=2;n<=count;n++){
  const result=await page(n)
  if(result.page_count!==count)throw Error('History changed during sync. Retry.')
  pages.push(compact(result.workouts))
  progress(n,count)
 }
 let all=pages.flat()
 if(new Set(all.map(w=>w.i)).size!==all.length)throw Error('Hevy history changed during sync. Sync again.')
 return all
}
