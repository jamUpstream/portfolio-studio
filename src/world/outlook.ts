import {
  BackSide, BufferGeometry, Color, Float32BufferAttribute, Group, IcosahedronGeometry,
  Mesh, MeshBasicMaterial, Points, PointsMaterial, SphereGeometry, Vector3,
} from 'three'

/** A pale ridge beyond the glass, with scattered treetops framing the view. */
export function createOutlook(): Group {
  const positions: number[] = []
  const colors: number[] = []
  const shape = new IcosahedronGeometry(1, 1)
  const vertices = shape.getAttribute('position')
  const point = new Vector3()
  const light = new Vector3(-0.8, 1, 0.2).normalize()
  const normal = new Vector3()
  const face = new Vector3()
  const tint = new Color()

  // Bake the highlights into the triangular faces, batching all layers into one draw.
  function mound(angle: number, radius: number, width: number, height: number, peak: number, sage: number) {
    const base = new Color(sage)
    for (let i = 0; i < vertices.count; i++) {
      point.fromBufferAttribute(vertices, i)
      if (i % 3 === 0) {
        normal.fromBufferAttribute(vertices, i + 1).sub(point)
        face.fromBufferAttribute(vertices, i + 2).sub(point)
        normal.cross(face).normalize()
        tint.copy(base).multiplyScalar(0.94 + 0.09 * normal.dot(light))
      }
      positions.push(
        Math.sin(angle) * radius + point.x * width,
        peak + (point.y - 1) * height,
        -Math.cos(angle) * radius + point.z * width,
      )
      colors.push(tint.r, tint.g, tint.b)
    }
  }

  for (let i = 0; i < 16; i++) {
    const angle = i * Math.PI / 8
    mound(angle - 0.1, 30, 12, 7, -0.3 + Math.sin(5 * angle), 0xd1daca)
    mound(angle + 0.19, 19, 7, 5, 0.18 + 0.82 * Math.cos(7 * angle), 0xdbe0c7)
  }
  for (const side of [-1, 1]) {
    mound(side * 0.29, 11, 1.65, 2.95, 1.5 + side * 0.3, 0xdde3cb)
    mound(side * 0.45, 11, 2.2, 3.45, 2.25 - side * 0.1, 0xcdd8bd)
    mound(side * 0.88, 12, 2.4, 3.8, 1.25 + side * 0.25, 0xd4ddc3)
    mound(side * 1.23, 11, 1.9, 3, 1.55 - side * 0.3, 0xdbe1ca)
  }
  shape.dispose()

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  const outlook = new Group()
  outlook.name = 'Sage hills'
  outlook.add(new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true })))
  return outlook
}

export function createSky() {
  const dome = new SphereGeometry(48, 32, 48)
  const positions = dome.getAttribute('position')
  const colors = new Float32Array(positions.count * 3)
  const horizon = new Color(0x555779), zenith = new Color(0x101a34)
  const tint = new Color()
  for (let i=0; i<positions.count; i++) {
    const elevation = Math.min(1, Math.max(0, (positions.getY(i) + 7)/15))
    tint.lerpColors(horizon, zenith, 1 - (1-elevation)**2).toArray(colors,i*3)
  }
  dome.setAttribute('color',new Float32BufferAttribute(colors,3))
  const twilight = new Mesh(dome,new MeshBasicMaterial({
    side:BackSide,vertexColors:true,fog:false,transparent:true,depthWrite:false,
  }))
  // The dome's centre is closer to the camera than its surface.
  twilight.renderOrder = -2
  twilight.visible = false

  // A deterministic horizon band stays visible through the windows as the camera turns.
  const stars = new Points(new BufferGeometry(),new PointsMaterial({
    size:.18, color:0xfff2d5, fog:false, transparent:true, opacity:.75, depthWrite:false,
  }))
  stars.name = 'Stars'
  stars.renderOrder = -1
  stars.visible = false
  const sky: number[] = []
  for (let i=0; i<720; i++) {
    const angle = i*2.39996
    sky.push(42*Math.sin(angle), 5+7*Math.sin(i*318.71), 42*Math.cos(angle))
  }
  stars.geometry.setAttribute('position',new Float32BufferAttribute(sky,3))

  const motes = new Points(new BufferGeometry(),new PointsMaterial({
    size:.066, color:0xffedbd, transparent:true, opacity:.65, depthWrite:false,
  }))
  motes.name = 'Window motes'
  const dust = new Float32BufferAttribute(new Float32Array(26*3),3)
  motes.geometry.setAttribute('position',dust)
  let elapsed = 0
  function animate(dt: number, reducedMotion: boolean) {
    motes.visible = !reducedMotion
    if (reducedMotion) return
    elapsed += dt
    for (let i=0; i<dust.count; i++) {
      const phase = i*7.8 + elapsed*(.35 + i*.01)
      dust.setXYZ(i,i*.34-4.25 + .2*Math.sin(phase),
        2.9+1.5*Math.cos(i*2.4) + .28*Math.sin(phase*1.3), -6.2-Math.cos(i))
    }
    dust.needsUpdate = true
  }
  animate(0,false)
  return { twilight, stars, motes, animate }
}
