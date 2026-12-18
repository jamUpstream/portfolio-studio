import assert from 'node:assert/strict'
import test from 'node:test'
import { movePlayer, type Box } from '../src/player/controller.ts'

const origin = { x: 0, z: 0 }
const desk: Box = { minX: 1, maxX: 2, minZ: -1, maxZ: 1 }

function near(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} should be near ${expected}`)
}

test('full stick and diagonal input have the same speed, partial input stays analog', () => {
  const straight = movePlayer(origin, 0, 1, 0, 1)
  const diagonal = movePlayer(origin, 1, 1, 0, 1)
  near(straight.z, -2.15)
  near(diagonal.x, 2.15 / Math.SQRT2)
  near(diagonal.z, -diagonal.x)
  near(movePlayer(origin, 0, -.5, 0, 1).z, 1.075)
  assert.deepEqual(origin, { x: 0, z: 0 })
  assert.deepEqual(movePlayer(straight, 0, 0, Math.PI, 1), straight)
  assert.deepEqual(movePlayer(straight, 1, 1, 0, 0), straight)
})

test('right and forward track the camera through a quarter turn', () => {
  const forward = movePlayer(origin, 0, 1, Math.PI / 2, 1)
  const right = movePlayer(origin, 1, 0, Math.PI / 2, 1)
  near(forward.x, -2.15)
  near(forward.z, 0)
  near(right.x, 0)
  near(right.z, -2.15)
})

test('all four corners block long moves, including the open entrance', () => {
  for (const x of [-1,1]) {
    for (const z of [-1,1]) {
      const corner = movePlayer(origin, x, -z, 0, 10)
      near(corner.x, x * 5.49)
      near(corner.z, z * 3.99)
      assert.deepEqual(movePlayer(corner, x, -z, 0, .016), corner)
    }
  }
})

test('oblique movement keeps its tangential component along walls and desks', () => {
  const wall = movePlayer({ x: -5.4, z: 0 }, -1, 1, 0, .5)
  near(wall.x, -5.49)
  near(wall.z, -1.075 / Math.SQRT2)
  const edge = movePlayer({ x: .6, z: 0 }, 1, -1, 0, .5, [desk])
  near(edge.x, .61)
  near(edge.z, 1.075 / Math.SQRT2)
  assert.ok(movePlayer(edge, -1, 0, 0, .01, [desk]).x < edge.x)
})

test('a long step cannot cross even a thin partition', () => {
  const partition = { ...desk, maxX: 1.001 }
  near(movePlayer(origin, 1, 0, 0, 4, [partition]).x, .61)
  near(movePlayer({ x: 4, z: 0 }, -1, 0, 0, 4, [partition]).x, 1.391)
})

test('round footprint reaches a desk corner without cutting through it', () => {
  const stop = movePlayer({ x: 0, z: 2 }, 1, 1, 0, 1, [desk])
  near(stop.x, 1 - .39 / Math.SQRT2)
  near(stop.z, 1 + .39 / Math.SQRT2)
})

test('two adjacent boxes stop the player at their inside corner in either order', () => {
  const counter = { minX: -1, maxX: 2, minZ: -2, maxZ: -1 }
  for (const boxes of [[desk, counter], [counter, desk]]) {
    const result = movePlayer(origin, 1, 1, 0, 2, boxes)
    near(result.x, .61)
    near(result.z, -.61)
  }
})
