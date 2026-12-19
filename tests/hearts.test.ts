import test from 'node:test'
import assert from 'node:assert/strict'
import { heartFeed } from '../src/core/hearts.ts'

const initial=async()=>({rows:[],mine:[]})
const row=(total:number,revision:number)=>({target:'portfolio',total,revision})
test('no implicit vote, isolated choices and stale events cannot resurrect an undo',async()=>{
  const store=heartFeed(async()=>({rows:[row(1,1)],mine:['portfolio']}),async()=>assert.fail(),()=>{})
  await store.refresh()
  assert.equal(store.read('portfolio').liked,true)
  assert.equal(store.read('id').liked,false)
  store.receive(row(0,2))
  for (const v of [row(4,1),row(1,1),row(-1,3),row(.5,4),null,{}]) store.receive(v)
  assert.equal(store.read('portfolio').total,0)
})
test('a lost response retries the same intent and rapid presses save once',async()=>{
  const writes:boolean[]=[]
  const store=heartFeed(initial,async(_,liked)=>{
    writes.push(liked)
    if(writes.length===1)throw Error('lost')
    return {...row(liked?1:0,liked?1:2),liked}
  },()=>{})
  await store.refresh()
  await Promise.all([store.press('portfolio'),store.press('portfolio')])
  assert.equal(store.read('portfolio').status,'retry')
  store.receive(row(1,1))
  await store.press('portfolio')
  assert.equal(store.read('portfolio').liked,true)
  await store.press('portfolio')
  assert.deepEqual(writes,[true,true,false])
  assert.equal(store.read('portfolio').total,0)
  assert.equal(store.read('id').total,0)
})
test('a refresh racing a save cannot reset the personal heart or a newer public total',async()=>{
  const store=heartFeed(initial,async()=>({...row(1,1),liked:true}),()=>{})
  await store.refresh()
  const saving=store.press('portfolio')
  store.receive(row(2,2))
  await Promise.all([store.refresh(),saving])
  assert.equal(store.read('portfolio').total,2)
  assert.equal(store.read('portfolio').liked,true)
})
test('failed initial read retries without voting and malformed writes do not confirm',async()=>{
  let offline=true
  const store=heartFeed(async()=>{if(offline)throw Error();return initial()},async()=>({}),()=>{})
  await store.refresh()
  assert.equal(store.read('portfolio').status,'unavailable')
  offline=false
  await store.press('portfolio')
  assert.equal(store.read('portfolio').total,0)
  await store.press('portfolio')
  assert.equal(store.read('portfolio').status,'retry')
  assert.equal(store.read('portfolio').liked,false)
})
