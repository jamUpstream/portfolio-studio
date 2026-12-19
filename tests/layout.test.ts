import assert from 'node:assert/strict'
import test from 'node:test'
import { projects } from '../src/data/content.ts'
import { slide } from '../src/player/collision.ts'
import { createLayout, createRooms, doorSide, doorZ, type Layout } from '../src/world/layout.ts'

function fixtures(length: number) {
  return Array.from({length}, (_,i) => ({...projects[i % projects.length]!, id:String(i)}))
}

function checkRoutes(room: Layout) {
  const { desks, halfWidth, about, timeline, obstacles } = room
  assert.equal(halfWidth,6)
  for (const box of obstacles) {
    assert.ok(box.minX > -halfWidth && box.maxX < halfWidth && box.minZ > -4.5 && box.maxZ < 4.5)
  }
  // Walk the real collision solver down the centre then across each aisle.
  const stations = room.index === 0 ? [...desks,about,timeline] : [...desks,...room.benches]
  for (const { approach:{x,z} } of stations) {
    const start = { x:0, z:2.58 }
    const centre = slide(start,0,z-start.z,obstacles,halfWidth)
    const end = slide(centre,x,0,obstacles,halfWidth)
    assert.ok(Math.hypot(end.x-x,end.z-z)<1e-6, JSON.stringify({end,x,z}))
  }
  for (const desk of desks) {
    const stopped = slide(desk.approach,0,-4,obstacles,halfWidth)
    assert.ok(Math.abs(stopped.z - desk.z - .89)<1e-6)
  }
  for (const bench of room.benches) {
    const stopped = slide(bench.approach,0,4,obstacles,halfWidth)
    assert.ok(Math.abs(bench.z - stopped.z - .86)<1e-6)
  }
  for (const side of [-1,1]) {
    const connected = side === -1 ? room.previous || room.partyDoor : room.next
    const arrival = {x:side*4.45,z:doorZ}
    assert.equal(doorSide(arrival,room),0)
    const wall = slide({x:0,z:doorZ},side*100,0,obstacles,halfWidth)
    assert.ok(Math.abs(wall.x) <= halfWidth-.51)
    assert.equal(doorSide(wall,room),connected ? side : 0)
    if (connected) {
      const centre = slide(arrival,-arrival.x,0,obstacles,halfWidth)
      assert.ok(Math.hypot(centre.x,centre.z-doorZ)<1e-6)
    }
  }
}

for (const [length,sizes] of [
  [0,[0,0]], [1,[1,0]], [5,[5,0]], [6,[5,1]], [10,[5,5]], [11,[5,5,1]], [12,[5,5,2]],
] as const) {
  test(length + ' projects have reachable desks and doors in fixed-size rooms', () => {
    const records = fixtures(length)
    const rooms = createRooms(records)
    assert.deepEqual(rooms.map(room => room.desks.length),sizes)
    const desks = rooms.flatMap(room => room.desks)
    assert.deepEqual(desks.map(d => d.project),records)
    assert.deepEqual(desks.map(d => d.number),records.map((_,i) => i+1))
    for (const [i,room] of rooms.entries()) {
      assert.equal(room.index,i)
      assert.equal(room.count,sizes.length)
      assert.equal(room.previous,i>0)
      assert.equal(room.next,i<sizes.length-1)
      assert.equal(room.pots.length,i===0 ? (room.next ? 4 : 6) : 2)
      assert.equal(room.benches.length,i===0 ? 0 : 2)
      assert.equal(room.obstacles.length,room.desks.length+room.pots.length+(i===0 ? 3 : i===1 ? 4 : 2)+Number(room.next)+Number(room.previous || room.partyDoor))
      assert.equal(!!room.counter,i===1)
      assert.equal(!!room.heart,i===1)
      if (i===0) assert.ok(room.about.yaw>0 && room.about.yaw===-room.timeline.yaw)
      checkRoutes(room)
    }
  })
}

test('door detection includes the threshold and excludes points beyond the doorway', () => {
  const middle = createRooms(fixtures(11))[1]!
  for (const side of [-1,1]) {
    assert.equal(doorSide({x:side*5.09,z:doorZ},middle),0)
    for (const direction of [-1,1]) {
      assert.equal(doorSide({x:side*5.1,z:doorZ+direction*.52},middle),side)
      assert.equal(doorSide({x:side*5.1,z:doorZ+direction*.53},middle),0)
    }
  }
})

test('reordering across a boundary moves the project and removing it closes the last door', () => {
  const records = fixtures(11)
  const promoted = records[10]!
  const rooms = createRooms([promoted,...records.slice(0,10)])
  assert.equal(rooms[0]!.desks[0]!.project,promoted)
  assert.equal(rooms[2]!.desks[0]!.project,records[9])
  const smaller = createRooms(records.slice(0,10))
  assert.equal(smaller.length,2)
  assert.equal(smaller[1]!.next,false)
  assert.ok(smaller.every(r => r.desks.every(d => d.project.id !== promoted.id)))
  assert.equal(rooms[1]!.next,true)
})

test('order changes preserve identity and device, including landscape side desks', () => {
  const reordered = [projects[2]!,projects[1]!,projects[3]!,projects[0]!,projects[4]!]
  const layout = createLayout(reordered)
  assert.equal(layout.desks[0]?.project.id,'keysmash')
  assert.equal(layout.desks[0]?.width,2.74)
  assert.equal(layout.desks[3]?.project.name,'Blip')
  assert.deepEqual(layout.desks.map(d => d.number),[1,2,3,4,5])
})
