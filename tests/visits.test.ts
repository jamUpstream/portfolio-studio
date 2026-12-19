import test from 'node:test'
import assert from 'node:assert/strict'
import { visitRequest, visitFeed } from '../src/core/visits.ts'
import { projects } from '../src/data/content.ts'
import { createLayout } from '../src/world/layout.ts'
import { slide } from '../src/player/collision.ts'

const origin='https://jam-ownstudio.vercel.app'
const production=new URL(origin)
function browser(){
  const data=new Map<string,string>()
  return {getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>data.set(key,value)}
}
test('CMS retries, previews and noninteractive pages skip even the browser key',()=>{
  const store=browser()
  assert.equal(visitRequest(production,true,store),undefined)
  for(const url of ['http://localhost:5202','http://127.0.0.1:4188',origin+'?preview=7',origin+'?read',origin+'?owner-editor','https://example.com']){
    assert.equal(visitRequest(new URL(url),false,store),undefined)
  }
  assert.equal(store.getItem('studio.visitKey'),null)
})
test('same-browser tabs reuse one nonce, skip reloads after acknowledgement and count again at expiry',async()=>{
  const store=browser()
  const first=visitRequest(production,false,store)!
  assert.ok(first)
  assert.equal(visitRequest(production,false,store)?.p_nonce,first.p_nonce)
  assert.notEqual(visitRequest(production,false,browser())?.p_nonce,first.p_nonce)
  const feed=visitFeed(first,async()=>73,()=>{},store)
  const start=Date.now()
  try { await feed.refresh() } finally { feed.dispose() }
  const later=Date.now()+30*60_000
  assert.equal(visitRequest(production,false,store,start+30*60_000-1),undefined)
  const next=visitRequest(production,false,store,later)
  assert.equal(next?.p_nonce,first.p_nonce)
  assert.equal(next?.p_started_at,new Date(later).toISOString())
})
test('blocked browser storage is read-only, and a rejected response never starts the cooldown',async()=>{
  const blocked={getItem:()=>null,setItem:()=>{throw Error('storage denied')}}
  assert.equal(visitRequest(production,false,blocked),undefined)
  const store=browser()
  const first=visitRequest(production,false,store)!
  const feed=visitFeed(first,async()=>null,()=>{},store)
  try { await feed.refresh() } finally { feed.dispose() }
  assert.equal(visitRequest(production,false,store)?.p_nonce,first.p_nonce)
})
test('a lost response retries the exact request and a reconnect only refreshes totals',async()=>{
  const first=visitRequest(production,false,browser())!
  const seen:unknown[]=[], totals:(number|undefined)[]=[]
  const feed=visitFeed(first,async page=>{
    seen.push(page)
    if(seen.length===1)throw Error('response lost')
    return 27
  },n=>totals.push(n))
  try{
    await feed.refresh()
    await feed.refresh()
    feed.receive(28)
    await feed.refresh()
    assert.deepEqual(seen,[first,first,undefined])
    assert.equal(totals.at(-1),28)
  }finally{feed.dispose()}
})
test('unknown or malformed totals cannot display a false zero, and stale reads cannot roll back live data',async()=>{
  const shown:(number|undefined)[]=[]
  const feed=visitFeed(undefined,async()=>null,n=>shown.push(n))
  try{
    await feed.refresh()
    for(const invalid of [null,-1,1.2,{},'0',Number.MAX_SAFE_INTEGER+1])feed.receive(invalid)
    assert.equal(shown.at(-1),undefined)
    feed.receive(0)
    feed.receive(2450)
    feed.receive(23)
    assert.deepEqual(shown.slice(-2),[0,2450])
  }finally{feed.dispose()}
})
test('only Studio 02 has a solid visit stand even if it has no projects',()=>{
  const front=createLayout(projects,0,3), next=createLayout([],1,3)
  assert.equal(front.counter,undefined)
  assert.equal(createLayout([],2,3).counter,undefined)
  assert.ok(next.counter)
  const {x,z}=next.counter
  const sign=Math.sign(z)||1
  const end=slide({x,z:z-sign*1.2},0,sign*1.2,next.obstacles,next.halfWidth)
  assert.ok((z-end.z)*sign>.39)
})

test('a subscription joining during a write reconciles missed totals without posting twice',async()=>{
  let resolve!:(total:number)=>void
  const pages:unknown[]=[],totals:(number|undefined)[]=[]
  const feed=visitFeed(visitRequest(production,false,browser()),async page=>{
    pages.push(page)
    if (!page) return 16
    return new Promise<number>(done=>{resolve=done})
  },value=>totals.push(value))
  try {
    const first=feed.refresh()
    void feed.refresh()
    resolve(15)
    await first
    await new Promise(done=>setTimeout(done,0))
    assert.equal(pages.length,2)
    assert.equal(pages[1],undefined)
    assert.equal(totals.at(-1),16)
  }finally{feed.dispose()}
})
