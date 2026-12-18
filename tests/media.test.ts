import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import { showScreen } from '../src/world/media.ts'

function setup(t: TestContext, width = 256, height = 470) {
  const requests: FakeImage[] = []
  class FakeImage {
    src = ''
    crossOrigin = ''
    naturalWidth = 1080
    naturalHeight = 2400
    onload: (() => void) | null = null
    onerror: (() => void) | null = null
    constructor() { requests.push(this) }
    removeAttribute(name: string) { if (name === 'src') this.src = '' }
  }
  const draws: {image: unknown, args: number[], mode: string}[] = []
  const context = {
    globalCompositeOperation: 'source-over',
    fillRect() {},
    drawImage(image: unknown,...args: number[]) {
      draws.push({image,args,mode:this.globalCompositeOperation})
    },
  }
  const canvas = {width:0,height:0,getContext:()=>context}
  Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>canvas}})
  Object.defineProperty(globalThis,'Image',{configurable:true,value:FakeImage})
  t.after(() => {
    Reflect.deleteProperty(globalThis,'document')
    Reflect.deleteProperty(globalThis,'Image')
  })
  const cover = new CanvasTexture({width,height} as HTMLCanvasElement)
  cover.colorSpace = SRGBColorSpace
  cover.anisotropy = 4
  const material = new MeshBasicMaterial({ map:cover, alphaTest:.5 })
  const screen = new Mesh(new PlaneGeometry(), material)
  return {screen,cover,material,requests,draws,canvas}
}

test('the numbered cover remains until the nearby image loads, then returns on departure', t => {
  const {screen,cover,material,requests,draws,canvas} = setup(t)
  assert.equal(requests.length,0)
  const leave = showScreen(screen,'https://example.test/first.png')
  const first = requests[0]!
  assert.equal(requests.length,1)
  assert.equal(first.src,'https://example.test/first.png')
  assert.equal(first.crossOrigin,'anonymous')
  assert.equal(material.map,cover)
  first.onload!()
  assert.equal(first.src,'')
  const replacement = material.map!
  assert.notEqual(replacement,cover)
  assert.equal(replacement.colorSpace,SRGBColorSpace)
  assert.equal(replacement.anisotropy,4)
  assert.equal(replacement.image,canvas)
  assert.deepEqual([canvas.width,canvas.height],[256,470])
  assert.equal(draws[0]?.image,cover.image)
  assert.equal(draws[1]?.mode,'source-atop')
  assert.equal(draws[1]?.image,first)
  const [x,y,w,h] = draws[1]!.args
  assert.ok(x! >= 0 && y! >= 0)
  assert.ok(Math.abs(w!/h! - 1080/2400) < 1e-6)
  let disposed = 0
  replacement.addEventListener('dispose',()=>disposed++)
  leave()
  leave()
  assert.equal(disposed,1)
  assert.equal(material.map,cover)
})

test('an image failure or late load after cancellation cannot replace a newer texture', t => {
  const {screen,cover,material,requests,draws} = setup(t)
  const cancel = showScreen(screen,'missing.png')
  requests[0]!.onerror?.()
  assert.equal(material.map,cover)
  cancel()
  const stop = showScreen(screen,'slow.png')
  const delayed = requests[1]!.onload!
  stop()
  assert.equal(requests[1]!.src,'')
  const leave = showScreen(screen,'fast.png')
  requests[2]!.onload!()
  const loaded = material.map
  assert.notEqual(loaded,cover)
  delayed()
  assert.equal(material.map,loaded)
  assert.equal(draws.length,2)
  leave()
})

test('tearing down a room caps landscape maps and disposes both maps exactly once', t => {
  const {screen,cover,material,requests,canvas} = setup(t,2048,1136)
  const leave = showScreen(screen,'large.png')
  requests[0]!.onload!()
  assert.deepEqual([canvas.width,canvas.height],[512,284])
  let covers = 0, photos = 0
  cover.addEventListener('dispose',()=>covers++)
  material.map!.addEventListener('dispose',()=>photos++)
  // Same order as disposeModels in studio.ts.
  screen.geometry.dispose()
  material.map!.dispose()
  material.dispose()
  leave()
  assert.deepEqual([covers,photos],[1,1])
})

test('removing the geometry aborts a pending request and ignores queued callbacks', t => {
  const {screen,cover,material,requests,draws} = setup(t)
  const leave = showScreen(screen,'pending.png')
  const queued = requests[0]!.onload!
  screen.geometry.dispose()
  assert.equal(requests[0]!.src,'')
  queued()
  assert.equal(material.map,cover)
  assert.equal(draws.length,0)
  leave()
})
