import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import { welcome, type Profile } from '../data/content.ts'
import { joinery } from './desks.ts'

const ivory = '#f6efe4', sage = '#85977c', ink = '#302f29'

// Physical paper surfaces only. The introduction is also in the HTML fallback.
function print(w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w*400)
  canvas.height = Math.round(h*400)
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = ivory
  ctx.fillRect(0,0,canvas.width,canvas.height)
  paint(ctx)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return new Mesh(new PlaneGeometry(w,h), new MeshBasicMaterial({map}))
}

function headlinePrint(ctx: CanvasRenderingContext2D, headline: string) {
  const words = headline.replace(/\*([^*\n]+)\*/g,'$1').split(/\s+/)
  for (let size=56; size>=16; size-=4) {
    ctx.font = '650 '+size+'px Schibsted, sans-serif'
    const lines: string[] = []
    let line = ''
    for (const word of words) {
      const next = line ? line+' '+word : word
      const width = ctx.measureText?.(next).width ?? next.length*size*.55
      if (line && width>(size===56 ? 405 : 534)) {
        lines.push(line)
        line = word
      } else line = next
    }
    lines.push(line)
    if (size>16 && lines.length*size*1.3>288) continue
    const step = Math.min(size*1.5,288/lines.length)
    lines.forEach((text,i)=>ctx.fillText(text,55,282+size*.35+(i-(lines.length-1)/2)*step,534))
    return
  }
}

export function easel(headline = welcome.headline) {
  const { box, finish } = joinery()
  const timber = 0xb48660
  for (const side of [-1,1]) {
    box(side*.54,.395,.083,.072,.80,.08,timber,.01,side*.17)
    box(side*.54,.395,-.134,.072,.80,.08,timber,.01,side*.17)
  }
  box(0,1.52,-.13,.12,1.52,.12,timber,.012)
  box(0,2.26,.025,.35,.085,.16,0x97633f,.012)
  box(0,1.545,0,1.69,1.405,.115,0xd7ab7f,.016)
  box(0,.808,0,1.83,.077,.32,timber,.02)
  const paper = print(1.61,1.32,ctx => {
    ctx.fillStyle = ink
    ctx.font = '500 23px Schibsted, sans-serif'
    ctx.fillText(welcome.name.toUpperCase(),55,87)
    ctx.fillText(welcome.role,55,481)
    ctx.fillStyle = sage
    ctx.fillRect(55,118,534,3)
    ctx.fillStyle = ink
    headlinePrint(ctx,headline)
  })
  paper.position.set(0,1.545,.059)
  return new Group().add(finish(),paper)
}

export function frame(label: string, portrait = false) {
  const { box, finish } = joinery()
  const h = portrait ? .72 : .88
  box(0,h/2,0,.63,h,.08,portrait ? 0x885330 : 0xc4966b,.016)
  box(0,.245,-.12,.09,.49,.17,0x966849,.008)
  const paper = print(.55,h-.08,ctx => {
    ctx.textAlign = 'center'
    ctx.fillStyle = sage
    if (portrait) {
      ctx.fillRect(19,21,182,192)
      ctx.fillStyle = ivory
      ctx.font = '700 61px Schibsted, sans-serif'
      ctx.fillText(label,110,138)
    } else {
      for (let i=0;i<3;i++) ctx.fillRect(22,218+24*i,176,5)
      ctx.fillStyle = ink
      ctx.font = '600 26px Schibsted, sans-serif'
      ctx.fillText(label,110,173,196)
    }
  })
  paper.position.set(0,h/2,.041)
  const model = new Group().add(finish(),paper)
  if (!portrait) {
    // Fast travel approaches the dates from the aisle. Keep the insert above the rear support.
    const reverse = paper.clone()
    reverse.name = 'Aisle date'
    reverse.rotation.y = Math.PI
    reverse.position.set(0,.666,-.041)
    reverse.scale.y = .405
    model.add(reverse)
  }
  return {model,paper}
}

// A desktop hutch, with open sides so the light still reaches the writing surface.
export function skillShelves(groups: Profile['groups']) {
  const rack = new Group()
  rack.name = 'Skill shelves'
  const {box,finish} = joinery()
  // Limit the physical stack to six rows. The panel lists every group and skill.
  const rows = groups.slice(0,6)
  const step = Math.min(.24,.84/rows.length)
  const height = .76+rows.length*step
  for (const side of [-1,1]) box(.495*side,height/2,-.08,.058,height,.10,0xa37653,.01)
  box(0,height,0,1.1,.048,.28,0xd6af82,.009)
  for (const [i,group] of rows.entries()) {
    const y = height-(i+1)*step
    box(0,y,0,1.1,.048,.28,0xd6af82,.009)
    box(.035,y+step/2,0,.85,step-.052,.23,0x8c9e88,.008)
    box(-.427,y+step/2,0,.068,step-.052,.23,0x43574e,.005)
    const label = print(.80,step-.072,ctx=>{
      ctx.fillStyle = ink
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = '600 '+Math.min(36,Math.round((step-.072)*290))+'px Schibsted, sans-serif'
      ctx.fillText(group.title,160,Math.round((step-.072)*200),304)
    })
    label.position.set(.035,y+step/2,.116)
    rack.add(label)
  }
  return rack.add(finish())
}

export function mail() {
  const { box, finish } = joinery()
  const oak = 0xb78255
  box(0,.04,0,.87,.08,.41,oak,.014)
  for (const side of [-1,1]) {
    box(0,.116,side*.175,.87,.17,.06,oak,.014)
    box(side*.414,.106,0,.042,.134,.31,oak,.008)
  }
  for (const [i,tint] of [0xfff8ea,0x829b80,0xfff6e6].entries()) {
    box(-.028+i*.021,.276-i*.05,-.095+i*.09,.69,.35-i*.043,.052,tint,.017)
  }
  const tag = print(.29,.092,ctx => {
    ctx.fillStyle = ink
    ctx.textAlign = 'center'
    ctx.font = '650 28px Schibsted, sans-serif'
    ctx.fillText(welcome.tray,58,29)
  })
  tag.position.set(0,.123,.206)
  return new Group().add(finish(),tag)
}
