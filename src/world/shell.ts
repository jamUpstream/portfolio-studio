import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute,
  Group, MathUtils, Mesh, MeshBasicMaterial, MeshLambertMaterial, SphereGeometry,
  Line3, PointLight, Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Layout } from './layout.ts'

// Studio 01 opens to the south (+Z). Coordinates are in metres, with the floor at Y=0.
export function createShell(halfWidth = 6, layout?: Layout) {
  const extra = halfWidth - 6
  const width = halfWidth * 2
  const shell = new Group()
  shell.name = 'Studio shell'
  const pieces: BufferGeometry[] = []
  const cutaways: ((eye: Vector3) => void)[] = []
  const sight = new Line3()
  const plaster = 0xefe9db, ivory = 0xfff9e9, oak = 0xddb98c, timber = 0xb48660
  const dark = 0x32322b

  function part(shape: BufferGeometry, x: number, y: number, z: number, tint: number, hasSill = true) {
    const geo = shape.index ? shape.toNonIndexed() : shape
    geo.translate(x, y, z)
    const points = geo.getAttribute('position')
    const colors = new Float32Array(points.count * 3)
    const color = new Color(tint)
    for (let i = 0; i < points.count; i++) {
      // A soft wash of occlusion where plaster meets the posts, sill and floor.
      const px = Math.abs(points.getX(i)), py = points.getY(i), pz = points.getZ(i)
      const corner = Math.max(halfWidth - px, 4.5 + pz)
      const sill = px > halfWidth-.05 ? 1.3 : 1.1
      const shade = tint === plaster
        ? 1 - .22 * Math.exp(-Math.abs(py - .2) * 6)
            - Number(hasSill) * .24 * Math.exp(-Math.abs(py - sill) * 7) * (pz < -4.45 && px < 4.26+extra || px >= halfWidth-.05 && Math.abs(pz)<2.6 ? 1 : 0)
            - .27 * Math.exp(-Math.max(0,corner) * 2.5)
            - .17 * Math.exp(-Math.abs(px - extra - 4.12) * 4) * (py > 1.11 && pz < -4.45 ? 1 : 0)
            - .16 * Math.exp(-Math.abs(py - 5.15) * 4)
        : 1
      colors[i*3] = color.r * shade
      colors[i*3+1] = color.g * shade
      colors[i*3+2] = color.b * shade
    }
    geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
    pieces.push(geo)
  }

  function beam(x: number, y: number, z: number, w: number, h: number, d: number, tint = oak) {
    const radius = Math.min(.022, Math.min(w,h,d) * .18)
    part(new RoundedBoxGeometry(w, h, d, 1, radius), x, y, z, tint)
  }

  function wall(x: number, y: number, z: number, w: number, h: number, d: number) {
    part(new BoxGeometry(w,h,d, Math.ceil(w*3), Math.ceil(h*6), Math.ceil(d*3)), x,y,z,plaster)
  }

  // Each obstruction gets a single batch. A cutaway still casts its sun shadow.
  function batch(name: string, clearance?: (eye: Vector3) => number) {
    const material = new MeshLambertMaterial({vertexColors: true})
    const mesh = new Mesh(mergeGeometries(pieces), material)
    pieces.length = 0
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = true
    shell.add(mesh)
    if (clearance) cutaways.push(eye => {
      const opacity = MathUtils.smoothstep(clearance(eye), .46, 1.18)
      material.opacity = opacity
      material.transparent = opacity < 1
      material.depthWrite = opacity === 1
      material.colorWrite = opacity > 0
    })
    return mesh
  }

  // North window, deep reveals and a stepped oak sill.
  wall(0, .55, -4.62, width+.48, 1.1, .24)
  wall(0, 5.15, -4.62, width+.48, .9, .24)
  beam(0, .11, -4.465, width, .22, .09)
  beam(0, .228, -4.45, width, .036, .098, timber)
  beam(0, 1.037, -4.418, 8.46+extra*2, .135, .29, timber)
  beam(0, 1.123, -4.38, 8.55+extra*2, .09, .5)
  const bays = Math.round(4+extra)
  for (let i = -bays; i <= bays; i++) {
    beam(i*(4+extra)/bays, 2.9, -4.57, i%2 ? .055 : .108, 3.6, .16, ivory)
  }
  for (const y of [1.18, 3.56, 4.67]) beam(0, y, -4.546, 8.16+extra*2, .075, .18, ivory)
  beam(0, 4.821, -4.367, width, .226, .34, timber)
  beam(0, 4.672, -4.403, 8.53+extra*2, .081, .27)

  for (const side of [-1,1]) {
    wall(side*(5.12+extra), 2.9, -4.62, 2.24, 3.6, .24)
    beam(side*(4.115+extra), 2.904, -4.4, .205, 3.605, .28)
    beam(side*(5.91+extra), 2.78, -4.41, .233, 5.56, .235, timber)
  }
  batch('North window', eye => 4.5 + eye.z)

  // Keep the camera cutaway material when changing the geometry of a wall.
  function replaceWall(mesh: Mesh, name: string) {
    mesh.geometry.dispose()
    mesh.geometry = mergeGeometries(pieces)
    pieces.length = 0
    mesh.name = name
  }
  const sides = [-1,1].map(side => {
    const x = side*(halfWidth+.12)
    const direction = side < 0 ? 'West' : 'East'
    function build(connected: boolean) {
      if (connected) {
        // A shared wall has neither a sill nor its baked shadow.
        part(new BoxGeometry(.24,5.6,9,1,34,27),x,2.8,0,plaster,false)
      } else {
        wall(x, .65, 0, .24, 1.3, 9)
        wall(x, 5.05, 0, .24, 1.1, 9)
        for (const z of [-3.5,3.5]) wall(x, 2.9, z, .24, 3.2, 2)
        for (const z of [-2.5,-1.25,0,1.25,2.5]) {
          beam(x, 2.9, z, .25, 3.2, z === 0 ? .12 : .08)
        }
        for (const y of [1.31,3.55,4.52]) beam(x, y, 0, .34, .103, 5.13)
        beam(side*(5.97+extra), 1.27, 0, .34, .123, 5.31)
      }
      beam(side*(halfWidth-.03), .11, 0, .095, .22, 9)
      beam(side*(halfWidth-.03), .228, 0, .11, .036, 9, timber)
    }
    const connects = (room?: Layout) => !!(side < 0 ? room?.previous || room?.partyDoor : room?.next)
    const name = (solid:boolean) => direction + (solid ? ' wall' : ' window')
    let solid = connects(layout)
    build(solid)
    const mesh = batch(name(solid), eye => halfWidth - side*eye.x)
    return (room: Layout) => {
      if (solid === connects(room)) return
      solid = connects(room)
      build(solid)
      replaceWall(mesh,name(solid))
    }
  })
  // Only the first room has a framed entrance facing the lawn.
  let entrance = !layout?.index
  function buildSouth() {
    if (entrance) {
      for (const side of [-1,1]) {
        wall(side*(3.65+extra/2), 2.8, 4.62, 4.7+extra, 5.6, .24)
        beam(side*(3.65+extra/2), .11, 4.465, 4.7+extra, .22, .09)
        beam(side*1.35, 1.81, 4.48, .21, 3.62, .25)
        // Exterior casing and plank wainscot stay in the entrance cutaway batch.
        beam(side*1.35,1.81,4.78,.21,3.62,.22)
        beam(side*3.27,2.68,4.78,.16,5.36,.16,timber)
        beam(side*2.31,.56,4.75,1.8,1.12,.075,0x869176)
        for(let i=1;i<6;i++)beam(side*(1.43+i*.29),.56,4.795,.019,1.04,.02,0x626f55)
        for(const y of [.09,1.12])beam(side*2.32,y,4.8,1.82,.106,.13)
        const x=side*2.31
        beam(x,2.21,4.8,.23,.62,.11,0x63432e)
        beam(x,2.17,4.96,.27,.39,.21,0xffdf91)
        for(const edge of [-1,1]) {
          beam(x+.128*edge,2.17,5.06,.031,.42,.038,0x544331)
          beam(x,2.17+edge*.21,4.96,.35,.06,.33,0x544331)
        }
        beam(x,2.46,4.96,.19,.11,.2,0x976638)
      }
      wall(0, 4.6, 4.62, 2.6, 2, .24)
      beam(0, 3.61, 4.44, 3.03, .24, .28, timber)
      beam(0,3.61,4.82,3.08,.24,.28,timber)
      beam(0,3.76,4.83,3.21,.074,.32)
    } else {
      wall(0, 2.8, 4.62, width, 5.6, .24)
      beam(0, .11, 4.465, width, .22, .09)
      beam(0, .228, 4.45, width, .036, .098, timber)
    }
    for (const side of [-1,1]) {
      beam(side*(5.89+extra), 2.78, 4.4, .22, 5.56, .24, timber)
    }
    return entrance ? 'Entry' : 'South wall'
  }
  const south = batch(buildSouth(), eye => entrance && sight.end.z>4.6 ? eye.z-4.74 : 4.5-eye.z)
  function setRoom(room: Layout) {
    for (const update of sides) update(room)
    if (entrance === !room.index) return
    entrance = !room.index
    replaceWall(south,buildSouth())
  }
  for (const side of [-1,1]) {
    beam(side*(4.13+extra), 5.38, 0, .245, .45, 9.08, timber)
    beam(side*(5.88+extra), 5.15, 0, .26, .31, 9, timber)
  }
  part(new BoxGeometry(width+.45,.18,9.4),0,5.69,0,ivory)
  for (const z of [-4.36,-2.2,1.45,4.35]) beam(0, 5.12, z, width+.12, .24, .27, timber)
  batch('Roof')

  // Cord, brass socket and shade. The bright underside is independent of daylight.
  const bulbs = new Group()
  bulbs.visible = false
  shell.add(bulbs)
  const lamps = Math.floor((halfWidth-1)/3.1)
  for (let i=-lamps; i<=lamps; i++) {
    if (!i && (layout?.party || layout?.court)) continue
    const x = i*3.1
    const y = x === 0 ? 3.94 : 3.55
    const z = -2.2
    part(new CylinderGeometry(.015,.015,5-y,8), x,(5+y)/2,z,dark)
    part(new CylinderGeometry(.067,.079,.215,16), x,y+.23,z,0xc89255)
    part(new CylinderGeometry(.11,.11,.055,16), x,4.985,z,dark)
    part(new CylinderGeometry(.112,.445,.34,32), x,y,z,x === 0 ? dark : 0x829987)
    part(new CylinderGeometry(.444,.448,.027,32), x,y-.17,z,x === 0 ? dark : 0x829987)
    // Check the entire view to the beanie, including cords above the shade.
    const pendant = new Vector3(x,y-.18,z)
    const nearest = new Vector3()
    const pendantMesh = batch('Pendant', eye => {
      sight.closestPointToPoint(pendant, true, nearest)
      const toHead = nearest.distanceTo(pendant) - .25
      const toCord = Math.hypot(eye.x-x, eye.z-z, Math.max(0,y-.3-eye.y))
      return Math.min(toHead, toCord)
    })
    const light = new MeshBasicMaterial({color: 0xffe9bb})
    // A short, soft wash lights the desks below without another shadow pass.
    const bulb = new PointLight(0xffce91, 6, 5.4, 1.6)
    bulb.position.set(x, y-.44, z)
    bulbs.add(bulb)
    shell.add(new Mesh(mergeGeometries([
      new CylinderGeometry(.434,.434,.018,32).translate(x,y-.187,z),
      new SphereGeometry(.093,16,12).translate(x,y-.18,z),
    ]), light))
    cutaways.push(() => {
      const shade = pendantMesh.material
      light.opacity = shade.opacity
      light.transparent = shade.transparent
      light.depthWrite = shade.depthWrite
      light.colorWrite = shade.colorWrite
    })
  }
  function updateCutaway(eye: Vector3, visitor?: Vector3) {
    sight.start.copy(eye)
    if (visitor) sight.end.copy(visitor).setY(1.72)
    else sight.end.set(0, 1.72, 2.58)
    for (const update of cutaways) update(eye)
  }
  return { shell, bulbs, updateCutaway, setRoom }
}
