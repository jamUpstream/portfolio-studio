import {
  BufferGeometry, Color, Float32BufferAttribute, LatheGeometry,
  SphereGeometry, TorusGeometry, Vector2,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export function tone(color:number, strength:number) {
  return new Color(color).multiplyScalar(strength).getHex()
}

export function garments() {
  const pieces: BufferGeometry[] = []

  function piece(geometry: BufferGeometry, tint: number, x: number, y: number, z: number) {
    const geo = geometry.index ? geometry.toNonIndexed() : geometry
    geo.translate(x, y, z)
    const color = new Color(tint)
    const colors = new Float32Array(geo.getAttribute('position').count * 3)
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i)
    geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
    pieces.push(geo)
  }

  function puff(tint: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    const sphere = w < .1 ? new SphereGeometry(1, 10, 6) : new SphereGeometry(1, 16, 10)
    piece(sphere.scale(w, h, d), tint, x, y, z)
  }

  function box(tint: number, x: number, y: number, z: number,
    w: number, h: number, d: number, radius: number, roll = 0, yaw = 0, pitch = 0) {
    const segments = radius > .05 ? 2 : 1
    piece(new RoundedBoxGeometry(w, h, d, segments, radius).rotateZ(roll).rotateY(yaw).rotateX(pitch), tint, x, y, z)
  }

  function knit(tint: number, profile: [number, number][], depth: number, ribs = 0) {
    const geo = new LatheGeometry(profile.map(([y, r]) => new Vector2(r, y)), ribs * 4 || 24)
    if (ribs) {
      const points = geo.getAttribute('position')
      for (let i = 0; i < points.count; i++) {
        const x = points.getX(i), z = points.getZ(i)
        const a = Math.atan2(x, z)
        const lift = .003 * Math.cos(a * ribs)
        points.setXYZ(i, x + lift * Math.sin(a), points.getY(i), z + lift * Math.cos(a))
      }
      geo.computeVertexNormals()
    }
    piece(geo.scale(1, 1, depth), tint, 0, 0, 0)
  }

  // Profile and accessory dimensions use the visitor's standing coordinates.
  function haircut(style: number, tint: number, covered: boolean) {
    const shade = tone(tint,.76)
    puff(shade,0,1.185,.055,.31,.248,.265)
    puff(tint,0,1.275,-.02,.298,.172,.273)
    for (let i=-4; i<=4; i++) {
      const a = i*.36
      const long = style===2
      if (style===1) {
        puff(i%2?tint:shade,.253*Math.sin(a),1.067+.023*(i%2),.062+.18*Math.cos(a),.088,.095,.091)
      } else {
        puff(i%2?tint:shade,.244*Math.sin(a),long?1.065:1.101,.056+.186*Math.cos(a),
          .079,long ? .191 : .116,.079)
      }
    }
    if (style===1) {
      for (let i=0;i<14;i++) {
        const a = i*Math.PI/7
        const ring = covered ? .242 : .257
        puff(i%2?tint:shade,ring*Math.sin(a),1.21+.045*Math.cos(a),-ring*Math.cos(a),
          .085,covered ? .083 : .115,.087)
        if (!covered) puff(tint,.202*Math.sin(a),1.339+.02*(i%2),-.187*Math.cos(a),
          .103,.103,.107)
      }
      if (!covered) puff(shade,0,1.412,0,.16,.063,.155)
    } else if (style===2) {
      for (const s of [-1,1]) {
        box(tint,.256*s,covered ? 1.076 : 1.108,-.111,.115,covered ? .273 : .338,.16,.056,-s*.11,s*.4)
        puff(tint,.115*s,1.24,covered ? -.216 : -.24,.131,.079,.062)
      }
    } else {
      for (let i=-2;i<=2;i++)
        puff(tint,.093*i,1.236+i*.012,-.235+i*i*.012,.089,.066,.06)
    }
  }

  function cap(tint: number) {
    const trim = tone(tint,.53)
    knit(tint,[[1.21,.30],[1.212,.349],[1.281,.354],[1.371,.327],
      [1.456,.262],[1.517,.155],[1.54,.005]],.972)
    knit(trim,[[1.206,.328],[1.21,.355],[1.247,.357],[1.251,.348]],.97)
    puff(trim,0,1.21,-.328,.315,.023,.18)
    puff(tint,0,1.223,-.328,.31,.022,.174)
    puff(trim,0,1.54,0,.043,.022,.043)
    box(0xffedca,0,1.343,-.319,.086,.086,.038,.008,Math.PI/4,0,.45)
    box(trim,0,1.352,-.338,.044,.044,.011,.005,Math.PI/4,0,.45)
    box(trim,0,1.257,.342,.152,.046,.013,.006)
    box(0xc49756,-.033,1.256,.351,.046,.034,.011,.004)
  }

  function spectacles() {
    const frame = 0x30262a
    for (const s of [-1,1]) {
      piece(new TorusGeometry(.069,.009,6,24).rotateY(-s*.15),
        frame,s*.105,1.105,-.296)
      box(frame,.226*s,1.11,-.227,.014,.016,.16,.006,0,s*.71)
      box(frame,.291*s,1.11,-.103,.014,.016,.139,.006,0,s*.18)
      box(0xeac389,.179*s,1.11,-.288,.023,.02,.016,.004)
    }
    box(frame,0,1.114,-.305,.071,.015,.014,.005)
  }

  function shirt(style: number, tint: number) {
    const trim = tone(tint,.58)
    const cream = 0xffefcf
    if (style===1) {
      const contrast = new Color(tint).g>.58 ? 0x314240 : cream
      knit(trim,[[.425,0],[.43,.244],[.48,.26]],.74)
      for (let i=0;i<6;i++) {
        const y=.48+i*.06, r=.26-.005*i
        knit(i%2 ? contrast : tint,[[y,r],[y+.06,r-.005]],.74)
      }
      knit(tint,[[.84,.23],[.88,.183],[.92,.138]],.74)
      knit(trim,[[.862,.141],[.88,.165],[.917,.161],[.923,.105]],.875)
    } else {
      knit(tint,[[.41,.008],[.412,.25],[.44,.262],[.67,.25],
        [.82,.231],[.873,.183],[.916,.109]],.74)
      box(trim,0,.635,-.178,.05,.44,.041,.01)
      for (let i=0;i<4;i++) puff(cream,0,.467+i*.094,-.202,.014,.014,.008)
      for (const s of [-1,1]) {
        box(trim,.074*s,.835,-.135,.146,.071,.078,.012,-s*.61)
        box(tint,.091*s,.682,-.167,.101,.103,.038,.014,0,-s*.265)
        box(trim,.091*s,.716,-.184,.104,.041,.032,.009,0,-s*.265)
      }
      knit(trim,[[.843,.163],[.856,.187],[.917,.166],[.923,.102]],.832)
    }
  }
  function finish() {
    const result = mergeGeometries(pieces)
    pieces.length = 0
    return result
  }
  return {box,puff,knit,haircut,cap,spectacles,shirt,finish}
}
