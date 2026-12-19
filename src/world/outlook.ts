import {
  BackSide, BufferGeometry, Color, DoubleSide, MathUtils, Float32BufferAttribute, Group,
  Mesh, MeshBasicMaterial, Points, PointsMaterial, SphereGeometry,
} from 'three'
import { landscapes, type Landscape } from '../data/content.ts'

type Point=[number,number,number]
const turn=2*Math.PI
const {cos,sin}=Math

// Build a panorama around the room, rotating the local drawing plane to face the viewer.
// Vertex colours keep even the skyline down to one surface batch and one window batch.
export function createOutlook(id:Landscape='hills') {
  const view=new Group()
  view.name=landscapes[id]
  const surface={pos:[] as number[],rgb:[] as number[]}
  const lights={pos:[] as number[],rgb:[] as number[]}
  const ink=new Color()
  let bearing=0
  function face(hex:number,points:Point[],value=1,lit=false) {
    const batch=lit?lights:surface
    const c=cos(bearing),s=sin(bearing)
    ink.setHex(hex).multiplyScalar(value)
    for(let i=1;i<points.length-1;i++){
      for(const [x,y,z] of [points[0]!,points[i]!,points[i+1]!]){
        batch.pos.push(c*x-s*z,y,s*x+c*z)
        batch.rgb.push(ink.r,ink.g,ink.b)
      }
    }
  }
  function panel(color:number,x:number,y:number,z:number,w:number,h:number,lit=false){
    face(color,[[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z]],1,lit)
  }
  function cone(color:number,x:number,y:number,z:number,r:number,h:number,top=0) {
    for(let i=0;i<7;i++){
      const a=i*turn/7,b=(i+1)*turn/7
      const p:Point[]=[[x+cos(a)*r,y,z+sin(a)*r],[x+cos(b)*r,y,z+sin(b)*r],
        [x+cos(b)*top,y+h,z+sin(b)*top]]
      if(top)p.push([x+cos(a)*top,y+h,z+sin(a)*top])
      face(color,p,.86-.19*cos(a))
    }
  }
  // Continuous silhouettes with different ridgelines, including behind the player.
  function ridge(radius:number,color:number,base:number,variation:number){
    const n=72
    const point=(i:number,bottom:boolean):Point=>{
      const a=turn*i/n
      const y=base+variation*(.55*sin(6*a)+.28*sin(13*a)+.17*cos(27*a))
      return [sin(a)*radius,bottom?-7:y,-cos(a)*radius]
    }
    for(let i=0;i<n;i++)face(color,[point(i,true),point(i+1,true),point(i+1,false),point(i,false)],1+.035*sin(4*i))
  }
  ridge(30,0x87a5b8,1.22,1.09)
  ridge(25,id==='coast'?0x77b7b7:0x819f9b,1.03,1.17)
  if(id==='hills'){
    ridge(20,0x8faa7b,.66,1.04)
    ridge(14,0xb4c788,.24,.36)
    for(let i=0;i<72;i++){
      bearing=turn*i/72
      const h=.65+.82*(1+sin(31*i))
      const z=-12.6-2.1*cos(7*i)
      cone(0x806544,0,-.4,z,.075,h*.53,.065)
      for(let k=0;k<3;k++)cone([0x436d59,0x548065,0x71955b][k]!,0,h*(.15+k*.21),z,h*(.25-k*.04),h*.5)
    }
    for(const a of [-.39,.36,.85,1.84,2.5,3.25,4.7,5.16]){
      bearing=a
      panel(0xfce0a9,0,.21,-13,1.46,.78)
      face(0xa85639,[[-.91,.98,-12.9],[.91,.98,-12.9],[.45,1.48,-13],[-.49,1.48,-13]])
      panel(0x6b5350,0,.21,-12.95,.29,.55)
      for(const x of [-.46,.46])panel(0x987250,x,.55,-12.96,.22,.25)
    }
    // A cream windmill and four tapered sails.
    bearing=.154
    cone(0xffecc6,0,.12,-15,.56,2.35,.32)
    cone(0xb75e40,0,2.46,-15,.48,.55)
    for(let i=0;i<4;i++){
      const a=turn*i/4+.57
      const tip=(r:number,w:number,z=-14.39):Point=>[cos(a)*r-sin(a)*w,2.18+sin(a)*r+cos(a)*w,z]
      face(0x84553d,[tip(0,-.03),tip(1.25,-.05),tip(1.25,.22),tip(.38,.09)])
      face(0xffe8bc,[tip(.4,.02,-14.37),tip(1.2,.02,-14.37),tip(1.2,.17,-14.37),tip(.4,.07,-14.37)])
    }
    cone(0x6e4936,0,2.1,-14.34,.115,.16,.1)
  } else if(id==='coast'){
    // The sea begins outside the cutaway. Ripples are short flecks of reflected sky.
    for(let i=0;i<72;i++){
      bearing=turn*i/72
      const a=turn/72
      for(const [near,far,color] of [[8.6,13,0x67c9c3],[13,18,0x48b4be],[18,26,0x4b9cb1]] as const){
        face(color,[[0,.2,-near],[0,.2,-far],[far*sin(a),.2,-far*cos(a)],[near*sin(a),.2,-near*cos(a)]])
      }
      for(let j=0;j<5;j++){
        const z=-13.5-j*1.8+sin(5*i+j)
        face(0xb6eee1,[[0,.22,z],[.74+.39*cos(j+i),.22,z],[.37,.22,z+.12]])
      }
    }
    for(const a of [-.39,.41,1.34,2.2,3.32,4.67,5.49]){
      bearing=a
      cone(0xf9dd9f,0,.18,-13,1.88,.54,.84)
      for(const x of [-.48,.47]){
        const y=x<0?2.23:1.83
        cone(0x97643c,x,.7,-13,.092,y-.7,.055)
        for(let i=0;i<8;i++){
          const b=i*turn/8
          const p=(r:number,h:number,w:number):Point=>[x+r*cos(b)-w*sin(b),y+h,-13+r*sin(b)+w*cos(b)]
          face(i%2?0x589455:0x377660,[p(0,0,0),p(.43,.18,.19),p(1,-.24,0),p(.43,.18,-.19)])
        }
      }
    }
    bearing=.16
    cone(0x8c8d79,0,.15,-17,1.71,.57,.77)
    for(let i=0;i<5;i++)cone(i%2?0xc84f3e:0xfff2da,0,.7+i*.42,-17,.44-.032*i,.42,.408-.032*i)
    cone(0x4c5457,0,2.8,-17,.48,.12,.48)
    cone(0x4c5457,0,2.92,-17,.24,.38,.24)
    panel(0xffd585,0,2.95,-16.74,.37,.31,true)
    cone(0xa84635,0,3.3,-17,.45,.34)
    for(const a of [-.13,.68,1.49,2.7,3.8,5.19]){
      bearing=a
      face(0xa95532,[[-.55,.2,-12],[.55,.2,-12],[.75,.46,-12],[-.68,.46,-12]])
      face(0xfff6df,[[0,.51,-12],[0,1.89,-12],[-.65,.51,-12]])
      face(0xf5bf76,[[.07,.51,-12],[.07,1.59,-12],[.62,.51,-12]])
    }
  } else {
    ridge(10,0x496e6a,.24,.3)
    for(let j=0;j<2;j++)for(let i=0;i<48;i++){
      bearing=turn*i/48+j*.071
      const z=j?-13:-19,w=j?1.35:2.16
      const h=(i===1&&!j)?3.62:.95+(1+sin(i*46+j*31))*(j?.54:1.03)
      const color=[0x71869f,0xb9856f,0x637e87,0x8e90a2,0xc99372][(i+j)%5]!
      panel(color,0,-2,z,w,h+2)
      for(const edge of [-w/2,w/2]){
        face(color,[[edge,-2,z],[edge,h,z],[edge,h,z-1.25],[edge,-2,z-1.25]],.67)
      }
      panel(0x4b6071,0,h,z,w+.06,.086)
      panel(color,.08,h+.084,z-.12,w*.6,.19)
      if(i%7===1)panel(0x59687b,.08,h+.27,z-.12,.052,.67)
      for(let row=0;row<Math.floor(h/.36);row++)for(let col=-1;col<=1;col++){
        const warm=sin(37*row+i*4+col*75)>-.06
        panel(warm?0xffd887:0x405675,col*w*.3,h-.3-row*.36,z+.025,w*.16,.15,warm)
      }
    }
  }
  for(const batch of [surface,lights]){
    if(!batch.pos.length)continue
    const geometry=new BufferGeometry()
    geometry.setAttribute('position',new Float32BufferAttribute(batch.pos,3))
    geometry.setAttribute('color',new Float32BufferAttribute(batch.rgb,3))
    const part=new Mesh(geometry,new MeshBasicMaterial({vertexColors:true,side:DoubleSide}))
    part.name=batch===lights?'Lights':'Landscape'
    view.add(part)
  }
  return view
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
  const blue=new Color(0x77badd),cream=new Color(0xfff3d6)
  const morning=colors.slice()
  for(let i=0;i<positions.count;i++){
    const elevation=MathUtils.smoothstep(positions.getY(i),-5,14)
    tint.lerpColors(cream,blue,elevation).toArray(morning,i*3)
  }
  const gradient=new Float32BufferAttribute(morning,3)
  dome.setAttribute('color',gradient)
  const twilight = new Mesh(dome,new MeshBasicMaterial({side:BackSide,vertexColors:true,fog:false}))
  // The orbit calls this only while changing light. Keep day, sunset and night on one dome.
  const dusk=new Color(0xffad86),evening=new Color()
  function blendSky(t:number) {
    for(let i=0;i<positions.count;i++){
      const factor=3.4*t*(1-t)*MathUtils.clamp(1-positions.getY(i)/13,0,1)
      tint.fromArray(morning,3*i).lerp(evening.fromArray(colors,3*i),t).lerp(dusk,factor)
      gradient.setXYZ(i,tint.r,tint.g,tint.b)
    }
    gradient.needsUpdate=true
  }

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
  return { blendSky, twilight, stars, motes, animate }
}
