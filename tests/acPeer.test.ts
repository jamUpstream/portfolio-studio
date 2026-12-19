import test from 'node:test'
import assert from 'node:assert/strict'
import { defaultLook } from '../src/player/look.ts'
import { remoteWalk } from '../src/player/remoteWalk.ts'

function sample(x:number,ms:number,room=0) {
  return {id:'1',name:'Guest',look:defaultLook,owner:false,x,z:0,yaw:0,room,seat:0,updated_at:new Date(ms).toISOString()}
}

test('alternating long and short uploads do not accumulate playback delay',()=>{
  for(const hz of [30,60]){
    const walk=remoteWalk(sample(-5,0))
    // At a 200 ms send cadence, alternating upload times produce 360/40 ms gaps.
    let next=1, peak=0
    for(let frame=1;frame<=hz*5;frame++){
      const ms=frame*1000/hz
      const arrival=next*200+(next%2 ? 0 : 160)
      if(ms>=arrival){
        walk.receive(sample(-5+next*.43,arrival))
        next++
      }
      walk.advance(1/hz,false)
      peak=Math.max(peak,ms-(walk.pose.x+5)*1000/2.15)
    }
    assert.ok(peak<500,`${hz} Hz peak lag ${peak.toFixed(1)} ms`)
  }
})

test('sustained 400 ms updates preserve a slow joystick walk',()=>{
  const walk=remoteWalk(sample(0,0))
  for(let frame=1;frame<=240;frame++){
    if(frame%24===0)walk.receive(sample(frame*.8/60,frame*1000/60))
    const speed=walk.advance(1/60,false)*60
    // Allow easing near each confirmed endpoint, but no pauses or catch-up rush.
    if(frame>=60)assert.ok(speed>.3 && speed<.9)
  }
})

test('crossing rooms discards pending steps even at matching coordinates',()=>{
  const walk=remoteWalk(sample(0,0))
  walk.receive(sample(.43,200))
  walk.advance(.1,false)
  walk.receive(sample(.43,400,1))
  assert.equal(walk.pose.x,.43)
  assert.equal(walk.advance(.2,false),0)
})
