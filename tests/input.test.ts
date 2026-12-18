import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { bindInput } from '../src/core/input.ts'

const idle = { right: 0, forward: 0, lookX: 0, lookY: 0 }
function controls(t: TestContext) {
  const win = new EventTarget()
  const doc = Object.assign(new EventTarget(), { hidden: false, activeElement: { tagName: 'BODY', closest: (_selector:string): object | null => null } })
  Object.assign(globalThis, { window: win, document: doc })
  const surface = (width: number) => {
    const captured = new Set<number>()
    return Object.assign(new EventTarget(), {
      hidden: false, firstElementChild: { style: { transform: '' } },
      getBoundingClientRect: () => ({ left: 0, top: 0, width, height: width }),
      setPointerCapture: (id: number) => captured.add(id),
      hasPointerCapture: (id: number) => captured.has(id),
      releasePointerCapture: (id: number) => captured.delete(id),
    })
  }
  const canvas = surface(400), stick = surface(100)
  const input = bindInput(canvas as unknown as HTMLCanvasElement, stick as unknown as HTMLButtonElement)
  t.after(() => {
    input.dispose()
    Reflect.deleteProperty(globalThis, 'document')
    Reflect.deleteProperty(globalThis, 'window')
  })
  const key = (code: string, type = 'keydown', extra = {}) =>
    win.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { code, ...extra }))
  const pointer = (el: EventTarget, type: string, pointerId: number, clientX = 0, clientY = 0, pointerType = 'touch') =>
    el.dispatchEvent(Object.assign(new Event(type), { pointerId, clientX, clientY, pointerType, button: 0 }))
  return { ...input, win, doc, canvas, stick, pointer, key }
}

test('movement keys hold independently and leave typing and browser shortcuts alone', t => {
  const { key, read, doc, canvas } = controls(t)
  assert.ok(!key('KeyW'))
  key('ArrowUp')
  key('KeyW', 'keyup')
  key('KeyD')
  assert.deepEqual(read(), { ...idle, right: 1, forward: 1 })
  key('ArrowLeft')
  key('KeyS')
  assert.deepEqual(read(), idle)
  for (const code of ['ArrowUp', 'ArrowLeft', 'KeyD', 'KeyS']) key(code, 'keyup')
  assert.ok(key('KeyW', 'keydown', { ctrlKey: true }))
  doc.activeElement.tagName = 'TEXTAREA'
  assert.ok(key('ArrowLeft'))
  doc.activeElement.tagName = 'BODY'
  canvas.hidden = true
  assert.ok(key('KeyD'))
  canvas.hidden = false
  assert.deepEqual(read(), idle)
})

test('arrow keys scroll an open project dialog without moving the visitor', t => {
  const {key,doc,read} = controls(t)
  doc.activeElement.closest = selector => selector==='dialog[open]' ? {} : null
  assert.ok(key('ArrowDown'))
  assert.deepEqual(read(),idle)
})

test('a mouse drag anywhere accumulates once and stops after release', t => {
  const { pointer, read, canvas } = controls(t)
  pointer(canvas, 'pointerdown', 1, 10, 20, 'mouse')
  pointer(canvas, 'pointermove', 1, 13, 17, 'mouse')
  pointer(canvas, 'pointermove', 1, 23, 9, 'mouse')
  pointer(canvas, 'pointerup', 1, 23, 9, 'mouse')
  assert.deepEqual(read(), { ...idle, lookX: 13, lookY: -11 })
  pointer(canvas, 'pointermove', 1, 30, 24, 'mouse')
  assert.deepEqual(read(), idle)
})

test('two thumbs can walk and turn independently, including cancellation and lost capture', t => {
  const { pointer, read, canvas, stick } = controls(t)
  pointer(canvas, 'pointerdown', 1, 50, 20)
  assert.ok(!canvas.hasPointerCapture(1))
  pointer(stick, 'pointerdown', 2, 51, 50)
  assert.deepEqual(read(), idle)
  pointer(stick, 'pointermove', 2, 62, 50)
  const analog = read().right
  assert.ok(analog > 0 && analog < 1)
  pointer(stick, 'pointermove', 2, 50, -30)
  assert.equal(stick.firstElementChild.style.transform, 'translate(0px, -25px)')
  pointer(canvas, 'pointerdown', 3, 220, 35)
  pointer(canvas, 'pointermove', 3, 185, 50)
  pointer(stick, 'pointerup', 4)
  assert.deepEqual(read(), { ...idle, forward: 1, lookX: -35, lookY: 15 })
  pointer(canvas, 'lostpointercapture', 3)
  pointer(canvas, 'pointermove', 3, 225, 53)
  assert.deepEqual(read(), { ...idle, forward: 1 })
  pointer(stick, 'pointercancel', 2)
  assert.deepEqual(read(), idle)
  assert.equal(stick.firstElementChild.style.transform, '')
})

test('blur, tab hiding and disposal clear held keys, pending look and stick captures', t => {
  const { key, pointer, read, win, doc, canvas, stick, dispose } = controls(t)
  key('KeyA')
  pointer(stick, 'pointerdown', 1, 50, 20)
  pointer(canvas, 'pointerdown', 2, 300, 195)
  pointer(canvas, 'pointermove', 2, 330, 210)
  win.dispatchEvent(new Event('blur'))
  assert.deepEqual(read(), idle)
  assert.ok(!stick.hasPointerCapture(1) && !canvas.hasPointerCapture(2))
  key('KeyS')
  doc.hidden = true
  doc.dispatchEvent(new Event('visibilitychange'))
  key('KeyW')
  doc.hidden = false
  assert.deepEqual(read(), idle)
  key('KeyA')
  dispose()
  key('KeyD')
  pointer(stick, 'pointerdown', 1, 50, 20)
  assert.deepEqual(read(), idle)
})
