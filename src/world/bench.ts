import { Group } from 'three'
import { joinery } from './desks.ts'

export function createBench(variant: number): Group {
  const oak = 0xddb98c, timber = 0xb48660, ivory = 0xf4ebda
  const side = variant % 2 ? 1 : -1
  const sage = side > 0 ? 0x93aa91 : 0xa9b7a2
  const { box, finish } = joinery()

  // Rear legs run up to the back rail. The shoe shelf rests on two crossbars.
  for (const x of [-1.055, 1.055]) {
    box(x,.20,.345,.095,.40,.095,timber,.012)
    box(x,.54,-.405,.095,1.08,.095,timber,.012)
    box(x,.115,-.03,.085,.055,.70,timber)
  }
  for (let i=0; i<5; i++) box(0,.163,-.29+i*.13,2.19,.041,.098,oak,.008)
  box(0,.43,0,2.36,.09,.92,oak,.028)
  for (let i=-4; i<=4; i++) box(i*.215,.75,-.405,.062,.56,.052,oak)
  box(0,1.054,-.405,2.29,.115,.105,oak,.024)
  box(0,.558,.035,2.245,.18,.762,sage,.08)
  box(0,.558,.035,2.25,.014,.77,0x718974,.006)

  // Mirror the folded throw and its fringed hem in alternate galleries.
  const fold = side*.74
  box(fold,.681,.092,.53,.073,.56,0x536d61,.032)
  box(fold,.743,.079,.53,.063,.534,ivory,.028)
  for (let i=-5; i<=5; i++) box(fold+i*.044,.728,.359,.02,.02,.071,ivory)

  const pillow = joinery()
  pillow.box(0,0,0,.53,.48,.205,ivory,.095)
  for (const x of [-.15,.15]) pillow.box(x,0,.103,.022,.332,.006,sage)
  const cushion = pillow.finish()
  cushion.rotation.set(-.245,0,side*.11)
  cushion.position.set(-side*.72,.888,-.216)

  const bench = new Group()
  bench.name = 'Reading bench'
  return bench.add(finish(),cushion)
}
