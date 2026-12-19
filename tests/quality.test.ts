import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DirectionalLight, WebGLRenderTarget } from 'three'
import { applyShadows, createQuality } from '../src/core/quality.ts'

const desktop = { touch:false, cores:8, memory:8 }

test('automatic quality uses device hints and caps pixel ratio at the device limit', () => {
  const high = createQuality(desktop)
  assert.equal(high.tier,'high')
  assert.equal(high.ratio(3),2)
  assert.equal(high.ratio(1.25),1.25)
  const phone = createQuality({...desktop,touch:true})
  assert.equal(phone.tier,'medium')
  assert.equal(phone.ratio(3),1.5)
  assert.equal(createQuality({touch:false}).tier,'medium')
  assert.equal(createQuality({...desktop,cores:2}).tier,'low')
  assert.equal(createQuality({...desktop,memory:2}).tier,'low')
})

test('automatic quality drops one tier per sustained slowdown and ignores short stalls', () => {
  const q = createQuality(desktop)
  const run = (fps:number) => {
    let changes = 0
    for (let i=0; i<fps*2; i++) if (q.sample(1/fps)) changes++
    return changes
  }
  run(20)
  run(60)
  run(20)
  q.sample(0) // first frame after visibility resumes
  assert.equal(run(20),0)
  assert.equal(q.tier,'high')
  assert.equal(run(20),1)
  assert.equal(q.tier,'medium')
  assert.equal(run(20)+run(20),1)
  assert.equal(q.tier,'low')
  assert.equal(q.ratio(3),1)
  assert.equal(run(20)+run(20),0)
})

test('manual overrides stay fixed and switching to auto starts fresh at the device tier', () => {
  const q = createQuality({...desktop,touch:true},'high')
  for (let i=0; i<240; i++) assert.equal(q.sample(.05),false)
  assert.equal(q.tier,'high')
  q.set('low')
  assert.equal(q.ratio(2),1)
  q.set('auto')
  assert.equal(q.mode,'auto')
  for (let i=0; i<240; i++) assert.equal(q.sample(1/30),false)
  assert.equal(q.tier,'medium')
})

test('changing shadow resolution or disabling shadows releases old targets only once', () => {
  const renderer = {shadowMap:{enabled:false,needsUpdate:false}}
  const sun = new DirectionalLight()
  const {shadow} = sun
  applyShadows(renderer,sun,'high')
  assert.ok(renderer.shadowMap.enabled && sun.castShadow)
  assert.deepEqual(shadow.mapSize.toArray(),[2048,2048])
  let disposed = 0
  for (const [i,tier] of (['medium','low'] as const).entries()) {
    shadow.map = new WebGLRenderTarget(shadow.mapSize.x,shadow.mapSize.y)
    shadow.map.addEventListener('dispose',()=>disposed++)
    applyShadows(renderer,sun,i===0?'high':'medium')
    assert.equal(disposed,i)
    applyShadows(renderer,sun,tier)
    assert.equal(disposed,i+1)
    assert.equal(shadow.map,null)
    if (tier==='medium') assert.deepEqual(shadow.mapSize.toArray(),[1024,1024])
  }
  assert.equal(renderer.shadowMap.enabled,false)
  assert.equal(sun.castShadow,false)
  applyShadows(renderer,sun,'medium')
  assert.ok(renderer.shadowMap.enabled && renderer.shadowMap.needsUpdate && sun.castShadow)
})

test('shadow updates follow quality without slowing the player or bursting after a pause',()=>{
  const q=createQuality(desktop)
  for(const [tier,hz] of [['high',60],['medium',30],['low',0]] as const){
    q.set(tier)
    assert.equal(q.shadowDue(0),hz>0)
    for(const fps of [24,60,90,120,200]){
      q.shadowDue(0)
      let count=0
      for(let i=0;i<fps;i++)if(q.shadowDue(1/fps))count++
      assert.equal(count,Math.min(fps,hz))
    }
    if(tier==='high'){
      // A 60 Hz display can report 16.6 ms and 16.7 ms on alternating frames.
      const samples=Array.from({length:60},(_,i)=>q.shadowDue(i%3===0?.0166:.0167))
      assert.ok(samples.filter(Boolean).length>=59)
    }
    assert.equal(q.shadowDue(2),hz>0)
    assert.equal(q.shadowDue(.001),false)
  }
})
