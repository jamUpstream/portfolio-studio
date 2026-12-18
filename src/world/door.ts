import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import { studioLabel } from '../data/content.ts'
import { joinery } from './desks.ts'

// Local +Z points into the studio. Batch the hardware and wood for wall cutaways.
export function createDoor(destination: number): Group {
  const { box, finish } = joinery()
  const oak = 0xdab287, timber = 0xb48660, brass = 0xeab76c
  const sage = 0x819983, shadow = 0x526955
  box(0,1.5,.022,1.8,3,.044,0x49392e)
  box(0,1.49,.067,1.49,2.94,.078,sage,.012)
  for (const side of [-1,1]) {
    box(side*.849,1.50,.078,.152,3,.156,oak,.014)
    box(side*.78,1.50,.095,.046,3,.153,timber,.008)
    box(side*.849,.136,.09,.185,.272,.18,timber,.012)
  }
  box(0,3.024,.087,1.85,.132,.174,timber,.009)
  box(0,3.111,.103,1.9,.078,.206,oak,.014)
  box(0,.015,.10,1.55,.03,.2,oak,.006)

  // Stepped mouldings around two inset panels.
  for (const [y,h] of [[.65,.96],[2.045,1.54]] as const) {
    box(0,y,.109,1.095,h,.014,shadow,.006)
    box(0,y,.118,1.055,h-.04,.023,0x9eb09a,.011)
    box(0,y,.129,.985,h-.11,.012,0x718d79,.006)
  }
  box(.641,1.18,.114,.11,.30,.023,0x876038,.011)
  box(.641,1.18,.126,.088,.28,.013,brass,.006)
  box(.641,1.099,.134,.025,.047,.009,0x473725,.004)
  box(.641,1.231,.161,.074,.074,.078,0xbc863e,.014)
  box(.54,1.231,.201,.278,.057,.055,brass,.022)

  const label = studioLabel(destination)
  box(0,2.08,.147,.928,.381,.044,0x714e31,.014)
  box(0,2.08,.169,.898,.35,.017,brass,.008)
  const canvas = document.createElement('canvas')
  canvas.width = 430
  canvas.height = 156
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#faf6ec'
  ctx.fillRect(0,0,430,156)
  ctx.fillStyle = '#26372d'
  ctx.font = '650 80px Schibsted, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label,215,80,384)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  const plaque = new Mesh(new PlaneGeometry(.86,.312),new MeshBasicMaterial({map}))
  plaque.position.set(0,2.08,.179)
  plaque.name = label
  plaque.castShadow = plaque.receiveShadow = true
  return new Group().add(finish(),plaque)
}
