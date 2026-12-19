import {
  BoxGeometry, BufferAttribute, type BufferGeometry, CircleGeometry, Color, CylinderGeometry,
  Group, Mesh, MeshLambertMaterial, OctahedronGeometry, Shape, ShapeGeometry, SphereGeometry,
  TorusGeometry,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const pi=Math.PI, cream=0xffefcd, gold=0xf6bd5f, caramel=0xcf8850, clay=0xcf714a
const walnut=0x7f452c, roast=0x492c24, forest=0x255547, pine=0x397565, sage=0x98b788

// Keep only the cup in local space. The other five batches include their world offsets.
function batch(name:string,cx=0,cz=0) {
  const parts:BufferGeometry[]=[]
  function add(shape:BufferGeometry,x:number,y:number,z:number,tint:number){
    const g=shape.index?shape.toNonIndexed():shape
    const c=new Color(tint),rgb=new Float32Array(g.getAttribute('position').count*3)
    for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i)
    g.setAttribute('color',new BufferAttribute(rgb,3))
    parts.push(g.translate(cx+x,y,cz+z))
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,c:number,tilt=0){
    add(new BoxGeometry(w,h,d).rotateZ(tilt),x,y,z,c)
  }
  function drum(x:number,y:number,z:number,r:number,h:number,c:number,base=r,n=10){
    add(new CylinderGeometry(r,base,h,n),x,y,z,c)
  }
  function gem(x:number,y:number,z:number,r:number,c:number){
    add(new OctahedronGeometry(r),x,y,z,c)
  }
  function mesh(){
    const result=new Mesh(mergeGeometries(parts),new MeshLambertMaterial({vertexColors:true}))
    result.name=name
    result.receiveShadow=result.castShadow=name!=='Lanterns'
    return result
  }
  return {add,box,drum,gem,mesh}
}
type Kit=ReturnType<typeof batch>

function sprig({gem,add}:Kit,x:number,y:number,z:number,r:number,bloom?:number){
  for(let i=0;i<8;i++){
    const a=i*pi*.75, h=r*(i%2?.75:1)
    const leaf=new OctahedronGeometry(1).scale(.25*r,h,.32*r)
    leaf.rotateZ(i%2?.96:.55).rotateY(a)
    add(leaf,x-.35*r*Math.cos(a),y+.44*r,z+.35*r*Math.sin(a),[forest,0x659352,sage,0x497949][i%4]!)
  }
  if(bloom){
    for(let i=0;i<5;i++)gem(x+.26*r*Math.cos(i*1.257),y+1.35*r+.14*r*Math.sin(i*2),z+.26*r*Math.sin(i*1.257),r*.25,bloom)
    gem(x,y+1.46*r,z,r*.22,gold)
  }
}

function pot(kit:Kit,x:number,z:number,r:number,bloom?:number){
  kit.drum(x,r*.67,z,r,1.34*r,clay,.72*r)
  kit.drum(x,r*1.23,z,1.05*r,r*.19,caramel)
  kit.drum(x,r*1.34,z,r*.86,r*.04,roast)
  sprig(kit,x,r*1.35,z,r*1.13,bloom)
}

function pastry({add}:Kit,x:number,y:number,z:number){
  for(let i=-2;i<=2;i++){
    const knot=new SphereGeometry(1,6,4).scale(.049,.066-.012*Math.abs(i),.084-.013*Math.abs(i))
    add(knot.rotateY(.42*i),x+i*.041,y+.043,z+.012*i*i,i%2?caramel:0xf7b359)
  }
}

function coffee({drum,add}:Kit,x:number,y:number,z:number,handle=1){
  drum(x,y+.015,z,.13,.03,cream,.11,14)
  drum(x,y+.09,z,.082,.12,cream,.055)
  drum(x,y+.151,z,.066,.003,roast)
  add(new TorusGeometry(.04,.012,4,9),x+.083*handle,y+.086,z,cream)
}

function takeaway(){
  const cup=batch('Cup')
  cup.drum(0,-.013,0,.075,.204,cream,.057,20)
  cup.drum(0,-.013,0,.072,.09,forest,.064,20)
  cup.drum(0,.098,0,.08,.034,walnut,.08,20)
  cup.box(0,-.013,.068,.033,.033,.009,gold,pi/4)
  return cup.mesh()
}

function espresso(kit:Kit){
  const {box,add,drum}=kit
  box(-.47,1.02,0,.95,.08,.6,roast)
  box(-.47,1.28,-.2,.89,.5,.21,pine)
  box(-.47,1.555,0,.97,.27,.59,forest)
  box(-.47,1.558,.302,.89,.191,.021,gold)
  box(-.47,1.696,0,.95,.041,.54,caramel)
  for(const x of [-.718,-.222]){
    drum(x,1.39,.095,.078,.1,walnut)
    coffee(kit,x,1.06,.1)
    for(let i=0;i<2;i++)drum(x,1.78+i*.072,0,.073,.116,cream,.061)
    add(new CircleGeometry(.042,10),x,1.555,.318,forest)
  }
  add(new CircleGeometry(.082,16),-.47,1.55,.318,cream)
  box(-.47,1.561,.323,.012,.102,.008,roast,-.69)
  drum(-1.255,1.19,-.08,.122,.42,forest)
  drum(-1.255,1.534,-.08,.192,.267,walnut,.107)
  drum(-1.255,1.679,-.08,.208,.036,gold)
}

function kiosk(lights:Kit){
  const kit=batch('Kiosk',-3.15,-2.75)
  const {add,box,drum}=kit
  // Fluted service counter, shelves and brass coffee-bean seal.
  box(0,.465,0,3.48,.93,1.49,forest)
  for(let i=-14;i<=14;i++)box(.117*i,.486,.755,.059,.726,.026,pine)
  for(const y of [.105,.88])box(0,y,0,3.54,.075,1.554,caramel)
  box(0,.96,0,3.62,.08,1.62,walnut)
  box(0,.995,0,3.62,.027,1.624,caramel)
  for(const [r,z,c] of [[.343,.779,gold],[.312,.789,forest]] as const)add(new CircleGeometry(r,24),0,.486,z,c)
  add(new SphereGeometry(1,10,6).scale(.14,.234,.021).rotateZ(-.47),0,.486,.797,cream)
  box(0,.486,.816,.022,.386,.017,walnut,-.47)
  for(const side of [-1,1]){
    box(side*1.722,1.935,-.666,.143,2.34,.143,walnut)
    box(side*1.72,1.89,.663,.096,1.865,.096,caramel)
    box(side*1.72,2.567,.66,.138,.14,.139,gold)
  }
  box(0,2.112,-.607,3.47,.073,.34,caramel)
  for(let i=0;i<7;i++){
    const x=i*.422-1.356
    box(x,2.303,-.598,.26,.307,.195,i%2?clay:cream)
    box(x,2.451,-.598,.281,.035,.21,walnut)
    box(x,2.3,-.492,.13,.13,.019,gold,pi/4)
  }
  espresso(kit)
  // Open two-tier pastry display with thin mullions.
  for(const y of [1.05,1.39,1.725])box(.941,y,.238,1.18,.05,.674,caramel)
  for(const x of [.386,1.496])for(const z of [-.064,.545])box(x,1.389,z,.045,.684,.045,walnut)
  for(const y of [1.077,1.417])for(let i=-1;i<=1;i++){
    const x=.941+i*.323
    drum(x,y+.016,.299,.144,.032,cream)
    if(y<1.1)pastry(kit,x,y+.032,.299)
    else{
      drum(x,y+.067,.299,.096,.07,walnut)
      drum(x,y+.111,.299,.097,.026,cream)
      kit.gem(x,y+.146,.299,.038,clay)
    }
  }
  coffee(kit,-.041,1.009,.589)
  for(const side of [-1,1]){
    const x=side*1.28
    drum(x,2.698,.026,.016,.465,roast)
    drum(x,2.486,.026,.051,.14,forest,.165)
    lights.add(new SphereGeometry(.093,10,6),x,2.396,.026,0xffd68a)
  }

  // A sloping striped canopy with individually scalloped front flaps.
  const slope=.212
  for(let i=-5;i<=5;i++){
    const x=i*.354,c=i%2?forest:cream
    add(new BoxGeometry(.354,.064,2.074).rotateX(slope),x,2.972,0,c)
    const valance=new Shape()
    valance.moveTo(-.177,.01)
    valance.lineTo(-.177,-.096)
    valance.absarc(0,-.096,.177,pi,2*pi,false)
    valance.lineTo(.177,.01)
    add(new ShapeGeometry(valance,5),x,2.774,1.02,c)
    box(x,2.737,.995,.354,.115,.048,c)
  }
  add(new BoxGeometry(3.88,.025,2.05).rotateX(slope),0,2.932,0,cream)
  return kit.mesh()
}

function bistro(kit:Kit,x:number,z:number){
  const {drum}=kit
  drum(x,.04,z,.227,.08,forest,.29)
  drum(x,.345,z,.061,.61,forest)
  drum(x,.138,z,.068,.17,gold)
  drum(x,.641,z,.38,.085,walnut,.356,20)
  drum(x,.684,z,.38,.032,caramel,.38,20)
  coffee(kit,x-.146,.7,z-.105,-1)
  drum(x+.105,.717,z+.117,.142,.034,cream,.119)
  pastry(kit,x+.105,.734,z+.117)
}

function garden(){
  const kit=batch('Garden',3.45,-2.86)
  const {add,drum,gem}=kit
  bistro(kit,0,0)
  drum(0,1.828,0,.035,2.394,walnut)
  // Alternating golden cloth panels, hem, finial and ribs.
  for(let i=0;i<14;i++){
    const a=pi*i/7, span=pi/7,c=i%2?0xe99b34:cream
    add(new CylinderGeometry(.052,1.281,.598,1,1,true,a,span),0,2.57,0,c)
    add(new CylinderGeometry(1.281,.052,.598,1,1,true,a,span).rotateX(pi),0,2.562,0,c)
    add(new CylinderGeometry(1.281,1.293,.126,1,1,true,a,span),0,2.208,0,c)
  }
  drum(0,2.92,0,.113,.092,gold)
  gem(0,3.001,0,.089,caramel)
  pot(kit,-1.062,.19,.33,0xff9255)
  pot(kit,-.751,-.519,.261,cream)
  pot(kit,.717,.518,.222,0xffab41)
  pot(kit,1.022,-.218,.398)
  drum(1.022,1.208,-.218,.045,1.424,walnut,.081)
  for(let i=0;i<5;i++){
    const a=i*2*pi/5,x=1.022+.213*Math.cos(a),z=-.218+.247*Math.sin(a),y=1.78+.11*Math.sin(a)
    add(new SphereGeometry(.305,7,5),x,y,z,i%2?0x548354:0x6f9b50)
    gem(x,y-.083,z+.29,.092,gold)
    gem(x-.119,y+.062,z-.26,.085,gold)
  }
  add(new SphereGeometry(.368,8,5),1.022,2.074,-.219,sage)
  return kit.mesh()
}

function lounge(){
  const kit=batch('Lounge')
  const {box,add}=kit
  for(const side of [-1,1]){
    bistro(kit,2.7*side,3.45)
    for(const x of [1.6*side,3.8*side]){
      // Cane chairs face the horizon. Leave the front of the cushion completely clear.
      for(const s of [-1,1]){
        box(x+s*.516,.29,3.284,.077,.58,.079,walnut)
        box(x+s*.516,.47,3.999,.077,.94,.079,caramel)
        box(x+s*.516,.595,3.64,.102,.07,.897,caramel)
      }
      box(x,.228,3.64,1.141,.08,.909,caramel)
      box(x,.332,3.572,.922,.136,.797,side>0?0x8fa985:sage)
      box(x,.33,3.572,.938,.021,.804,cream)
      box(x,.881,4,.981,.088,.09,caramel)
      for(let i=-5;i<=5;i++)box(x+i*.083,.56,3.998,.03,.62,.029,caramel)
      for(let i=0;i<5;i++)box(x,.436+i*.081,3.998,.969,.031,.024,gold)
      box(x,.696,4.038,.306,.306,.03,forest,pi/4)
      box(x,.696,4.059,.214,.214,.018,cream,pi/4)
      box(x,.696,4.075,.137,.137,.022,clay,pi/4)
      add(new BoxGeometry(.88,.417,.127).rotateX(.121),x,.618,3.913,cream)
      for(const s of [-1,1]){
        add(new BoxGeometry(.035,.409,.009).rotateX(.121),x+s*.346,.626,3.846,caramel)
        add(new BoxGeometry(.015,.409,.009).rotateX(.121),x+s*.296,.626,3.846,forest)
      }
    }
  }
  return kit.mesh()
}

function planters(){
  const kit=batch('Planters')
  for(const [x,count] of [[-5.229,1],[0,6],[5.229,1]] as const){
    const w=count*.432
    kit.box(x,.2,-4.08,w,.4,.415,clay)
    kit.box(x,.394,-4.08,w+.042,.074,.457,caramel)
    kit.box(x,.433,-4.08,w-.039,.023,.356,roast)
    for(let i=0;i<count;i++){
      sprig(kit,x-w/2+.216+.432*i,.45,-4.08,.207,i%2?0xf39e46:cream)
    }
  }
  return kit.mesh()
}

export function cafeArt(){
  const lights=batch('Lanterns',-3.15,-2.75)
  const bar=kiosk(lights)
  return new Group().add(bar,garden(),lounge(),planters(),takeaway(),lights.mesh())
}
