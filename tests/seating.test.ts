import assert from 'node:assert/strict'
import test from 'node:test'
import { projects } from '../src/data/content.ts'
import { slide } from '../src/player/collision.ts'
import { nearBench, standSpot } from '../src/player/seating.ts'
import { createLayout } from '../src/world/layout.ts'

test('only the front of a gallery bench offers a seat, up to the collision stop', () => {
  const main = createLayout(projects)
  for (const index of [1,2]) {
    const room = createLayout(projects,index,3)
    assert.equal(nearBench(room,{x:0,z:2.58}),undefined)
    for (const bench of room.benches) {
      const {x,z,approach} = bench
      assert.equal(nearBench(main,approach),undefined)
      assert.equal(nearBench(room,approach),bench)
      assert.equal(nearBench(room,slide(approach,0,2,room.obstacles)),bench)
      for (const dx of [-1.06,0,1.06]) assert.equal(nearBench(room,{x:x+dx,z:2.58}),bench)
      assert.equal(nearBench(room,{x:x+1.6,z:2.58}),undefined)
      assert.equal(nearBench(room,{x,z:z+.3}),undefined)
      assert.equal(nearBench(room,{x,z:z-2}),undefined)
    }
  }
})

test('stand in front of either seat and step around a ball or blocked landing', () => {
  const room = createLayout(projects,1,3)
  for (const bench of room.benches) {
    const {x} = bench
    assert.deepEqual(standSpot(room,bench,[]),{x,z:2.58})
    const ball = {x,z:2.58,radius:.21}
    const exit = standSpot(room,bench,[ball])
    assert.ok(exit && Math.hypot(exit.x-x,exit.z-ball.z)>=.6)
    assert.equal(nearBench(room,exit),bench)
    const box = {minX:x-.16,maxX:x+.16,minZ:2,maxZ:2.8}
    const blocked = {...room,obstacles:[...room.obstacles,box]}
    const alternate = standSpot(blocked,bench,[{...exit,radius:.16}])
    assert.ok(alternate && Math.abs(alternate.x-x)>.55)
    assert.ok(Math.hypot(alternate.x-exit.x,alternate.z-exit.z)>=.55)
    assert.equal(nearBench(room,alternate),bench)
  }
})

test('never return a stand position outside the room or inside an obstacle', () => {
  const room = createLayout([],1,2)
  const bench = room.benches[0]!
  const wall = {minX:-6,maxX:6,minZ:0,maxZ:3.17}
  assert.equal(standSpot({...room,obstacles:[...room.obstacles,wall]},bench,[]),undefined)
  assert.equal(standSpot({...room,halfWidth:2},bench,[]),undefined)
})
