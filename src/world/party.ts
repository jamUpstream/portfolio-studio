import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, Group, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, SphereGeometry, TubeGeometry,
  QuadraticBezierCurve3, Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Layout } from './layout.ts'

const pi=Math.PI
const brass=0xe1af64, honey=0xc68d58, teak=0x874b33, dark=0x302825
const cream=0xffe5ae, sage=0xb6ceae, spruce=0x426459

// Bake each set of rigid parts into one mesh. Lighting and cutaway opacity
// can then change independently for the booth, overheads and floor.
function batch(lit=true) {
  const pieces:BufferGeometry[]=[]
  function add(shape:BufferGeometry,x:number,y:number,z:number,tint:number) {
    shape.translate(x,y,z)
    const color=new Color(tint)
    const colors=new Float32Array(shape.getAttribute('position').count*3)
    for(let i=0;i<colors.length;i+=3) color.toArray(colors,i)
    shape.setAttribute('color',new BufferAttribute(colors,3))
    pieces.push(shape)
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,angle=0) {
    add(new BoxGeometry(w,h,d).rotateZ(angle),x,y,z,tint)
  }
  function disc(x:number,y:number,z:number,r:number,h:number,tint:number,front=false) {
    add(new CylinderGeometry(r,r,h,r>.1 ? 24 : 8).rotateX(front ? pi/2 : 0),x,y,z,tint)
  }
  function mesh() {
    const material=lit ? new MeshLambertMaterial({vertexColors:true}) : new MeshBasicMaterial({vertexColors:true})
    const result=new Mesh(mergeGeometries(pieces),material)
    result.castShadow=result.receiveShadow=lit
    return result
  }
  return {add,box,disc,mesh}
}

function stage() {
  const group=new Group()
  group.name='Party stage'
  group.position.z=-3.5
  const {box,disc,mesh}=batch(), glow=batch(false)
  // Walnut plinth and fluted radio cabinet.
  box(0,.065,0,8.34,.13,1.62,teak)
  box(0,.135,0,8.39,.045,1.65,honey)
  glow.box(0,.095,.812,8.24,.018,.008,cream)
  box(0,.58,0,4.28,.86,1.04,dark)
  box(0,.225,0,4.42,.13,1.12,teak)
  box(0,1.01,0,4.48,.13,1.22,honey)
  box(0,.965,0,4.51,.023,1.23,brass)
  for(let i=-23;i<=23;i++) box(i*.09,.615,.54,.054,.66,.07,i%2 ? honey : teak)
  // The grille doubles as a little art deco sunrise.
  box(0,.625,.59,1.94,.67,.05,brass)
  box(0,.625,.622,1.87,.61,.02,spruce)
  for(let i=-6;i<=6;i++) {
    const a=i*.22
    box(.51*Math.sin(a),.385+.305*Math.cos(a),.644,.019,.415,.012,brass,-a)
  }
  glow.add(new CylinderGeometry(.32,.32,.024,32,1,false,-pi/2,pi).rotateX(-pi/2),0,.395,.673,cream)
  for(const y of [.403,.472,.553]) box(0,y,.695,1.77,.022,.016,brass)

  for(const side of [-1,1]) {
    // Twin decks with raised platters, record labels and tone arms.
    const deck=side*1.19
    box(deck,1.13,0,1.42,.13,.99,dark)
    for (const [i,r] of [.455,.429,.348,.334,.193,.129,.026].entries()) {
      disc(deck,1.207+i*.007,0,r,.025,[brass,0x302e31,0x484242,0x302e31,0x242126,side<0 ? sage : 0xe58c67,cream][i]!)
    }
    disc(deck+.56*side,1.247,-.308,.063,.145,brass)
    box(deck+.49*side,1.308,-.22,.22,.035,.033,cream)
    box(deck+.385*side,1.308,-.087,.035,.035,.28,cream)
    box(deck+.385*side,1.282,.038,.067,.071,.099,teak)
    for(let i=0;i<4;i++) glow.box(deck+.56*side,1.198,.105+i*.083,.089,.01,.051,i%2 ? cream : 0xf59c71)

    // Two recessed cones, a tweeter and gold trim in each stacked speaker.
    const x=side*3.19
    box(x,1.24,0,1.41,2.16,1.04,teak)
    box(x,1.24,.521,1.28,2.05,.045,dark)
    for(const y of [.803,1.764]){
      const r=y<1 ? .518 : .38
      for(const [i,tint] of [honey,0x16191b,0x454342,0x232322,0x383432,brass].entries()){
        disc(x,y,.555+i*.023,r*[1,.93,.82,.71,.46,.307][i]!,.048,tint,true)
      }
    }
    for(const sign of [-1,1]){
      box(x+sign*.666,1.236,.548,.027,2.065,.02,brass)
      disc(x+sign*.464,2.106,.566,.095,.06,brass,true)
      disc(x+sign*.464,2.106,.605,.068,.026,dark,true)
      for(let i=0;i<5;i++)glow.box(x+sign*.53,.414+i*.061,.549,.088,.031,.008,i===4 ? 0xff966b : cream)
    }
    box(x,2.327,0,1.438,.079,1.095,honey)
  }
  box(0,1.13,0,.82,.13,.99,0x474445)
  for(let i=-2;i<=2;i++){
    for(let j=0;j<3;j++)disc(i*.14,1.228,-.34+j*.125,.046,.073,j===0 ? brass : dark)
    box(i*.14,1.198,.225,.025,.008,.345,dark)
    box(i*.14,1.224,.213+.09*Math.sin(i*2),.095,.048,.062,cream)
  }
  group.add(mesh(),glow.mesh())
  return group
}

function danceFloor() {
  const group=new Group()
  group.name='Party floor'
  const inlay=batch()
  const tile=.76, width=14*tile, depth=6*tile
  const cells=batch()
  const palette=[0x88a694,0xc9af85,0xe2c392,0x92b39e,0xb68367,0x699283].map(hex=>new Color(hex))
  const pattern: {base:Color,phase:number}[]=[]
  inlay.box(0,.00075,0,width+.25,.0005,depth+.25,teak)
  for(const s of [-1,1]) {
    inlay.box(s*(width/2+.068),.0014,0,.026,.001,depth+.15,brass)
    inlay.box(0,.0014,s*(depth/2+.068),width+.15,.001,.026,brass)
  }
  for(let j=0;j<6;j++)for(let i=0;i<14;i++){
    const x=(i-6.5)*tile,z=(j-2.5)*tile,distance=Math.hypot(x,z)
    const base=palette[(i*7+j*3+i*j*2)%palette.length]!
    cells.add(new PlaneGeometry(tile-.023,tile-.023).rotateX(-pi/2),x,.002, z,0xffffff)
    pattern.push({base,phase:-distance*1.6+Math.cos(x*.85)})
    // Diamond pins sit on the seams between the wood panels.
    if(i&&j)inlay.add(new PlaneGeometry(.122,.122).rotateX(-pi/2).rotateY(pi/4),x-tile/2,.003,z-tile/2,brass)
  }
  const tiles=cells.mesh()
  tiles.name='Dance tiles'
  const trim=inlay.mesh()
  for(const part of [tiles,trim])part.castShadow=false
  group.add(tiles,trim)
  const color=new Color(),light=new Color(0xffedb3)
  const colors=tiles.geometry.getAttribute('color')
  function shimmer(beat:number) {
    for(let i=0;i<pattern.length;i++){
      const {base,phase}=pattern[i]!
      const amount=.5+.5*Math.cos(beat*pi/2+phase)
      color.copy(base).lerp(light,.42*amount**3)
      for(let v=i*4;v<i*4+4;v++)colors.setXYZ(v,color.r,color.g,color.b)
    }
    colors.needsUpdate=true
  }
  shimmer(0)
  return {group,shimmer}
}

function lights(halfWidth:number) {
  const group=new Group()
  group.name='Party lights'
  const wire=batch(),lamps=batch(false)
  for(const side of [-1,1]){
    const cable=new QuadraticBezierCurve3(
      new Vector3(0,5.02,-2.28),new Vector3(side*halfWidth*.51,2.84,-4.25),new Vector3(side*(halfWidth-.12),4.92,-2.95))
    wire.add(new TubeGeometry(cable,28,.014,5,false),0,0,0,dark)
    for(let i=0;i<16;i++){
      const {x,y,z}=cable.getPoint((i+.5)/16)
      wire.disc(x,y-.067,z,.032,.134,teak)
      wire.disc(x,y-.143,z,.055,.057,brass)
      lamps.add(new SphereGeometry(.098,8,6),x,y-.23,z,i%3===0?0xffbd70:i%3===1?0xfff7cc:0xcbe9cb)
    }
  }
  wire.disc(0,4.84,-2.28,.019,.71,dark)
  wire.disc(0,4.53,-2.28,.126,.111,brass)
  group.add(wire.mesh(),lamps.mesh())
  return group
}

// One quad per mirrored tile. The dark core fills the gaps as the ball turns.
function mirrorBall() {
  const group=new Group()
  group.name='Mirror ball'
  group.position.set(0,3.973,-2.28)
  const core=new Mesh(new SphereGeometry(.515,32,16),new MeshBasicMaterial({color:0x486460}))
  const tiles=batch(false)
  const glints:{start:number,tint:Color,angle:number}[]=[]
  let vertices=0
  const palette=[0x91aaac,0xb9d3c3,0xede4c1,0x829b9d,0xfbf9db,0xb1c0ae,0x6a928c,0xe9c388]
  for(let j=0;j<14;j++){
    const latitude=pi*((j+.5)/14-.5)
    const count=Math.round(28*Math.cos(latitude))
    for(let i=0;i<count;i++){
      const angle=2*pi*i/count
      const tile=new PlaneGeometry(.11,.111).translate(0,0,.531).rotateX(latitude).rotateY(angle)
      const tint=palette[(i*13+j*3+i*j)%palette.length]!
      tiles.add(tile,0,0,0,tint)
      if((i+j)%3===0)glints.push({start:vertices,tint:new Color(tint),angle:angle+j*1.7})
      vertices+=4
    }
  }
  const mirrors=tiles.mesh()
  group.add(core,mirrors)
  // Moving highlights roll across individual facets over eight beats.
  const colors=mirrors.geometry.getAttribute('color')
  const reflection=new Color(),white=new Color(0xfffef0)
  function spin(beat:number) {
    group.rotation.y=beat*pi/16
    for(const {start,tint,angle} of glints){
      const gleam=(.5+.5*Math.cos(4*(angle+group.rotation.y)))**8
      reflection.copy(tint).lerp(white,gleam)
      for(let v=start;v<start+4;v++)colors.setXYZ(v,reflection.r,reflection.g,reflection.b)
    }
    colors.needsUpdate=true
  }
  spin(0)
  return {group,spin}
}

export function createParty(room:Group,layout:Layout) {
  const floor=danceFloor(),ball=mirrorBall()
  room.add(stage(),floor.group,lights(layout.halfWidth),ball.group)
  let beat=0
  return (dt:number,reduced:boolean)=>{
    if(reduced || !dt)return
    beat=(beat+dt*112/60)%32
    ball.spin(beat)
    floor.shimmer(beat)
  }
}
