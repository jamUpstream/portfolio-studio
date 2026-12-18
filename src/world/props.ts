import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide,
  Float32BufferAttribute, FrontSide, LatheGeometry, Mesh, MeshPhongMaterial, TubeGeometry,
  Vector2, Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Bake the v1 still lifes into one draw per prop. Each can fade with its own desk.
function model() {
  const pieces: BufferGeometry[] = []
  function add(shape: BufferGeometry, tint: number, gain = 1) {
    const part = shape.index ? shape.toNonIndexed() : shape
    part.deleteAttribute('uv')
    const color = new Color(tint).multiplyScalar(gain)
    const colors = new Float32Array(part.getAttribute('position').count * 3)
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i)
    part.setAttribute('color', new Float32BufferAttribute(colors, 3))
    pieces.push(part)
  }
  function finish(name: string, size: number, leaves = false) {
    const geometry = mergeGeometries(pieces)
    geometry.computeBoundingBox()
    const scale = size / geometry.boundingBox!.max.y
    geometry.scale(scale, scale, scale)
    // Bake reflected-light falloff at the pot base and between overlapping leaves.
    if (leaves) {
      const positions = geometry.getAttribute('position')
      const colors = geometry.getAttribute('color')
      for (let i=0; i<positions.count; i++) {
        const y = positions.getY(i) / size
        const shade = y < .38 ? .6 + y : .45 + (y-.38)*.98
        for (let c=0; c<3; c++) colors.setComponent(i,c,colors.getComponent(i,c)*shade)
      }
    }
    const mesh = new Mesh(geometry, new MeshPhongMaterial({
      vertexColors: true, side: leaves ? DoubleSide : FrontSide,
      specular: leaves ? 0x30352b : 0x171511, shininess: 18,
    }))
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }
  return { add, finish }
}

function turned(profile: [number, number][], segments = 16) {
  return new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), segments)
}

export function plant(height: number, succulent = false) {
  const { add, finish } = model()
  const r = succulent ? .32 : .145, rim = succulent ? .41 : .255
  add(turned([[.68*r, 0], [.68*r, .016], [.78*r, .02], [.9*r, .055], [r, rim-.015],
    [.99*r, rim], [.92*r, rim], [.89*r, rim-.008], [.89*r, rim-.04]]),
    succulent ? 0xd4ac8d : 0xefe6d6)
  add(new CylinderGeometry(.9*r, .9*r, .009, 16).translate(0, rim-.0295, 0), 0x41392c)

  // Fold each blade down its midrib and turn the two edges up by different amounts.
  const greens = [0x577961, 0x78946f, 0x9ab78b, 0x678b75]
  function leaf(angle: number, y: number, reach: number, rise: number,
    width: number, arch: number, tint: number) {
    const points: number[] = [], indices: number[] = []
    for (let i = 0; i <= 6; i++) {
      const t = i/6
      const spread = (.045 + Math.sin(t*Math.PI)**.65)*width
      for (const side of [-1, 0, 1]) {
        const lift = rise*t + arch*4*t*(1-t) + (.34*Math.abs(side) + .14*side)*spread
        points.push((succulent ? .01 : .093) + reach*t, y + lift, -side*spread)
      }
      if (i < 6) for (const k of [i*3, i*3+1]) indices.push(k, k+3, k+4, k, k+4, k+1)
    }
    const blade = new BufferGeometry()
    blade.setAttribute('position', new Float32BufferAttribute(points, 3))
    blade.setIndex(indices)
    const facets = blade.toNonIndexed()
    facets.computeVertexNormals()
    add(facets.rotateY(angle), greens[tint % 4]!)
  }
  if (succulent) {
    for (const [layer, count] of [8, 6, 4].entries()) {
      for (let i = 0; i < count; i++) {
        leaf(i*Math.PI*2/count + layer*.58, .375, .36-.097*layer,
          .23+.19*layer, .104-.018*layer, .04, layer + i%2)
      }
    }
  } else {
    const stem = 0x586949
    add(new CylinderGeometry(.01, .012, .56, 7).translate(0, .5, 0), stem)
    for (const [i, angle] of [.18, 3.5, 1.68, 5.55, 2.9, 4.47, .26, 3.87, 1.81].entries()) {
      const y = .39+i*.052
      const twig = new CylinderGeometry(.006, .007, .125, 5, 1, true)
      add(twig.rotateZ(-.86).translate(.0465, y-.04, 0).rotateY(angle), stem)
      leaf(angle, y, .263-.014*i, -.036+.027*i, .09-i*.002, .092-.008*i, i)
    }
  }
  return finish(succulent ? 'Succulent' : 'Sage plant', height, true)
}

export function lamp(height: number) {
  const { add, finish } = model()
  const enamel = 0x373b39
  add(turned([[.16, 0], [.17, .008], [.17, .033], [.16, .044],
    [.092, .054], [.039, .055], [.039, .082], [0, .082]]), enamel)
  const arm = new CatmullRomCurve3([
    new Vector3(0, .06, 0), new Vector3(-.045, .64, 0), new Vector3(-.015, .83, 0),
    new Vector3(.096, .96, 0), new Vector3(.218, .98, 0), new Vector3(.282, .957, 0),
  ])
  add(new TubeGeometry(arm, 18, .018, 7), enamel)
  function head(profile: [number, number][]) {
    return turned(profile, 20).rotateZ(.56).translate(.38, .803, 0)
  }
  add(head([[.039, .145], [.039, .194], [.032, .212], [0, .212]]), 0xc19d6a)
  add(head([[.187, .003], [.198, 0], [.205, .008], [.2, .025],
    [.163, .087], [.118, .133], [.078, .155], [.038, .16]]), enamel)
  add(head([[0, -.017], [.106, -.017], [.177, -.009], [.19, .003]]), 0xffe5bb, 2.8)
  return finish('Task lamp', height)
}

export function books(width: number) {
  const { add, finish } = model()
  let bottom = 0
  for (const [w, h, yaw, offset, cloth] of [
    [1, .14, 0, 0, 0x43574e], [.88, .105, .118, -.025, 0xcaaa83], [.8, .155, -.078, .025, 0x8c9e88],
  ] as const) {
    const d = w*.64
    function board(geometry: BufferGeometry, color: number, x: number, y: number, z: number) {
      add(geometry.translate(x, bottom+h/2+y, z).rotateY(yaw).translate(offset, 0, 0), color)
    }
    board(new BoxGeometry(w-.036, h-.032, d-.028), 0xece1c9, 0, 0, -.003)
    board(new RoundedBoxGeometry(w, h, .041, 1, .016), cloth, 0, 0, d/2-.012)
    for (const s of [-1, 1]) {
      board(new BoxGeometry(w, .016, d), cloth, 0, s*(h/2-.008), 0)
      board(new BoxGeometry(.013, h-.035, .003), 0xe4cba6, s*w*.39, 0, d/2+.009)
    }
    bottom += h
  }
  return finish('Clothbound books', width * bottom)
}

export function pencilCup() {
  const { add, finish } = model()
  add(turned([[.075, 0], [.08, .007], [.097, .208], [.095, .212],
    [.086, .212], [.07, .025], [0, .025]]), 0xefe6d6)
  const pencils = [
    [.36, .01, 0xa87346], [.395, -.024, 0x383733], [.34, .02, 0x78946f],
    [.377, -.01, 0xa87346], [.348, .02, 0x383733],
  ] as const
  for (const [i, [length, z, paint]] of pencils.entries()) {
    const shaft = new CylinderGeometry(.014, .014, length, 6)
    add(shaft.translate(0, length/2, 0).rotateZ((2-i)*.11).translate((i-2)*.008, .015, z), paint)
  }
  return finish('Pencil cup', .41)
}
