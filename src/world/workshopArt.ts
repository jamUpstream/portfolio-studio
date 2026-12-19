import {
  BoxGeometry, BufferAttribute, type BufferGeometry, CircleGeometry, Color, CylinderGeometry,
  Group, Mesh, MeshLambertMaterial, PlaneGeometry, TorusGeometry,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const walnut=0x76482d,oak=0xbd7748,birch=0xe5a968,cork=0xd69560
const pine=0x265549,sage=0x688768,fern=0x9fb892,ink=0x392e2a
const brass=0xf6b957,ivory=0xffedc5,iron=0x4c5151,steel=0xa7bdba
const chili=0xd95b3f,ocean=0x42899a,plum=0x795674

function batch(name:string,cx=0){
  const parts:BufferGeometry[]=[]
  function add(shape:BufferGeometry,x:number,y:number,z:number,tint:number){
    const g=shape.index?shape.toNonIndexed():shape
    const rgb=new Float32Array(g.getAttribute('position').count*3),color=new Color(tint)
    for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i)
    g.setAttribute('color',new BufferAttribute(rgb,3))
    parts.push(g.translate(x+cx,y,z))
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,angle=0){
    add(new BoxGeometry(w,h,d).rotateZ(angle),x,y,z,tint)
  }
  function drum(x:number,y:number,z:number,r:number,h:number,tint:number,base=r){
    add(new CylinderGeometry(r,base,h,10),x,y,z,tint)
  }
  function dot(x:number,y:number,z:number,r:number,tint:number){
    add(new CircleGeometry(r,10),x,y,z,tint)
  }
  function mesh(){
    const m=new Mesh(mergeGeometries(parts),new MeshLambertMaterial({vertexColors:true}))
    m.name=name
    m.receiveShadow=m.castShadow=true
    return m
  }
  return {add,box,drum,dot,mesh}
}
type Kit=ReturnType<typeof batch>

function pencils({drum,add}:Kit,x:number,y:number,z:number,r:number){
  drum(x,y+r,z,r,2*r,pine,r*.86)
  drum(x,y+1.93*r,z,1.05*r,.25*r,brass)
  drum(x,y+2.06*r,z,.93*r,.02*r,ink)
  for(let i=-2;i<=2;i++){
    const h=r*(2.35-.17*Math.abs(i)),tilt=-.18*i
    const pencil=new CylinderGeometry(.115*r,.115*r,h,6)
    const tip=new CylinderGeometry(0,.115*r,.36*r,6)
    const dx=x+i*.28*r,dz=z+(i%2)*.24*r
    add(pencil.rotateZ(tilt),dx,y+2.52*r,dz,[chili,fern,brass,ocean,ivory][i+2]!)
    add(tip.translate(0,.5*h+.18*r,0).rotateZ(tilt),dx,y+2.52*r,dz,birch)
  }
}

function pinboard(){
  const kit=batch('Board'),{box,dot}=kit
  // The entire cork front stays at z=-3.48 for the live notes.
  box(0,2.1,-3.61,4.42,2.48,.16,walnut)
  box(0,2.1,-3.508,4.12,2.24,.056,cork)
  for(const side of [-1,1]){
    const x=side*2.14
    box(x,.08,-3.65,.32,.16,.78,walnut)
    box(x,.165,-3.65,.26,.06,.66,birch)
    box(x,1.78,-3.575,.17,3.18,.2,oak)
    box(x,.42,-3.575,.185,.13,.215,pine)
    box(x,.5,-3.575,.185,.035,.215,brass)
    box(side*2.044,2.1,-3.47,.035,2.23,.054,brass)
    box(0,2.1+side*1.132,-3.47,4.1,.035,.054,brass)
    box(0,2.1+side*1.226,-3.53,4.56,.16,.22,oak)
    box(0,2.1+side*1.23,-3.414,4.54,.042,.024,birch)
    for(const y of [.875,3.33]){
      box(x,y,-3.39,.229,.174,.05,pine)
      dot(x,y,-3.36,.043,brass)
    }
    for(const dx of [.58,1.73]){
      box(side*dx,3.269,-3.4,.14,.19,.08,brass)
      box(side*dx,3.344,-3.351,.08,.038,.02,walnut)
    }
  }
  box(0,3.375,-3.388,.68,.208,.096,pine)
  for(const i of [-1,0,1]){
    const d=i?.073:.135
    box(i*.182,3.377,-3.33,d,d,.035,brass,Math.PI/4)
  }
  box(0,.61,-3.53,3.35,.075,.47,walnut)
  box(0,.655,-3.31,3.36,.092,.069,birch)
  pencils(kit,-1.45,.648,-3.548,.094)
  for(const side of [-1,1]){
    box(side*1.34,.706,-3.65,.09,.51,.086,pine)
    box(side*1.34,.475,-3.575,.09,.24,.23,pine)
    for(const [i,color] of [ivory,sage,brass].entries()){
      box(side*.91,.684+.075*i,-3.56,.53-.058*i,.07,.28,color)
      box(side*.91,.684+.075*i,-3.417,.42-.058*i,.044,.01,ivory)
    }
  }
  return kit.mesh()
}

function lamp({box,drum,dot}:Kit,side:number){
  const x=side*1.15
  drum(x,1.078,-3.287,.146,.095,iron,.173)
  box(x,1.49,-3.28,.056,.85,.08,iron,.21*side)
  box(x-side*.342,2.028,-3.28,.589,.056,.08,iron,-.434*side)
  dot(x-.088*side,1.907,-3.235,.064,brass)
  const head=x-.595*side
  drum(head,2.157,-3.277,.078,.113,brass)
  drum(head,2.026,-3.277,.073,.187,pine,.205)
  drum(head,1.926,-3.277,.204,.028,brass)
  drum(head,1.901,-3.277,.185,.029,0xffefb0)
}

// Separate handles, heads and hanging hooks read clearly at room scale.
function tools({box,dot,add,drum}:Kit,side:number){
  for(const [i,paint] of [chili,brass,ocean].entries()){
    const x=side*(-1.06+.25*i)
    box(x,1.995,-3.445,.039,.27,.075,steel)
    box(x,1.748,-3.432,.095,.306,.088,paint)
    box(x,1.636,-3.43,.098,.038,.095,walnut)
    if(side<0){
      box(x,2.126,-3.432,.119,.104,.085,iron)
      box(x,2.257,-3.432,.114,.164,.074,i===1?ivory:birch)
    }else{
      box(x,2.159,-3.432,.033,.168,.056,iron)
      box(x,2.243,-3.432,.06,.049,.052,steel)
    }
  }
  box(-.81*side,1.946,-3.391,.82,.06,.082,brass)
  for(const edge of [-.357,.357])box(-.81*side+edge,1.946,-3.464,.055,.06,.129,pine)
  const x=.097*side
  if(side<0){
    // Tailor's scissors with brass finger holes.
    for(const i of [-1,1]){
      box(x+i*.056,2.083,-3.358,.058,.697,.041,steel,-i*.22)
      add(new TorusGeometry(.094,.024,5,14),x-i*.126,1.68,-3.348,brass)
      box(x-i*.126,1.744,-3.423,.041,.041,.218,birch)
    }
    dot(x,1.89,-3.32,.037,walnut)
  }else{
    box(x,1.875,-3.399,.076,.63,.098,birch)
    box(x,1.669,-3.393,.097,.233,.118,chili)
    box(x,2.223,-3.414,.438,.138,.143,iron)
    box(x+.207,2.223,-3.408,.077,.175,.162,steel)
    for(const i of [-1,1])box(x+i*.114,2.132,-3.429,.044,.047,.186,brass)
  }
  for(const [i,color] of [sage,chili,brass].entries()){
    const x=side*(-.928+i*.276)
    drum(x,1.194,-3.24,.088,.266,color)
    for(const y of [1.054,1.339])drum(x,y,-3.24,.11,.042,birch)
    drum(x,1.365,-3.24,.025,.035,walnut)
  }
}

function bench(side:number){
  const kit=batch(side<0?'LeftBench':'RightBench',side*4.08)
  const {box,add,dot}=kit
  box(0,.944,-2.85,2.78,.172,1.62,birch)
  box(0,.858,-2.85,2.775,.055,1.615,oak)
  box(0,.569,-2.889,2.545,.59,1.34,walnut)
  box(0,.316,-2.873,2.61,.106,1.37,pine)
  for(const i of [-1,1]){
    for(const z of [-2.21,-3.505]){
      box(i*1.246,.44,z,.193,.866,.192,oak)
      box(i*1.246,.093,z,.208,.186,.205,pine)
    }
    for(const y of [.485,.724]){
      box(i*.568,y,-2.18,1.092,.213,.113,sage)
      box(i*.568,y,-2.111,.353,.032,.055,brass)
    }
  }
  // The tool panel and lamp stay behind the 96 cm strip for project models.
  box(0,1.897,-3.582,2.53,1.73,.128,side<0?pine:sage)
  for(let i=-8;i<=8;i++)for(let j=0;j<10;j++){
    add(new PlaneGeometry(.027,.027),i*.14,1.3+j*.143,-3.515,ink)
  }
  for(const i of [-1,1]){
    box(i*1.292,1.902,-3.565,.087,1.78,.159,oak)
    box(0,1.91+i*.821,-3.566,2.668,.114,.168,birch)
    for(const y of [1.088,2.731])dot(i*1.29,y,-3.476,.026,brass)
  }
  lamp(kit,side)
  tools(kit,side)
  return kit.mesh()
}

function cart(kit:Kit,side:number){
  const {box,drum,add}=kit
  const x=side*4.36,z=3.22
  for(const i of [-1,1])for(const j of [-1,1]){
    const dx=x+i*.735,dz=z+j*.441
    add(new CylinderGeometry(.119,.119,.087,12).rotateX(Math.PI/2),dx,.119,dz,iron)
    add(new CylinderGeometry(.06,.06,.099,10).rotateX(Math.PI/2),dx,.119,dz,brass)
    box(dx,.561,dz,.081,.756,.081,walnut)
  }
  for(const y of [.256,.819]){
    box(x,y,z,1.632,.079,1.052,pine)
    for(const i of [-1,1]){
      box(x,y+.085,z+i*.5,1.635,.132,.067,sage)
      box(x+i*.779,y+.085,z,.073,.132,.98,sage)
    }
  }
  for(const i of [-1,1]){
    box(x+side*.786,1.017,z+i*.376,.064,.39,.065,brass)
    for(const [n,color] of [brass,ivory,fern].entries()){
      box(x+i*.365,.335+.092*n,z,.656-.049*n,.089,.872,color)
    }
  }
  box(x+side*.786,1.221,z,.084,.088,.869,oak)
  // Paper rolls and a band of five paint tins on the top shelf.
  for(let i=0;i<3;i++){
    const dx=x+side*(-.538+i*.217),h=.688-i*.085,dz=z+side*.272
    drum(dx,.86+h/2,dz,.101,h,ivory)
    drum(dx,.86+h/2,dz,.105,.11,i===1?ocean:brass)
    drum(dx,.864+h,dz,.068,.01,walnut)
  }
  pencils(kit,x+.456*side,.865,z+.165*side,.171)
  for(const [i,color] of [chili,brass,fern,ocean,plum].entries()){
    const dx=x+(i-2)*.273,dz=z-side*.261
    drum(dx,.994,dz,.126,.271,color)
    drum(dx,1.032,dz,.13,.092,ivory)
    drum(dx,1.147,dz,.133,.04,steel)
    drum(dx,1.169,dz,.102,.01,color)
  }
}

export function workshopArt():Group{
  const supplies=batch('Supplies')
  for(const side of [-1,1])cart(supplies,side)
  return new Group().add(pinboard(),bench(-1),bench(1),supplies.mesh())
}
