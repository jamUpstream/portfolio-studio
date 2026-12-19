import test from 'node:test'
import assert from 'node:assert/strict'
import {createUnread,createFeed,readMessage,postWithRetry,type Message} from '../src/player/chat.ts'

const time=Date.parse('2026-12-19T07:20:00Z')
const iso=(ms:number)=>new Date(ms).toISOString()
function row(i:number,minutes=0):Message{
  const id='00000000-0000-4000-8000-'+String(i).padStart(12,'0')
  return {id,player_id:id,name:'Pixel Pickle',owner:false,body:'<b>hi</b>',
    created_at:iso(time+minutes*60000),expires_at:iso(time+minutes*60000+86400000)}
}
test('messages are bounded, plain text and owner identity is consistent',()=>{
  const a=row(1)
  assert.deepEqual(readMessage(a),a)
  for(const patch of [{owner:true},{name:'James Tercenio'},{player_id:'no'},{id:'no'},{body:' '},
    {body:'😀'.repeat(201)},{created_at:'bad'},{expires_at:iso(time+86400001)}]){
    assert.equal(readMessage({...a,...patch}),undefined)
  }
  assert.ok(readMessage({...a,body:'😀'.repeat(200),owner:true,name:'James Tercenio'}))
})
test('merge inserts, acknowledgements and history once, even out of order',()=>{
  const feed=createFeed()
  const a=row(1), b=row(2), c=row(3,1)
  assert.equal(feed.add(c,time+60000),true)
  assert.equal(feed.add(c,time+60000),false)
  for(const x of [b,c,a])feed.add(x,time+60000)
  assert.deepEqual(feed.list(),[a,b,c])
  assert.equal(feed.add(a,time+86400000),false)
})
test('each post expires on its own boundary, including after sleep and stale reads',()=>{
  const feed=createFeed(), a=row(1), b=row(2,3)
  feed.add(a,time)
  feed.add(b,time+180000)
  const boundary=time+86400000
  assert.equal(feed.expire(boundary-1),false)
  assert.equal(feed.expire(boundary),true)
  assert.deepEqual(feed.list(),[b])
  assert.equal(feed.add(a,boundary),false)
  assert.equal(feed.expire(boundary+179999),false)
  assert.equal(feed.expire(boundary+180000),true)
  assert.deepEqual(feed.list(),[])
})
test('a lost response retries the same nonce, a rejected post is never retried automatically',async()=>{
  const calls:string[]=[]
  const post=postWithRetry(async(nonce,body)=>{
    calls.push(nonce)
    if(calls.length===1)throw new TypeError('network')
    if(body==='slow')throw new Error('rate')
    return row(1)
  })
  await post('first')
  assert.equal(calls.length,2)
  assert.equal(calls[0],calls[1])
  await assert.rejects(post('slow'),/rate/)
  assert.equal(calls.length,3)
  assert.notEqual(calls[1],calls[2])
})

test('unread totals exclude history, self and muted senders and count each incoming ID once',()=>{
  const counter=createUnread()
  const past=row(1), me=row(2,1), a=row(3,2), b=row(4,2), quiet=row(5,3)
  const muted=new Set([quiet.player_id])
  assert.equal(counter.update([past],muted,me.player_id),0)
  assert.equal(counter.update([past,me,a,b,b,quiet],muted,me.player_id),2)
  assert.equal(counter.update([past,me,a,b,quiet],muted,me.player_id),2)
  counter.clear()
  assert.equal(counter.update([past,me,a,b,quiet],new Set(),me.player_id),0)
})

test('expiry and muting remove unread IDs, and loading earlier pages never creates alerts',()=>{
  const counter=createUnread(), muted=new Set<string>()
  const a=row(4), b=row(5,1), c=row(6,1)
  assert.equal(counter.update([],muted,'self'),0)
  assert.equal(counter.update([a,b,c],muted,'self'),3)
  assert.equal(counter.update([b,c],muted,'self'),2)
  muted.add(b.player_id)
  assert.equal(counter.update([b,c],muted,'self'),1)
  counter.clear()
  assert.equal(counter.update([row(1,-5),b,c],muted,'self',true),0)
  assert.equal(counter.update([b,c,row(7,2)],muted,'self'),1)
})
