import test from 'node:test'
import assert from 'node:assert/strict'
import { createAudio, score, tempo, type Cue } from '../src/core/audio.ts'

test('arcade has a separate looping chiptune without changing DJ choices',()=>{
  const phrase=(start:number)=>{
    const events:string[]=[]
    for(let i=0;i<128;i++)score('cabinet',start+i,(voice,key)=>events.push(voice+key))
    assert.ok(events.some(v=>v.startsWith('square')))
    return events
  }
  assert.deepEqual(phrase(0),phrase(128))
})

test('the studio and party scores vary across phrases and repeat cleanly at sixteen bars',()=>{
  const signatures=new Set<string>()
  for (const track of ['studio','party'] as const) {
    assert.equal(tempo[track],track==='party'?112:80)
    const bars=Array.from({length:32},(_,bar)=>{
      const notes:string[]=[]
      for(let i=0;i<16;i++)score(track,16*bar+i,(voice,key,beats,gain)=>{
        assert.ok(Number.isFinite(key) && beats>0 && gain>0 && gain<.25)
        notes.push([i,voice,key,beats,gain].join('/'))
      })
      assert.ok(notes.some(n=>n.includes('/bass/')) && notes.some(n=>n.includes('/keys/')))
      return notes.join(',')
    })
    assert.deepEqual(bars.slice(0,16),bars.slice(16))
    assert.ok(new Set(bars).size>=12)
    signatures.add(bars.join('|'))
  }
  assert.equal(signatures.size,2)
})

test('audio unlocks on demand, respects both mutes, pauses in the background and cleans up',async t=>{
  const doc=Object.assign(new EventTarget(),{hidden:false})
  const starts:number[]=[]
  const param={value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}}
  const node={connect(){},gain:param,frequency:param,delayTime:param,
    setPeriodicWave(){},start(at:number){starts.push(at)},stop(){}}
  let created=0,running=false,closed=false,clock=0
  class Context {
    get currentTime(){return clock}
    sampleRate=24000
    constructor(){created++}
    get state(){return running?'running':'suspended'}
    createGain(){return node}
    createOscillator(){return node}
    createBufferSource(){return node}
    createBuffer(){return {getChannelData:()=>new Float32Array(12000)}}
    createPeriodicWave(){return {}}
    createDelay(){return node}
    async resume(){running=true}
    async suspend(){running=false}
    async close(){closed=true}
  }
  Object.defineProperty(globalThis,'document',{value:doc,configurable:true})
  Object.defineProperty(globalThis,'AudioContext',{value:Context,configurable:true})
  t.after(()=>{Reflect.deleteProperty(globalThis,'document');Reflect.deleteProperty(globalThis,'AudioContext')})
  t.mock.timers.enable({apis:['setInterval','setTimeout']})
  const audio=createAudio()
  audio.mix(1,0,false)
  audio.cue('heart')
  assert.equal(created,0)
  assert.equal(await audio.enable(),true)
  assert.ok(starts.length>0)
  const musicOnly=starts.length
  audio.cue('step')
  assert.equal(starts.length,musicOnly)
  clock=10
  t.mock.timers.tick(100)
  assert.ok(starts.length>musicOnly)
  assert.ok(starts.slice(musicOnly).every(t=>t>=clock && t<clock+.4))
  const studio=starts.length
  audio.mix(1,1,true)
  assert.ok(starts.length>studio)
  for(const track of ['house','island','arcade','studio','party'] as const){
    const before=starts.length
    audio.select({song:{track,revision:1,start:0,duration:0},now:()=>0,load:async()=>assert.fail()})
    assert.ok(starts.length>before,track)
    const scheduled=starts.length
    audio.mix(.5,1,true)
    assert.equal(starts.length,scheduled)
  }
  audio.mix(0,1,true)
  const effects:Cue[]=['step','door','sit','stand','dance','open','heart','ball']
  for(const cue of effects){
    const before=starts.length
    audio.cue(cue)
    assert.ok(starts.length>before)
  }
  const quiet=starts.length
  audio.cue('ball')
  clock+=1
  t.mock.timers.tick(500)
  assert.equal(starts.length,quiet)
  doc.hidden=true
  doc.dispatchEvent(new Event('visibilitychange'))
  t.mock.timers.tick(1000)
  audio.cue('heart')
  assert.equal(starts.length,quiet)
  assert.equal(running,false)
  doc.hidden=false
  doc.dispatchEvent(new Event('visibilitychange'))
  await Promise.resolve()
  assert.equal(running,true)
  audio.mix(1,1,false)
  await audio.enable()
  assert.equal(created,1)
  assert.ok(starts.length>quiet)
  audio.dispose()
  const end=starts.length
  clock+=5
  t.mock.timers.tick(2000)
  assert.equal(closed,true)
  assert.equal(await audio.enable(),false)
  assert.equal(starts.length,end)
})
