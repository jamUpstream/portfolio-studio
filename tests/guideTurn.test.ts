import test from 'node:test'
import assert from 'node:assert/strict'
import { guideTurns } from '../src/core/guideTurn.ts'
import { defaultLook } from '../src/player/look.ts'

const turn={target:'a',remaining_ms:15000,look:defaultLook}
const flush=()=>new Promise<void>(resolve=>setTimeout(resolve,0))
test('guide waits for a confirmed roster, changes targets and pauses on lost presence',async()=>{
  let calls=0
  const guide=guideTurns(async()=>{calls++; return {...turn,target:calls===1?'a':'b'}})
  try {
    guide.update(undefined,[],false)
    assert.equal(calls,0)
    guide.update('a',['b'],false)
    await flush()
    assert.equal(guide.turn?.target,'a')
    guide.update('a',['b'],false)
    assert.equal(calls,1)
    guide.update('a',['b'],true)
    assert.equal(Boolean(guide.turn),false)
    await flush()
    assert.equal(Boolean(guide.turn),false)
    guide.update('a',['b'],false)
    await flush()
    assert.equal(guide.turn?.target,'b')
    guide.update('a',[],false)
    assert.ok(!guide.turn)
    await flush()
    assert.ok(!guide.turn,'missing target cannot be followed')
    guide.update(undefined,[],false)
    assert.ok(!guide.turn)
  } finally {guide.dispose()}
})

test('a stale answer cannot resurrect an old guide after reconnect or owner takeover',async()=>{
  let finish!:(value:unknown)=>void
  const guide=guideTurns(()=>new Promise(resolve=>{finish=resolve}))
  try {
    guide.update('a',[],false)
    const early=finish
    guide.update(undefined,[],false)
    guide.update('b',[],false)
    early(turn)
    await flush()
    assert.equal(Boolean(guide.turn),false)
    finish({...turn,target:'b',look:{}})
    await flush()
    assert.equal(Boolean(guide.turn),false)
  } finally {guide.dispose()}
})

test('turn deadline refreshes the shared choice without a roster event',async()=>{
  let calls=0
  const guide=guideTurns(async()=>++calls===1?{...turn,remaining_ms:5}:{...turn,target:'b'})
  try {
    guide.update('a',['b'],false)
    await flush()
    assert.equal(guide.turn?.target,'a')
    await new Promise(resolve=>setTimeout(resolve,180))
    assert.equal(guide.turn?.target,'b')
    assert.equal(calls,2)
  } finally {guide.dispose()}
})

test('dismissal switches to the next visitor or to server-timed roaming',async()=>{
  const guide=guideTurns(async paused=>paused
    ? {...turn,target:'b',paused:true}
    : {...turn,remaining_ms:null})
  try {
    guide.update('a',['b'],false)
    await flush()
    assert.ok(await guide.pause())
    assert.equal(guide.turn?.target,'b')
    assert.equal(guide.turn?.paused,true)
  } finally {guide.dispose()}
  const solo=guideTurns(async paused=>paused
    ? {...turn,target:null,remaining_ms:null,paused:true,roaming:true,roam_ms:50000}
    : turn)
  try {
    solo.update('a',[],false)
    await flush()
    assert.ok(await solo.pause())
    assert.equal(solo.turn?.target,null)
    assert.ok(Math.abs(solo.clock()-50000)<200)
    assert.equal(await solo.pause(),false)
  } finally {solo.dispose()}
})
