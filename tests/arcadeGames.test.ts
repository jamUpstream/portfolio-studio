import assert from 'node:assert/strict'
import test from 'node:test'
import { MemoryMatch, PixelRush, StackAttack } from '../src/player/arcadeGames.ts'

test('rush awards 10 per second, catches even a skipped collision frame and stops', () => {
  const rush = new PixelRush()
  rush.tick(1)
  assert.equal(rush.score, 10)
  assert.equal(rush.done, false)
  rush.tick(2)
  assert.equal(rush.done, true)
  const score = rush.score
  rush.tick(10)
  assert.equal(rush.score, score)
})

test('rush can dodge the opening obstacle without leaving the track', () => {
  const rush = new PixelRush()
  for (let i = 0; i < 6; i++) rush.move(1)
  assert.equal(rush.lane, 4)
  rush.tick(2.1)
  assert.equal(rush.done, false)
  for (let i = 0; i < 6; i++) rush.move(-1)
  assert.equal(rush.lane, 0)
})

test('stack trims the overhang, ignores rapid repeats and ends on a miss', () => {
  const stack = new StackAttack()
  stack.tick(.6)
  stack.drop()
  assert.equal(stack.score, 1)
  assert.ok(stack.top.width > 0 && stack.top.width < 100)
  stack.tick(.14)
  stack.drop()
  assert.equal(stack.done, false)
  stack.tick(.02)
  stack.drop()
  assert.equal(stack.done, true)
  assert.equal(stack.score, 1)
})

test('memory hides misses after a delay and prevents self-matches or a third flip', () => {
  const memory = new MemoryMatch()
  const other = memory.deck.findIndex(icon => icon !== memory.deck[0])
  memory.flip(0)
  memory.flip(0)
  assert.equal(memory.score, 0)
  memory.flip(other)
  const third = other === 1 ? 2 : 1
  memory.flip(third)
  assert.equal(memory.visible(third), false)
  assert.equal(memory.visible(other), true)
  memory.tick(1)
  assert.equal(memory.visible(0), false)
  assert.equal(memory.visible(other), false)
})

test('six unique pairs award one time bonus and lock the final score', () => {
  const memory = new MemoryMatch()
  memory.tick(7.8)
  assert.equal(new Set(memory.deck).size, 6)
  for (let i = 0; i < 6; i++) {
    const pair = memory.deck.flatMap((icon, index) => icon === i ? [index] : [])
    assert.equal(pair.length, 2)
    pair.forEach(index => memory.flip(index))
  }
  assert.equal(memory.done, true)
  memory.tick(20)
  assert.equal(memory.score, 1130)
})

test('memory timeout keeps the points earned and blocks further moves', () => {
  const memory = new MemoryMatch()
  memory.flip(memory.deck.indexOf(0))
  memory.flip(memory.deck.lastIndexOf(0))
  memory.tick(60)
  memory.flip(memory.deck.indexOf(1))
  memory.flip(memory.deck.lastIndexOf(1))
  assert.equal(memory.done, true)
  assert.equal(memory.score, 100)
})
