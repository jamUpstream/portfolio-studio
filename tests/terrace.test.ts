import assert from 'node:assert/strict'
import test from 'node:test'
import {createGate, terracePosition} from '../src/player/terrace.ts'
import {movePlayer} from '../src/player/controller.ts'

test('enter, close outside, reopen and return without clipping the double doors',()=>{
  const gate=createGate()
  let p={x:0,z:2.58}
  const walk=(direction:number)=>p=movePlayer(p,0,direction,0,2,[],6,gate)
  assert.equal(gate.action(p),undefined)
  walk(-1)
  assert.ok(p.z<=4)
  assert.equal(gate.action(p),'openDoors')
  assert.ok(gate.toggle(p))
  gate.step(.2,false)
  assert.ok(gate.angle>0 && gate.angle<Math.PI/2)
  assert.ok(!gate.toggle(p))
  walk(-1)
  assert.ok(p.z<=4)
  gate.step(1,false)
  assert.equal(gate.action({x:0,z:4.55}),'clearDoors')
  assert.ok(!gate.toggle({x:0,z:4.55}))
  walk(-1)
  assert.ok(p.z>=6.7 && p.z<=7.15)
  assert.equal(gate.action(p),'closeDoors')
  assert.ok(gate.toggle(p))
  gate.step(0,true)
  walk(1)
  assert.ok(p.z>=5.05)
  assert.equal(gate.action(p),'stepBack')
  walk(-1)
  assert.ok(gate.toggle(p))
  gate.step(0,true)
  walk(1)
  assert.ok(p.z<4)
})

test('rails, side walls, planters and doorway bound every network position',()=>{
  const gate=createGate()
  assert.ok(gate.toggle({x:0,z:3.6}))
  gate.step(1,false)
  for(const side of [-1,1]){
    let p={x:0,z:3.6}
    for(const [x,z] of [[0,-1],[side,0],[0,1],[-side,1],[side,-1],[-side,-1]] as const){
      for(let i=0;i<110;i++){
        p=movePlayer(p,x,z,0,.016,[],6,gate)
        assert.ok(terracePosition(p.x,p.z),JSON.stringify(p))
        if(p.z>4 && p.z<5.05)assert.ok(Math.abs(p.x)<=.9)
        if(Math.abs(p.x)>1.75)assert.ok(p.z<6.74)
      }
    }
    assert.ok(movePlayer({x:side*2,z:3.4},0,-1,0,5,[],6,gate).z<=4)
  }
  assert.ok(movePlayer({x:0,z:3},0,-1,0,5).z<=4)
})
