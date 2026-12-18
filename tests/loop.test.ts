import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { startLoop } from '../src/core/loop.ts'

function browser(t: TestContext) {
  const page = Object.assign(new EventTarget(), { hidden: false })
  const pending = new Map<number, FrameRequestCallback>()
  let id = 0
  Object.assign(globalThis, {
    document: page,
    requestAnimationFrame(callback: FrameRequestCallback) {
      pending.set(id, callback)
      return id++
    },
    cancelAnimationFrame: (handle: number) => pending.delete(handle),
  })
  t.after(() => {
    for (const key of ['document', 'requestAnimationFrame', 'cancelAnimationFrame']) {
      Reflect.deleteProperty(globalThis, key)
    }
  })

  return {
    pending,
    tick(now: number) {
      assert.equal(pending.size, 1)
      const [callback] = pending.values()
      pending.clear()
      assert.ok(callback)
      callback(now)
    },
    hide(hidden: boolean) {
      page.hidden = hidden
      page.dispatchEvent(new Event('visibilitychange'))
    },
  }
}

test('frame delta starts at zero, uses seconds and caps long stalls at 50 ms', t => {
  const { tick, pending } = browser(t)
  const deltas: number[] = []
  const stop = startLoop(delta => deltas.push(delta))
  tick(0)
  tick(16)
  tick(5016)
  tick(5024)
  stop()
  assert.deepEqual(deltas, [0, 0.016, 0.05, 0.008])
  assert.equal(pending.size, 0)
})

test('hidden tabs cancel work and reset elapsed time on resume', t => {
  const { hide, tick, pending } = browser(t)
  const deltas: number[] = []
  hide(true)
  const stop = startLoop(delta => deltas.push(delta))
  assert.equal(pending.size, 0)
  hide(false)
  tick(30)
  hide(true)
  assert.equal(pending.size, 0)
  hide(false)
  tick(8000)
  tick(8020)
  assert.deepEqual(deltas, [0, 0, 0.02])
  hide(true)
  stop()
  hide(false)
  assert.equal(pending.size, 0)
})

test('stopping inside a frame cancels the next frame and is safe to repeat', t => {
  const { tick, pending } = browser(t)
  const stop = startLoop(() => stop())
  tick(10)
  assert.equal(pending.size, 0)
  stop()
})
