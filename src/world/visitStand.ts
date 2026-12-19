import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import { visitCopy } from '../data/content.ts'
import { joinery } from './desks.ts'

export function createVisitStand() {
  const root=new Group()
  root.name=visitCopy.label
  const {box,finish}=joinery()
  const oak=0xd4a576, walnut=0x925d3c, sage=0x71836b, brass=0xe5b66e

  // Splayed legs with brass socks and a low stretcher under the cabinet.
  for (const side of [-1,1]) {
    for (const z of [-.19,.19]) {
      box(side*.50,.048,z,.09,.096,.09,brass,.012)
      box(side*.449,.397,z,.082,.65,.081,walnut,.009,side*.16)
    }
    box(side*.47,.265,0,.064,.064,.38,oak)
  }
  box(0,.265,0,.94,.062,.062,walnut)
  box(0,.683,0,1.20,.08,.48,walnut,.025)
  box(0,1.015,-.02,1.34,.67,.48,oak,.055)
  // Layer the enamel bezel, thin brass rim and walnut liner.
  box(0,1.015,.216,1.28,.618,.04,sage,.02)
  box(0,1.015,.235,1.212,.562,.02,brass,.01)
  box(0,1.015,.244,1.184,.545,.022,walnut,.009)
  root.add(finish())

  const canvas=document.createElement('canvas')
  canvas.width=512
  canvas.height=232
  const ctx=canvas.getContext('2d')!
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  const face=new Mesh(new PlaneGeometry(1.16,.526),new MeshBasicMaterial({map}))
  face.position.set(0,1.015,.26)
  root.add(face)

  const paper='#f8efdc', ink='#222521'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.fillStyle=paper
  ctx.fillRect(0,0,512,78)
  ctx.fillStyle='#758568'
  ctx.fillRect(18,38,85,4)
  ctx.fillRect(409,38,85,4)
  ctx.fillStyle=ink
  ctx.font='650 52px Schibsted, sans-serif'
  ctx.fillText(visitCopy.label,256,40,280)

  let previous:string|undefined
  function update(total:number|undefined) {
    const digits=total!==undefined && Number.isSafeInteger(total) && total>=0 ? String(total) : ''
    if (digits===previous) return
    previous=digits
    ctx.fillStyle=ink
    ctx.fillRect(0,78,512,154)
    if (digits) {
      const cards=digits.padStart(5,'0')
      const width=500/cards.length
      ctx.font='650 '+Math.min(134,width*1.35)+'px Schibsted, sans-serif'
      for (let i=0;i<cards.length;i++) {
        const x=6+width*i
        ctx.fillStyle='#42453e'
        ctx.fillRect(x+2,85,width-4,70)
        ctx.fillStyle='#343731'
        ctx.fillRect(x+2,155,width-4,70)
        ctx.fillStyle=i<cards.length-digits.length ? '#a6ab98' : paper
        ctx.fillText(cards[i]!,x+width/2,160,width*.92)
        ctx.fillStyle=ink
        ctx.fillRect(x,153,width,4)
      }
    } else {
      ctx.fillStyle=paper
      ctx.font='600 62px Schibsted, sans-serif'
      ctx.fillText(visitCopy.unavailable,256,157,460)
    }
    map.needsUpdate=true
  }
  update(undefined)
  return {root,update}
}
