import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const code=['model','data'].map(k=>readFileSync(new URL('../public/'+k+'.js',import.meta.url),'utf8')).join('\n')
const {indexHistory,demo,targets,achieved,nextEstimate,opportunities,taskSet}=runInNewContext(
 code+'\n;({indexHistory,demo,targets,achieved,nextEstimate,opportunities,taskSet})')
const bench=indexHistory(demo(),false).get('79D0BB3A')

test('top set breaks load ties by reps and first set preserves sequence',()=>{
 const sets=[[80,14],[100,5],[100,7],[90,9]]
 assert.equal(taskSet(sets,'peak'),sets[2])
 assert.equal(taskSet(sets,'first'),sets[0])
 assert.equal(taskSet(sets,'second'),sets[1])
})
test('order changes the demo stretch without changing medal arithmetic',()=>{
 const before=targets(bench,135)
 assert.deepEqual([0,1,2,3].map(o=>nextEstimate(bench,135,o).push),[12,11,10,8])
 assert.deepEqual(targets(bench,135),before)
 const first=nextEstimate(bench,135,0,[],'first')
 assert.deepEqual([first.kind,first.low,first.base,first.high],['personal',10,11,12])
})
test('the second forecast uses logged reps and load, undo restores initial forecast',()=>{
 const tally=[],start=nextEstimate(bench,135,0,tally)
 tally.push([135,10])
 const p=nextEstimate(bench,135,0,tally)
 assert.deepEqual([p.kind,p.number,p.base,p.push,p.pairs],['transition',2,8,9,8])
 assert.ok(nextEstimate(bench,155,0,tally).base<p.base)
 assert.ok(nextEstimate(bench,135,0,[[135,6]]).base<p.base)
 tally.pop()
 assert.deepEqual(nextEstimate(bench,135,0,tally),start)
})
test('later sets depend on the last completed set and same-index transitions',()=>{
 const p=nextEstimate(bench,135,0,[[135,10],[135,8]])
 assert.deepEqual([p.kind,p.number,p.pairs],['later',3,8])
 assert.ok(p.base>nextEstimate(bench,135,0,[[135,10],[135,6]]).base)
})
test('a familiar opener cannot drive unsupported heavy or extreme estimates',()=>{
 const p=nextEstimate(bench,175,0,[],'first')
 assert.deepEqual([p.kind,p.roleFits,p.base],['reference',false,4])
 assert.equal(nextEstimate(bench,250,0,[[135,12]]).push,undefined)
 assert.equal(nextEstimate({...bench,recent:bench.recent.slice(0,2)},135,0).kind,'reference')
})
test('strict session and single-set records persist through load changes',()=>{
 assert.equal(achieved(bench,[[135,12]]).size,0)
 assert.deepEqual([...achieved(bench,[[135,13]])].sort(),['rm','vol'])
 const tie=[[135,12],[135,12],[95.5,10]]
 assert.ok(!achieved(bench,tie).has('sum'))
 assert.ok(achieved(bench,[...tie,[100,1]]).has('sum'))
 assert.equal(opportunities(bench,5,0,[[135,13],[180,1]]),undefined)
})
test('warm-up inclusion does not alter personal forecasts',()=>{
 const warm=indexHistory(demo(),true).get(bench.id)
 assert.deepEqual(nextEstimate(bench,135,0,[[135,10]]),nextEstimate(warm,135,0,[[135,10]]))
})
test('reps-only tallies use one unit per rep and assisted forecasts stay hidden',()=>{
 const l=indexHistory([{d:'2026-01-01',x:[['x','Push-up',[[0,10],[0,8]]]]}],false).get('x')
 assert.ok(achieved(l,[[1,10],[1,9]]).has('sum'))
 assert.equal(nextEstimate({...l,type:'bodyweight_assisted'},1,0,[[1,10]]).base,undefined)
})
