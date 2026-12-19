import { Group, Mesh, MeshLambertMaterial } from 'three'
import { colors, skinTones, hairColors, type Look } from './look.ts'
import { garments, tone } from './garments.ts'
import { benchHeight } from './seating.ts'
import { createDance } from './dance.ts'

const leather = 0x734931, suede = 0xd6a16c
const tau = Math.PI * 2

/** Match the v1 study in metres, facing -Z. Only the controller moves the root. */
export function createVisitor(look?: Look) {
  const root = new Group()
  root.name = 'Visitor'
  const cloth = new MeshLambertMaterial({ vertexColors: true })
  const {finish,puff,knit,box,haircut,cap,spectacles,shirt} = garments()
  const wool = look ? colors[look.hatColor]! : 0x7fa58b
  const rib = look ? tone(wool,.7) : 0x97b59d
  const oat = look ? colors[look.shirt]! : 0xf5f0e4
  const linen = look ? tone(oat,.7) : 0xdcd4c4
  const skin = look ? skinTones[look.skin]! : 0xd4a080
  const hair = look ? hairColors[look.hairColor]! : 0x362b27

  // Model in the standing pose, then bake each rigid batch about its joint.
  function joint(name: string, x: number, y: number, z = 0) {
    const part = new Mesh(finish().translate(-x, -y, -z), cloth)
    part.position.set(x, y, z)
    part.name = name
    part.castShadow = part.receiveShadow = true
    root.add(part)
    return part
  }

  if (look?.top) shirt(look.top,oat)
  else {
    knit(oat, [[.425, 0], [.425, .2], [.45, .248], [.51, .258], [.74, .226],
      [.83, .234], [.89, .19], [.91, .11]], .74)
    knit(linen, [[.81, .212], [.86, .249], [.94, .219], [.96, .156]], .82)
    box(linen, 0, .654, -.179, .015, .36, .025, .006)
  }
  if (!look || look.bag) {
    for (const s of [-1, 1]) {
      box(leather, .172*s, .824, 0, .054, .117, .369, .025)
      box(leather, .169*s, .649, .146, .053, .392, .065, .018, -.14*s)
      box(leather, .159*s, .675, -.14, .045, .315, .055, .018, -.12*s)
    }
    box(0xbe8756, 0, .641, .213, .392, .407, .193, .071)
    box(suede, 0, .559, .306, .291, .137, .058, .028)
    box(leather, 0, .674, .317, .336, .055, .051, .024)
    box(suede, 0, .746, .283, .397, .178, .119, .057)
    box(leather, 0, .678, .346, .058, .142, .018, .009)
    box(0xeac389, 0, .662, .358, .076, .046, .014, .006)
    box(oat, .083, .561, .336, .057, .032, .006, .003)
  }
  const coat = joint('Coat', 0, .46)

  puff(skin, 0, 1.121, -.018, .283, .25, .267)
  if (look) haircut(look.hair,hair,!!look.hat)
  else {
    puff(hair, 0, 1.159, .043, .309, .242, .275)
    for (let i = -3; i <= 3; i++) {
      const a = i * .415
      puff(hair, .218*Math.sin(a), 1.056 + .009*(i%3), .061 + .183*Math.cos(a), .086, .103, .081)
    }
  }
  for (const s of [-1, 1]) {
    puff(skin, .277*s, 1.082, -.018, .05, .065, .043)
    puff(0x362b27, .099*s, 1.119, -.268, .016, .026, .013)
    puff(0xcd846c, .147*s, 1.062, -.234, .03, .013, .012)
  }
  if (look?.glasses) spectacles()
  if (look?.hat===2) cap(wool)
  else if (!look || look.hat===1) {
    knit(wool, [[1.236, .321], [1.363, .338], [1.438, .308], [1.511, .247],
      [1.559, .163], [1.58, .065]], .94, 32)
    knit(rib, [[1.192, .29], [1.195, .328], [1.204, .355], [1.23, .367],
      [1.32, .364], [1.353, .352], [1.363, .331]], .94, 48)
    puff(rib, 0, 1.629, 0, .094, .091, .094)
    box(oat, .155, 1.237, .316, .059, .074, .018, .008, 0, .425)
  }
  const head = joint('Head', 0, .92)

  const limbs = [-1, 1].map(s => {
    const side = s < 0 ? 'Left' : 'Right'
    puff(skin, .285*s, .445, 0, .069, .086, .081)
    box(linen, .285*s, .519, 0, .145, .093, .174, .042)
    box(oat, .252*s, .678, 0, .203, .389, .233, .1, .21*s)
    const arm = joint(side + ' arm', .244*s, .825)

    const x = .128*s
    box(look ? colors[look.pants]! : 0x393c3e, x, .31, 0, .201, .442, .221, .092)
    const leg = joint(side + ' leg', x, .485)
    box(0xdcd4c4, x, .033, -.021, .226, .066, .323, .029, 0, -.11*s)
    box(look ? colors[look.shoes]! : oat, x, .097, -.021, .213, .147, .311, .069, 0, -.11*s)
    box(look ? tone(colors[look.shoes]!,.47) : wool, x-.013*s, .111, .13, .08, .046, .016, .008, 0, -.11*s)
    const shoe = joint(side + ' shoe', x, 0)
    return { s, arm, leg, shoe }
  })

  // A short lower leg shares the trousers' geometry and dyed material. Only
  // show it when the knees bend, leaving standing and walking draws unchanged.
  const joints = limbs.map(limb => {
    const shin = limb.leg.clone()
    shin.name = limb.s < 0 ? 'Left shin' : 'Right shin'
    shin.visible = false
    root.add(shin)
    return {...limb,shin}
  })

  const perform = createDance(coat,head,joints)
  let phase = 0, time = 0, blend = 0
  function animate(deltaSeconds: number, distanceMoved: number, reducedMotion: boolean, height = 0, dip = 0, sitting = 0, dance = 0, cushion = benchHeight) {
    if (perform(sitting || height || dip ? 0 : dance,deltaSeconds,reducedMotion)) {
      phase = blend = 0
      return
    }
    const stride = 1.16
    const target = distanceMoved > 0 ? 1 : 0
    blend += (target - blend) * (1 - Math.exp(-24 * deltaSeconds))
    if (blend < .0001 && !target) blend = phase = 0
    phase = (phase + distanceMoved / stride) % 1
    time += deltaSeconds
    if (sitting) blend = phase = 0
    const swing = Math.sin(tau * phase)
    const breathe = Math.sin(time * 1.9) * (1 - blend)
    const rise = reducedMotion ? 0 : .006 * breathe + .014 * Math.cos(2*tau*phase) * blend - dip
    // A small hop clears the cushion before the hips settle onto it.
    const hop = .56*sitting*(1-sitting)
    const seatLift = hop + (cushion - benchHeight)*sitting
    const body = height + rise + .315*sitting + seatLift
    coat.position.y = .46 + body
    coat.rotation.y = reducedMotion ? 0 : -.07 * swing * blend
    head.position.y = .92 + body
    head.rotation.x = -dip - .045*sitting
    head.rotation.z = reducedMotion ? 0 : .012*breathe + .018*blend*Math.cos(tau*phase)
    for (const { s, arm, leg, shin, shoe } of joints) {
      arm.position.y = .825 + body
      arm.rotation.z = s * (.28 * height + 1.4 * dip + .055*sitting)
      arm.rotation.x = -.53 * swing * s * blend + .34*sitting
      shin.visible = sitting > 0
      shoe.rotation.x = sitting ? -.17*sitting : 0
      if (sitting) {
        // Shift the thighs with the torso as the hips settle on the cushion
        // and keep the lower legs and shoes hanging beyond the front rail.
        leg.position.y = .485 + .274*sitting + seatLift
        leg.rotation.x = 1.55*sitting
        leg.scale.y = 1
        shin.position.y = leg.position.y - .35*Math.cos(leg.rotation.x)
        shin.position.z = -.35*Math.sin(leg.rotation.x)
        shin.rotation.x = .16*sitting
        shin.scale.set(.93,.53*sitting,.92)
        shoe.position.y = shin.position.y - .135 - .19*sitting
        shoe.position.z = shin.position.z - .035*sitting
        continue
      }
      // Support foot moves backwards at ground speed. The other foot clears the floor.
      const t = (phase + (s < 0 ? .25 : .75)) % 1
      const z = (t <= .5 ? t - .25 : .25 * Math.cos(tau * (t - .5))) * stride * blend
      const lift = t <= .5 ? 0 : .09 * Math.sin(tau * t) ** 2 * blend
      shoe.position.setZ(z).setY(height + lift)
      const reach = .385 + rise - lift
      leg.position.y = .485 + body
      leg.rotation.x = -Math.atan2(z, reach)
      leg.scale.y = Math.hypot(z, reach) / .385
    }
  }
  return { root, animate }
}
