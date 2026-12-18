import {
  BoxGeometry, BufferAttribute, CanvasTexture, Color, Group, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, PlaneGeometry, SRGBColorSpace, type BufferGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const oak = 0xddb98c, timber = 0xb48660, walnut = 0x744a30, graphite = 0x312f29

// Merge solids within one station so a cutaway never affects its neighbours.
export function joinery() {
  const pieces: BufferGeometry[] = []
  function box(x: number, y: number, z: number, w: number, h: number, d: number,
               tint: number, radius = 0, tilt = 0) {
    const part = radius
      ? new RoundedBoxGeometry(w, h, d, 1, radius)
      : new BoxGeometry(w, h, d).toNonIndexed()
    part.rotateZ(tilt).translate(x, y, z)
    const color = new Color(tint)
    const colors = new Float32Array(part.getAttribute('position').count * 3)
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i)
    part.setAttribute('color', new BufferAttribute(colors, 3))
    pieces.push(part)
  }
  function finish() {
    const mesh = new Mesh(mergeGeometries(pieces), new MeshLambertMaterial({ vertexColors: true }))
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }
  return { box, finish }
}

// Soft ambient contact under the apron, with a darker patch around each foot.
function deskContact(width: number) {
  const plane = new PlaneGeometry(width, 1, 32, 16).rotateX(-Math.PI / 2)
  const points = plane.getAttribute('position')
  const colors = new Float32Array(points.count * 4).fill(1)
  for (let i = 0; i < points.count; i++) {
    const dx = width / 2 - Math.abs(points.getX(i)), dz = .5 - Math.abs(points.getZ(i))
    const distance = (dx - .16) ** 2 + (dz - .16) ** 2
    const fade = Math.max(0, Math.min(1, dx / .21, dz / .21))
    colors[i * 4 + 3] = fade * (.12 + .43 * Math.exp(-distance * 90))
  }
  plane.setAttribute('color', new BufferAttribute(colors, 4))
  const shadow = new Mesh(plane, new MeshBasicMaterial({
    color: 0x523422, transparent: true, depthWrite: false, vertexColors: true,
  }))
  shadow.position.y = .002
  shadow.name = 'Desk contact'
  return shadow
}

export function createDesk(width: number): Group {
  const { box, finish } = joinery()
  box(0, .935, 0, width, .13, 1, oak, .047)
  box(0, .77, -.06, width - .2, .215, .77, timber, .012)
  for (const side of [-1, 1]) {
    for (const z of [-.34, .34]) {
      box(side * (width / 2 - .16), .44, z, .115, .88, .115, timber, .014)
    }
    const x = side * (width - .43) * .25
    box(x, .77, .34, (width - .46) / 2, .19, .07, oak, .014)
    box(x, .77, .406, .21, .036, .065, walnut, .012)
  }
  return new Group().add(finish(), deskContact(width))
}

function cover(phone: boolean, number: number, label: string) {
  const canvas = document.createElement('canvas')
  canvas.width = phone ? 256 : 512
  canvas.height = phone ? 470 : 284
  const { width, height } = canvas
  const ctx = canvas.getContext('2d')!
  const ivory = '#f6efe2', sage = '#849271', charcoal = '#302e27'
  const light = number % 3 === 2
  ctx.fillStyle = light ? ivory : number % 3 === 1 ? sage : charcoal
  ctx.beginPath()
  ctx.roundRect(0, 0, width, height, phone ? 19 : 12)
  ctx.fill()
  if (phone) {
    ctx.fillStyle = '#201f1a'
    ctx.beginPath()
    ctx.roundRect(width / 2 - 29, 17, 58, 13, 6)
    ctx.fill()
  }
  ctx.fillStyle = light ? charcoal : ivory
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `700 ${phone ? 145 : 108}px Schibsted, sans-serif`
  ctx.fillText(String(number).padStart(2, '0'), width / 2, height * .45, width * .84)
  ctx.font = `600 ${phone ? 36 : 27}px Schibsted, sans-serif`
  ctx.fillText(label, width / 2, height * .7, width * .84)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return new MeshBasicMaterial({ map, alphaTest: .5 })
}

export function createDisplay(device: 'phone' | 'browser' | 'window', number: number, label: string): Group {
  const phone = device === 'phone'
  const width = phone ? .639 : 1.76, height = phone ? 1.13 : 1.02
  const { box, finish } = joinery()
  box(0, .04, 0, .55, .08, .37, graphite, .034)
  box(0, .16, 0, .11, .22, .106, graphite, .014)
  box(0, .75, 0, width, height, .14, graphite, .069)
  if (!phone) {
    box(0, .028, .33, .74, .056, .237, 0xeee3d2, .021)
    for (let row = 0; row < 4; row++) {
      for (let key = -6; key <= 6; key++) {
        if (row === 3 && key !== 0 && Math.abs(key) <= 2) continue
        const space = row === 3 && !key
        box(key * .052, .06, .252 + row * .052, space ? .254 : .046, .009, .044, 0xd8c7ae)
      }
    }
  }
  const screen = new Mesh(new PlaneGeometry(width - .066, height - .08), cover(phone, number, label))
  screen.position.set(0, .75, .072)
  screen.name = 'Project cover'
  return new Group().add(finish(), screen)
}
