import assert from 'node:assert/strict'
import test from 'node:test'
import { projects } from '../src/data/content.ts'
import { slide } from '../src/player/collision.ts'
import { nearestDesk } from '../src/player/triggers.ts'
import { createLayout, createRooms } from '../src/world/layout.ts'

test('each desk is reachable from its approach, a diagonal and the collision stop', () => {
  const room = createLayout(projects)
  assert.equal(nearestDesk(room,{x:0,z:2.58}),undefined)
  for (const desk of room.desks) {
    assert.equal(nearestDesk(room,desk.approach),desk)
    const inward = desk.x > 0 ? -1 : 1
    const diagonal = {x:desk.x + inward*.85,z:desk.approach.z+.3}
    assert.equal(nearestDesk(room,diagonal),desk)
    const stopped = slide(desk.approach,0,-3,room.obstacles)
    assert.equal(nearestDesk(room,stopped),desk)
    assert.equal(nearestDesk(room,stopped,desk.project.id),desk)
    assert.equal(nearestDesk(room,{x:desk.x,z:desk.z-.95},desk.project.id),undefined)
    assert.equal(nearestDesk(room,{x:desk.x,z:desk.z+.4},desk.project.id),undefined)
  }
})

test('exit margin keeps an active card stable without extending the entry radius', () => {
  const room = createLayout(projects.slice(0,1))
  const desk = room.desks[0]!
  const {x,z} = desk.approach
  assert.equal(nearestDesk(room,{x,z:z+1}),desk)
  assert.equal(nearestDesk(room,{x,z:z+1.2}),undefined)
  assert.equal(nearestDesk(room,{x,z:z+1.2},desk.project.id),desk)
  assert.equal(nearestDesk(room,{x,z:z+1.4},desk.project.id),undefined)
})

test('overlap picks the nearest, breaks ties by ID and tolerates small midpoint jitter', () => {
  const room = createLayout(projects.slice(0,2))
  const left = room.desks[0]!, right = room.desks[1]!
  left.x = left.approach.x = -.8
  right.x = right.approach.x = .8
  const z = left.approach.z
  const tied = left.project.id < right.project.id ? left : right
  assert.equal(nearestDesk(room,{x:0,z}),tied)
  room.desks.reverse()
  assert.equal(nearestDesk(room,{x:0,z}),tied)
  assert.equal(nearestDesk(room,{x:.02,z},left.project.id),left)
  assert.equal(nearestDesk(room,{x:-.02,z},right.project.id),right)
  assert.equal(nearestDesk(room,{x:.25,z},left.project.id),right)
  assert.equal(nearestDesk(room,{x:-.25,z},right.project.id),left)
})

test('intervening furniture blocks both straight and oblique approaches, including active cards', () => {
  const room = createLayout(projects.slice(0,1))
  const desk = room.desks[0]!
  const {x,z} = desk.approach
  const obstacle = {minX:x-.15,maxX:x+.15,minZ:z-.5,maxZ:z-.45}
  room.obstacles.push(obstacle)
  assert.equal(nearestDesk(room,desk.approach,desk.project.id),undefined)
  const diagonal = {x:x+.8,z}
  assert.equal(nearestDesk(room,diagonal),desk)
  obstacle.minX += .35
  obstacle.maxX += .35
  assert.equal(nearestDesk(room,diagonal),undefined)
  assert.equal(nearestDesk(room,desk.approach),desk)
})

test('a previous UUID never selects a removed desk, a distant desk or one in another room', () => {
  const [first,second] = createRooms([...projects,{...projects[0]!,id:'sixth'}])
  const center = first!.desks[2]!
  const id = center.project.id
  assert.equal(nearestDesk(second!,center.approach,id)?.project.id,'sixth')
  assert.equal(nearestDesk(createLayout([]),center.approach,id),undefined)
  const reordered = createLayout([projects[2]!,projects[1]!,projects[0]!,...projects.slice(3)])
  assert.equal(nearestDesk(reordered,center.approach,id)?.project.id,projects[0]!.id)
  assert.equal(nearestDesk(reordered,reordered.desks[0]!.approach)?.project.id,id)
})
