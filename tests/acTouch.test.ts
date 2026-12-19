import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { bindInput } from '../src/core/input.ts'

function gestures(t: TestContext) {
  Object.assign(globalThis, { window: new EventTarget(), document: new EventTarget() })
  const surface = (width: number) => {
    const box = { left: 0, top: 0, width, height: width }
    const bounds = t.mock.fn(() => ({ ...box }))
    return Object.assign(new EventTarget(), {
      box, getBoundingClientRect: bounds,
      firstElementChild: { style: { transform: '' } },
      setPointerCapture() {},
      hasPointerCapture: () => false,
      touch(this: EventTarget, type: string, pointerId: number, clientX = 0, clientY = 50) {
        this.dispatchEvent(Object.assign(new Event(type), {
          pointerId, clientX, clientY, button: 0, pointerType: 'touch',
        }))
      },
    })
  }
  const canvas = surface(400), stick = surface(100)
  const input = bindInput(canvas as unknown as HTMLCanvasElement, stick as unknown as HTMLButtonElement)
  t.after(() => {
    input.dispose()
    Reflect.deleteProperty(globalThis, 'document')
    Reflect.deleteProperty(globalThis, 'window')
  })
  return { ...input, canvas, stick }
}

for (const type of ['pointercancel','lostpointercapture']) {
  test(type + ' discards pending camera motion without stopping the other thumb', t => {
    const { canvas, stick, read } = gestures(t)
    stick.touch('pointerdown', 1, 50, 20)
    canvas.touch('pointerdown', 2, 250)
    canvas.touch('pointermove', 2, 350, 90)
    canvas.touch(type, 2)
    assert.deepEqual(read(), { right: 0, forward: 1, lookX: 0, lookY: 0 })
    canvas.touch('pointerdown', 3, 320)
    canvas.touch('pointermove', 3, 312, 60)
    canvas.touch('pointerup', 3)
    canvas.touch('lostpointercapture', 3)
    assert.deepEqual(read(), { right: 0, forward: 1, lookX: -8, lookY: 10 })
  })
}

test('the joystick measures once per gesture and remeasures after a rotation reset', t => {
  const { stick, read, reset } = gestures(t)
  stick.touch('pointerdown', 1, 50)
  for (let x = 51; x <= 80; x++) stick.touch('pointermove', 1, x)
  assert.equal(read().right, 1)
  assert.equal(stick.getBoundingClientRect.mock.callCount(), 1)
  reset()
  stick.box.left = 30
  stick.touch('pointermove', 1, 20)
  stick.touch('pointerdown', 2, 80, 20)
  assert.deepEqual(read(), { right: 0, forward: 1, lookX: 0, lookY: 0 })
  assert.equal(stick.getBoundingClientRect.mock.callCount(), 2)
})
