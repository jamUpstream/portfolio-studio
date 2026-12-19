import test from 'node:test'
import assert from 'node:assert/strict'
import { visitRequest, visitFeed } from '../src/core/visits.ts'
import { projects } from '../src/data/content.ts'
import { createLayout } from '../src/world/layout.ts'
import { slide } from '../src/player/collision.ts'

const origin='https://jam-ownstudio.vercel.app'
test('only the interactive production site records page loads, with a new key on deliberate reload',()=>{
  const first=visitRequest(new URL(origin),{})
  assert.ok(first)
  assert.notEqual(visitRequest(new URL(origin),{studioVisit:first})?.p_nonce,first.p_nonce)
  assert.deepEqual(visitRequest(new URL(origin),{studioRetry:true,studioVisit:first}),first)
  for(const url of ['http://localhost:5202','http://127.0.0.1:4188',origin+'?preview=7',origin+'?read',origin+'?owner-editor','https://example.com']){
    assert.equal(visitRequest(new URL(url),{}),undefined)
  }
})
test('a lost response retries the exact request and a reconnect only refreshes totals',async()=>{
  const first=visitRequest(new URL(origin),{})!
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
test('the entrance counter blocks movement through the stand only in Studio 01',()=>{
  const front=createLayout(projects,0,2), next=createLayout(projects,1,2)
  const walk=(layout:typeof front)=>slide({x:1.94,z:1.9},0,1.7,layout.obstacles,layout.halfWidth)
  assert.ok(walk(front).z<2.8)
  assert.ok(walk(next).z>3.5)
})

test('a subscription joining during a write reconciles missed totals without posting twice',async()=>{
  let resolve!:(total:number)=>void
  const pages:unknown[]=[],totals:(number|undefined)[]=[]
  const feed=visitFeed(visitRequest(new URL(origin),{}),async page=>{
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
