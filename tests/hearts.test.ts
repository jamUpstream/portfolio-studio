import test from 'node:test'
import assert from 'node:assert/strict'
import { heartFeed } from '../src/core/hearts.ts'

const row=(total:number,target='portfolio',revision=total)=>({target,total,revision})
const initial=async()=>[row(4)]
test('ten rapid taps show ten more immediately and save one batch, independent of other projects',async()=>{
  const writes:number[]=[]
  const store=heartFeed(initial,async(id,n)=>{
    writes.push(n)
    return row(n+4,id)
  },()=>{})
  await store.refresh()
  for(let i=1;i<=10;i++){
    store.press('portfolio')
    assert.equal(store.read('portfolio').total,4+i)
  }
  await store.flush()
  assert.deepEqual(writes,[10])
  assert.equal(store.read('portfolio').total,14)
  assert.equal(store.read('portfolio').liked,true)
  assert.equal(store.read('id').total,0)
})
test('more taps during an in-flight save, its realtime echo and a newer broadcast count exactly once',async()=>{
  let finish!:(r:unknown)=>void
  const writes:number[]=[]
  const store=heartFeed(initial,async(_,n)=>{
    writes.push(n)
    if(writes.length===1)return new Promise(resolve=>{finish=resolve})
    return row(7)
  },()=>{})
  await store.refresh()
  store.press('portfolio')
  const request=store.flush()
  store.receive(row(5))
  store.press('portfolio')
  assert.equal(store.read('portfolio').total,6)
  store.receive(row(6))
  finish(row(5))
  await request
  await store.flush()
  assert.deepEqual(writes,[1,1])
  assert.equal(store.read('portfolio').total,7)
  await store.refresh()
  for(const v of [row(3),row(-1),row(.5),row(30,'portfolio',20),null])store.receive(v)
  assert.equal(store.read('portfolio').total,7)
})
test('a response lost after commit retries the same batch without adding an extra heart',async()=>{
  const writes:string[]=[]
  const store=heartFeed(initial,async(_,n,nonce)=>{
    writes.push(nonce)
    if(writes.length===1)throw Error('lost')
    return row(n+4)
  },()=>{})
  await store.refresh()
  for(let i=0;i<10;i++)store.press('portfolio')
  await store.flush()
  assert.equal(store.read('portfolio').status,'retry')
  store.receive(row(14))
  store.press('portfolio')
  await store.flush()
  assert.equal(writes.length,2)
  assert.ok(writes[0])
  assert.equal(writes[0],writes[1])
  assert.equal(store.read('portfolio').total,14)
})
test('large bursts split into unique receipts and targets save independently',async()=>{
  const ids=new Set<string>(), amounts:number[]=[]
  let count=0
  const store=heartFeed(initial,async(target,n,nonce)=>{
    if(target==='other')return row(n,target)
    ids.add(nonce)
    amounts.push(n)
    count+=n
    return row(count,target)
  },()=>{})
  await store.refresh()
  for(let i=0;i<112;i++)store.press('project')
  store.press('other')
  await store.flush()
  assert.deepEqual(amounts,[50,50,12])
  assert.equal(ids.size,3)
  assert.equal(store.read('other').total,1)
  assert.equal(store.read('project').total,112)
})
test('failed initial read retries without casting a vote and invalid replies cannot confirm',async()=>{
  let offline=true
  const store=heartFeed(async()=>{if(offline)throw Error();return []},async()=>({}),()=>{})
  await store.refresh()
  assert.equal(store.read('portfolio').status,'unavailable')
  offline=false
  await store.press('portfolio')
  assert.equal(store.read('portfolio').total,0)
  store.press('portfolio')
  await store.flush()
  assert.equal(store.read('portfolio').status,'retry')
  assert.equal(store.read('portfolio').liked,false)
})
