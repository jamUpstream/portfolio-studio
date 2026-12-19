import {
  BoxGeometry, BufferAttribute, type BufferGeometry, CircleGeometry, Color, CylinderGeometry,
  Group, Mesh, MeshLambertMaterial, PlaneGeometry, Quaternion, RingGeometry, Shape, ShapeGeometry,
  SphereGeometry, TorusGeometry, Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const pi=Math.PI
const petrol=0x215656, teal=0x397975, mint=0x98c5ac, cream=0xffefce, gold=0xf3bd65
const orange=0xe87336, vermilion=0xd94d29, walnut=0x79442e, oak=0xd9a069, ink=0x342923

// All four meshes use room coordinates except the ball, which spins around its own centre.
function batch(name:string){
  const parts:BufferGeometry[]=[]
  function add(part:BufferGeometry,x:number,y:number,z:number,tint:number){
    const color=new Color(tint)
    const values=new Float32Array(part.getAttribute('position').count*3)
    for(let i=0;i<values.length;i+=3)color.toArray(values,i)
    part.setAttribute('color',new BufferAttribute(values,3))
    parts.push(part.translate(x,y,z))
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,roll=0){
    add(new BoxGeometry(w,h,d).rotateZ(roll),x,y,z,tint)
  }
  function mesh(){
    const result=new Mesh(mergeGeometries(parts),new MeshLambertMaterial({vertexColors:true}))
    result.name=name
    result.receiveShadow=true
    result.castShadow=name!=='Court'
    return result
  }
  return {add,box,mesh}
}

function paint(){
  const {add,mesh}=batch('Court')
  function stripe(x:number,z:number,w:number,d:number,tint=cream,y=.017){
    add(new PlaneGeometry(w,d).rotateX(-pi/2),x,y,z,tint)
  }
  // Angles increase clockwise on the floor, starting at the right sideline.
  function arc(z:number,r:number,width:number,tint:number,start=0,sweep=pi,y=.017){
    const steps=Math.max(6,Math.ceil(r*sweep*6))
    add(new RingGeometry(r-width,r,steps,1,-start-sweep,sweep).rotateX(-pi/2),0,y,z,tint)
  }
  // Leave the studio's oak boards exposed along the wings and inside the scoring arc.
  for(const side of [-1,1]){
    stripe(side*7.36,0,.29,8.12,petrol,.01)
    stripe(side*7.225,0,.062,7.92)
    stripe(side*7.41,0,.046,7.92,gold)
    stripe(0,side*3.915,14.5,.29,petrol,.01)
    stripe(0,side*3.78,14.5,.062)
    stripe(0,side*3.965,14.5,.046,gold)
    stripe(side*5.68,-3.36,.073,.86)
    stripe(side*5.605,-3.36,.08,.86,teal,.012)
    stripe(side*1.51,-1.89,.06,3.78)
    stripe(side*1.6,-1.89,.1,3.78,petrol,.012)
    for(let i=0;i<4;i++)stripe(side*1.68,-2.6+i*.6,.29,i===0 ? .16 : .06)
  }
  stripe(0,-1.89,3.02,3.78,teal,.01)
  stripe(0,0,3.08,.065)
  arc(-2.95,5.72,.075,cream)
  arc(-2.95,5.645,.08,teal,0,pi,.012)
  arc(-2.95,1.06,.054,mint)
  arc(0,1.23,.06,cream)
  for(let i=0;i<10;i++)arc(0,1.23,.055,cream,pi+i*pi/10+.04,.22)
  arc(3.78,.81,.81,petrol,pi,pi,.012)
  arc(3.78,.81,.065,cream,pi)
  arc(3.78,.64,.028,gold,pi)
  return mesh()
}

function basket(){
  const {add,box,mesh}=batch('Hoop')
  box(0,.08,-3.87,1.08,.16,.76,petrol)
  box(0,1.57,-3.88,.23,2.85,.23,walnut)
  box(0,1,-3.87,.64,1.7,.51,teal)
  box(0,1.78,-3.87,.65,.077,.52,gold)
  box(0,.28,-3.87,.65,.077,.52,petrol)
  box(0,3,-3.68,.28,.24,.48,walnut)
  for(const side of [-1,1]){
    box(side*.27,1,-3.604,.03,1.42,.014,mint)
    for(const y of [.78,.99])box(side*.099,y,-3.598,.246,.061,.021,cream,-side*.54)
  }

  // Framed cream backboard, painted target square and spring bracket.
  box(0,3.07,-3.43,2.26,1.38,.12,petrol)
  box(0,3.07,-3.354,2.12,1.24,.043,cream)
  box(0,2.41,-3.418,2.25,.11,.19,teal)
  box(0,2.96,-3.325,1.05,.72,.02,vermilion)
  box(0,2.96,-3.311,.935,.605,.016,cream)
  for(const side of [-1,1]){
    for(const y of [2.56,3.58])add(new CircleGeometry(.033,8),side*.945,y,-3.329,walnut)
    for(let i=0;i<3;i++)box(side*(.665+.113*i),3.07,-3.318,.064,.27,.017,i===0?orange:teal,-side*.33)
  }
  box(0,2.62,-3.278,.27,.16,.09,petrol)
  box(0,2.65,-3.26,.23,.052,.12,vermilion)
  add(new TorusGeometry(.34,.029,8,36).rotateX(pi/2),0,2.65,-2.95,vermilion)

  // Interlaced cords alternate half a notch around each row, leaving an open throat.
  const up=new Vector3(0,1,0)
  const radii=[.334,.298,.238,.219,.218]
  function knot(step:number,row:number){
    const a=step*pi/6, r=radii[row]!
    return new Vector3(r*Math.cos(a),2.635-row*.135,-2.95+r*Math.sin(a))
  }
  for(let j=0;j<4;j++)for(let i=0;i<12;i++)for(const dir of [-1,1]){
    const step=i+(j%2)*.5
    const a=knot(step,j),b=knot(step+dir*.5,j+1)
    const mid=a.clone().lerp(b,.5)
    const cord=new CylinderGeometry(.009,.009,a.distanceTo(b)+.006,4,1,true)
    cord.applyQuaternion(new Quaternion().setFromUnitVectors(up,b.sub(a).normalize()))
    add(cord,mid.x,mid.y,mid.z,cream)
  }
  add(new TorusGeometry(.218,.009,4,24).rotateX(pi/2),0,2.095,-2.95,cream)
  return mesh()
}

function basketball(part:ReturnType<typeof batch>,x=0,y=0,z=0,playable=false){
  const segments=playable?32:12
  const tilt=playable?0:Math.sin(x*13+y*7)*.83
  part.add(new SphereGeometry(.161,segments,segments/2),x,y,z,orange)
  const seam=()=>new TorusGeometry(.157,.006,5,segments)
  part.add(seam().rotateX(pi/2).rotateZ(tilt),x,y,z,ink)
  part.add(seam().rotateY(pi/2).rotateZ(tilt),x,y,z,ink)
  // Two smaller circles bow inwards on one face of the ball.
  if(playable)for(const side of [-1,1]){
    const r=Math.sqrt(.157**2-.086**2)
    const panel=new TorusGeometry(r,.006,6,segments).translate(0,0,.086).rotateY(side*1.29)
    part.add(panel,x,y,z,ink)
  }
}

function equipment(){
  const kit=batch('Equipment')
  const {add,box}=kit
  for(const side of [-1,1]){
    const x=side*5.8
    for(const edge of [-1,1]){
      const post=x+edge*.835
      box(post,.69,-3.63,.107,1.11,.54,teal)
      box(post,1.224,-3.63,.12,.076,.56,gold)
      for(const dz of [-.166,.166]){
        add(new CylinderGeometry(.098,.098,.068,12).rotateX(pi/2),post,.098,-3.63+dz,ink)
        add(new CircleGeometry(.042,10),post,.098,-3.595+dz,oak)
      }
    }
    for(const y of [.26,.8]){
      box(x,y,-3.63,1.58,.082,.49,walnut)
      for(const z of [-3.855,-3.405])box(x,y+.068,z,1.58,.12,.052,oak)
      box(x,y+.068,-3.372,1.58,.034,.022,cream)
      for(let i=-1;i<=1;i++)basketball(kit,x+i*.47,y+.204,-3.63)
    }

    // Hanging pennants echo the diamond stitch on the Studio furniture.
    const tint=side<0?vermilion:petrol
    for(const dx of [-.415,.415]){
      box(x+dx,4.34,-4.048,.044,.77,.04,walnut)
      box(x+dx,4.71,-4.095,.053,.053,.109,walnut)
    }
    box(x,3.96,-4.045,1.52,.066,.066,oak)
    for(const dx of [-.77,.77])add(new SphereGeometry(.069,8,6),x+dx,3.96,-4.045,gold)
    const flag=new Shape()
    flag.moveTo(-.62,0)
    flag.lineTo(-.62,-1.32)
    flag.lineTo(0,-1.68)
    flag.lineTo(.62,-1.32)
    flag.lineTo(.62,0)
    add(new ShapeGeometry(flag),x,3.94,-4.04,tint)
    box(x,3.777,-4.026,1.24,.061,.014,gold)
    for(const edge of [-1,1]){
      box(x+edge*.55,3.22,-4.025,.028,1.12,.012,cream)
      box(x+edge*.275,2.505,-4.025,.66,.045,.012,gold,edge*.53)
    }
    box(x,3.18,-4.016,.544,.544,.014,cream,pi/4)
    box(x,3.18,-4,.423,.423,.014,tint,pi/4)
    box(x,3.18,-3.984,.216,.216,.014,gold,pi/4)
  }
  return kit.mesh()
}

export function courtArt(){
  const ball=batch('Ball')
  basketball(ball,0,0,0,true)
  return new Group().add(paint(),basket(),equipment(),ball.mesh())
}
