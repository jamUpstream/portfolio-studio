import {
  BufferAttribute, CanvasTexture, Color, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, PlaneGeometry, Shape, SRGBColorSpace,
} from 'three'
import { joinery } from './desks.ts'

function enamelHeart() {
  const shape = new Shape()
  shape.moveTo(0, .59)
  shape.bezierCurveTo(-.32, 1.05, -.98, .86, -.98, .26)
  shape.bezierCurveTo(-.98, -.15, -.52, -.48, 0, -.91)
  shape.bezierCurveTo(.52, -.48, .98, -.15, .98, .26)
  shape.bezierCurveTo(.98, .86, .32, 1.05, 0, .59)
  const geometry = new ExtrudeGeometry(shape, {
    curveSegments: 7, depth: .24, bevelSize: .15, bevelThickness: .15, bevelSegments: 2,
  })
  geometry.center()
  // A permanent rose bevel and a tintable enamel face in one draw.
  const colors = new Float32Array(geometry.getAttribute('position').count * 3).fill(1)
  const rim = new Color(0xc64d54)
  const sides = geometry.groups[1]!
  for (let i = sides.start; i < sides.start + sides.count; i++) rim.toArray(colors, i * 3)
  geometry.setAttribute('color', new BufferAttribute(colors, 3))
  const heart = new Mesh(geometry, new MeshLambertMaterial({ vertexColors: true }))
  heart.scale.setScalar(.23)
  heart.castShadow = true
  heart.name = 'Heart'
  return heart
}

export function createHeartStand(mini: boolean) {
  const root = new Group()
  root.name = 'Heart stand'
  const { box, finish } = joinery()
  const oak = 0xd4a576, walnut = 0x925d3c, sage = 0x71836b, brass = 0xe5b66e
  const base = mini ? 0 : .47
  if (mini) root.scale.setScalar(.5)
  else {
    for (const side of [-1, 1]) {
      for (const z of [-.16, .16]) {
        box(side * .28, .04, z, .076, .08, .076, brass, .009)
        box(side * .258, .27, z, .068, .411, .068, walnut, .006, side * .11)
      }
      box(side * .27, .165, 0, .055, .055, .32, oak)
    }
    box(0, .165, 0, .54, .05, .05, walnut)
  }
  // Oak cabinet, stepped sage and brass bezel, and a socket for the heart.
  box(0, base + .025, 0, .69, .05, mini ? .4 : .45, walnut, .015)
  box(0, base + .174, -.015, .676, .268, .35, oak, .03)
  box(0, base + .174, .16, .622, .23, .035, sage, .015)
  box(0, base + .174, .178, .55, .196, .02, brass, .009)
  box(0, base + .32, 0, .21, .04, .17, sage, .015)
  box(0, base + .38, 0, .061, .114, .061, brass, .009)
  const heart = enamelHeart()
  heart.position.y = base + .638

  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  const face = new Mesh(new PlaneGeometry(.52, .174), new MeshBasicMaterial({ map }))
  face.position.set(0, base + .174, .191)
  root.add(finish(), heart, face)

  let previous: string | undefined
  function update(total: number | undefined, liked: boolean) {
    const count = total !== undefined && Number.isSafeInteger(total) && total >= 0 ? total : undefined
    root.userData.total = count
    root.userData.liked = liked
    heart.material.color.setHex(liked ? 0xf36871 : 0xfff3dc)
    const digits = count === undefined ? '—' : String(count)
    if (digits === previous) return
    previous = digits
    ctx.fillStyle = '#30362e'
    ctx.fillRect(0, 0, 384, 128)
    ctx.fillStyle = '#fff5df'
    ctx.font = '700 ' + Math.min(116, 544 / digits.length) + 'px Schibsted, sans-serif'
    ctx.fillText(digits, 192, 68, 364)
    map.needsUpdate = true
  }
  update(undefined, false)
  return { root, update }
}
