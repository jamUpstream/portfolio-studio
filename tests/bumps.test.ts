import assert from 'node:assert/strict'
import test from 'node:test'
import { createBumps } from '../src/player/bumps.ts'

const idle = {x:0,z:2.58}

test('only movement into a ball pushes it, and a reset retains both references', () => {
  const physics = createBumps([],6)
  const [light,heavy] = physics.balls
  const start = structuredClone(physics.balls)
  const near = {x:light.x-.5,z:light.z}
  physics.step(near,near,.05,false)
  physics.step(near,idle,0,false)
  physics.step(near,{...near,x:near.x-.05},.05,false)
  assert.deepEqual(physics.balls,start)
  physics.step(near,{...near,x:near.x+.05},.05,false)
  assert.ok(light.vx>0 && light.x>start[0].x)
  assert.deepEqual(heavy,start[1])
  physics.reset()
  assert.deepEqual(physics.balls,start)
  assert.equal(light,physics.balls[0])
  assert.equal(heavy,physics.balls[1])
})

test('lighter ball rolls farther, settles completely and travels consistently at different frame rates', () => {
  function kick(hz:number, index:0|1) {
    const {balls,step} = createBumps([],6)
    const ball = balls[index]
    const {x,z} = ball
    const foot = (i:number)=>({x:x-.39-ball.radius-.1+2*i/hz,z})
    for (let i=0;i<hz/10;i++) step(foot(i),foot(i+1),1/hz,false)
    const contact = ball.x
    for (let i=0;i<hz*4;i++) step(idle,idle,1/hz,false)
    assert.ok(ball.x>contact && ball.z===z)
    assert.equal(Math.hypot(ball.vx,ball.vz),0)
    return ball.x-x
  }
  const travel = kick(60,0)
  assert.ok(travel>kick(60,1))
  for (const hz of [30,120,200]) assert.ok(Math.abs(travel-kick(hz,0))<.03)
})

test('reduced motion pushes directly and stops existing inertia', () => {
  const {balls:[ball],step} = createBumps([],6)
  const {x,z} = ball
  const foot = (d:number)=>({x:x-.55+d,z})
  step(foot(0),foot(.1),.05,false)
  assert.ok(ball.vx>0)
  const before = ball.x
  step(foot(.1),foot(.2),.05,true)
  assert.ok(ball.x>before)
  assert.equal(Math.hypot(ball.vx,ball.vz),0)
  const stop = ball.x
  step(idle,idle,.05,true)
  assert.equal(ball.x,stop)
})

test('ball contact transfers momentum without overlap', () => {
  const {balls:[a,b],step} = createBumps([],6)
  a.x=b.x-.4
  a.z=b.z
  a.vx=2
  step(idle,idle,.05,false)
  assert.ok(b.vx>0 && a.vx<b.vx)
  assert.ok(b.x-a.x>=a.radius+b.radius-1e-9)
})

test('a pair pinned together at the edge stays separated, even without inertia', () => {
  const {balls:[a,b],step} = createBumps([],6)
  a.x=3.48
  b.x=3.85
  b.z=a.z
  for (let i=0;i<50;i++) step({x:2.93,z:a.z},{x:3.03,z:a.z},.05,true)
  assert.ok(b.x<=3.85 && b.x-a.x>=a.radius+b.radius-1e-9)
})

test('a ball cannot be wedged through the small gap between About and the easel', () => {
  const {balls:[,b],step} = createBumps([
    {minX:-4.9,maxX:-2.94,minZ:2.01,maxZ:3.01},
    {minX:-2.645,maxX:-.815,minZ:2.845,maxZ:3.395},
  ],6)
  b.x=-2.73
  b.z=2.65
  step({x:b.x,z:b.z-.6},{x:b.x,z:b.z-.5},.05,false)
  assert.ok(b.x>=-2.94+b.radius-1e-9)
  assert.ok(Math.hypot(-2.645-b.x,2.845-b.z)>=b.radius-1e-9)
})

test('repeated contact cannot send balls under a desk or into a doorway', () => {
  for (const desks of [[],[{minX:1.5,maxX:2,minZ:1,maxZ:2}]]) {
    const {balls:[ball],step} = createBumps(desks,6)
    const {z} = ball
    for (let i=0;i<300;i++) {
      step({x:ball.x-.54,z},{x:ball.x-.44,z},.05,false)
      assert.ok(ball.x<=(desks.length ? 1.5-ball.radius : 3.85)+1e-9)
      assert.ok(Math.abs(ball.vx)<=4)
    }
    assert.ok(ball.x>1.2)
  }
})
