import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const code=['model','data'].map(k=>readFileSync(new URL('../public/'+k+'.js',import.meta.url),'utf8')).join('\n')
const {indexHistory,demo,targets,predict,opportunities,rm,parseCSV,compact}=runInNewContext(code+'\n;({indexHistory,demo,targets,predict,opportunities,rm,parseCSV,compact})')
const bench=indexHistory(demo(),false).get('79D0BB3A')
test('judge walkthrough reproduces strict records and exercise-order estimates',()=>{
 assert.equal(bench.h.length,12)
 assert.equal(bench.records.vol,1620)
 assert.equal(bench.records.sum,4195)
 assert.equal(targets(bench,135).sum,32)
 assert.equal(targets(bench,135,1350).sum,22)
 assert.equal(targets(bench,135,4195).sum,1)
 assert.equal(targets(bench,135,4196).sum,0)
 assert.equal(targets(bench,135).vol,13)
 assert.equal(targets(bench,135).rm,13)
 assert.equal(targets(bench,175).max,null)
 assert.equal(targets(bench,180).max,1)
 assert.deepEqual([0,1,2,3].map(o=>predict(bench,135,o).push),[12,11,10,8])
 assert.equal(predict(bench,135,2).matched,2)
})
test('estimated 1RM uses Hevy percentages, saturates at 30 and rejects ties',()=>{
 assert.equal(rm(75,10),100);assert.equal(rm(75,31),150)
 assert.equal(targets(bench,175).rm,5);assert.equal(targets(bench,90).rm,null)
 for(let w=1;w<=300;w+=0.5){
  const t=targets(bench,w)
  assert.ok((t.vol-1)*w<=bench.records.vol&&t.vol*w>bench.records.vol)
  if(t.rm){
    assert.ok(rm(w,t.rm)>bench.records.rm)
    if(t.rm>1)assert.ok(rm(w,t.rm-1)<=bench.records.rm)
  }else assert.ok(rm(w,30)<=bench.records.rm)
 }
})
test('warm-up switch changes records only',()=>{
 const warm=indexHistory(demo(),true).get('79D0BB3A')
 assert.equal(targets(warm,135).vol,13)
 assert.equal(warm.records.vol,1710)
 assert.equal(predict(warm,135,0).push,predict(bench,135,0).push)
})
test('ranked attempts really beat their stated record',()=>{
 for(const l of indexHistory(demo(),false).values()){
  const a=opportunities(l,5,0);if(!a)continue
  assert.ok(targets(l,a.w)[a.k]>0 && targets(l,a.w)[a.k]<=a.reps)
 }
})
test('reps only, unsupported assisted lifts and extreme load',()=>{
 const pull=indexHistory(demo(),false).get('pull')
 assert.equal(targets(pull,0).vol,10)
 assert.equal(predict(bench,500,0).base,undefined)
 assert.equal(predict({...pull,type:'bodyweight_assisted'},0,0).base,undefined)
})
test('quoted CSV and kg conversions',()=>{
 const csv='title,start_time,exercise_title,weight_kg,reps,set_type\r\n"Legs, A","12 Dec 2026, 09:00","Leg Press",100,8,normal\n'
 assert.equal(parseCSV(csv)[0].x[0][2][0][0],220.46)
 assert.throws(()=>parseCSV('wrong,header'))
})
test('zero-rep sets excluded, repeated exercise IDs merged within workouts',()=>{
 const lift={index:0,exercise_template_id:'bench',title:'Bench Press',sets:[{weight_kg:100,reps:0,type:'normal'},{weight_kg:50,reps:8,type:'normal'}]}
 const data=compact([{id:'1',start_time:'2026-12-11',exercises:[lift,lift]}])
 const l=indexHistory(data,false).get('bench')
 assert.equal(l.h.length,1);assert.equal(l.records.max,110.23);assert.equal(l.records.sum,1763.68)
})
test('comparison row and demo warm-up switch reproduce the entry text',()=>{
 assert.equal(predict(bench,140,0).push,11)
 assert.equal(targets(bench,140).rm,11)
 assert.equal(targets(bench,140).vol,12)
 assert.equal(targets(indexHistory(demo(),true).get('79D0BB3A'),135).sum,44)
})
test('load every page and refuse duplicate or partial history',async()=>{
 const makePull=(pages)=>runInNewContext(code+'\n;pull',{
  AbortSignal,
  fetch:async(_,opts)=>{let page=JSON.parse(opts.body).page
   return {ok:true,json:async()=>({status:'success',page,page_count:pages.length,workouts:[{id:pages[page-1],exercises:[]}]})}
  }
 })
 const result=await makePull(['a','b','c'])(()=>{})
 assert.equal(result.length,3)
 await assert.rejects(makePull(['a','a'])(()=>{}),/changed during sync/)
})
