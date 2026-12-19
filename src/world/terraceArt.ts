import { joinery } from './desks.ts'

const teak=0xb48660, oak=0xddb98c, walnut=0x805133, brass=0xeab76c
const sage=0x819983, spruce=0x526955, celery=0xa6b99f

function deckBoards(){
  const {box,finish}=joinery()
  box(0,-.14,6.17,6.6,.18,2.86,walnut)
  box(0,-.102,6.17,6.59,.09,2.85,teak)
  const grain=[0xc8996b,0xd0a578,0xc09166,0xd6a879]
  for(let i=0;i<11;i++){
    const z=4.87+i*.26
    const seam=(i%3-1)*1.46
    for(const side of [-1,1]){
      const x=(side*3.3+seam)/2
      box(x,-.03,z,3.3-side*seam-.009,.06,.251,grain[(i+(side+1))%4]!)
    }
  }
  const deck=finish()
  deck.name='Deck'
  return deck
}

// Hardware and mouldings repeat on both faces so the leaves read from the terrace.
function door(side:number){
  const {box,finish}=joinery()
  const x=side*.62,z=4.57
  box(x,.608,z,1.23,1.184,.096,sage)
  box(x,3.385,z,1.23,.17,.096,sage)
  for(const edge of [-1,1]){
    box(x+edge*.553,2.25,z,.124,2.1,.096,sage)
    box(x+edge*.489,2.25,z,.024,2.1,.106,celery)
    box(x+edge*.505,.61,z,.047,.92,.123,celery)
  }
  box(x,2.25,z,.044,2.1,.076,sage)
  for(const y of [1.9,2.6])box(x,y,z,.964,.044,.072,sage)
  for(const y of [1.2,3.3])box(x,y,z,1.22,.056,.113,celery)
  for(const y of [.16,1.06])box(x,y,z,.98,.044,.123,celery)
  box(x,.61,z,.96,.85,.105,spruce)
  box(x,.61,z,.895,.78,.116,0x76917b)
  for(const face of [-1,1]){
    const at=(offset:number)=>z+face*offset
    // Inlaid lozenge echoes the embroidery on the bench cushions.
    box(x,.61,at(.061),.24,.24,.01,celery,0,Math.PI/4)
    box(x,.61,at(.068),.176,.176,.01,spruce,0,Math.PI/4)
    box(x,.61,at(.074),.067,.067,.01,brass,0,Math.PI/4)
    box(side*.081,1.21,at(.059),.11,.286,.025,walnut,.01)
    box(side*.081,1.21,at(.074),.085,.253,.012,brass)
    box(side*.081,1.133,at(.082),.023,.043,.009,walnut)
    box(side*.081,1.26,at(.115),.057,.056,.078,0xb88646)
    box(side*.18,1.26,at(.162),.262,.051,.052,brass,.018)
    for(const y of [.31,1.76,3.17])box(side*1.216,y,at(.055),.038,.195,.038,brass)
  }
  const leaf=finish()
  leaf.name=side<0?'Left':'Right'
  return leaf
}

function railing(){
  const {box,finish}=joinery()
  const glow=joinery()
  function post(x:number,z:number,lit:boolean){
    box(x,.476,z,.129,.952,.129,teak)
    box(x,.082,z,.156,.164,.156,walnut)
    box(x,.82,z,.138,.035,.138,brass)
    box(x,.969,z,.16,.054,.16,oak,.008)
    if(!lit)return
    box(x,1.01,z,.151,.04,.151,spruce)
    glow.box(x,1.122,z,.121,.189,.121,0xffe4a6,.012)
    for(const dx of [-.061,.061])for(const dz of [-.061,.061])
      box(x+dx,1.122,z+dz,.013,.19,.013,spruce)
    box(x,1.23,z,.16,.036,.16,spruce)
    box(x,1.256,z,.118,.022,.118,sage)
    box(x,1.286,z,.046,.044,.046,brass,.008)
  }

  for(const side of [-1,1]){
    const x=side*3.22
    for(const z of [4.82,6.17,7.52])post(x,z,z!==6.17)
    post(side*1.61,7.52,false)
    box(x,.155,6.17,.08,.09,2.7,teak)
    box(x,.899,6.17,.145,.082,2.7,oak,.009)
    for(let i=1;i<14;i++)if(i!==7)box(x,.53,4.82+2.7*i/14,.056,.67,.049,sage)

    // Two planter boxes leave the centre of the view clear.
    const cx=side*2.395
    box(cx,.705,7.265,1.23,.228,.31,teak)
    box(cx,.811,7.265,1.28,.057,.345,oak,.008)
    box(cx,.841,7.265,1.18,.013,.255,walnut)
    for(const strap of [-.48,.48])box(cx+strap,.701,7.265,.042,.219,.319,spruce)
    for(let i=0;i<6;i++){
      const stem=cx-.49+.196*i,z=7.264+.048*Math.sin(5*i)
      const y=.983+.06*Math.cos(4*i+side)
      box(stem,(y+.84)/2,z,.014,y-.84,.014,spruce)
      for(const dir of [-1,1])box(stem+dir*.05,.896,z,.053,.141,.061,dir>0?0x65844d:0x95aa68,0,-dir*.87)
      const petals=[0xffc658,0xfff4d8,0xe49270][i%3]!
      for(let p=0;p<5;p++){
        const a=p*Math.PI*.4+i
        box(stem+.037*Math.sin(a),y+.037*Math.cos(a),z,.036,.053,.031,petals,0,-a)
      }
      box(stem,y,z,.044,.044,.043,0xd58132,0,.46)
    }
  }
  post(0,7.52,false)
  box(0,.155,7.52,6.44,.09,.08,teak)
  box(0,.899,7.52,6.44,.082,.145,oak,.009)
  for(let i=-15;i<=15;i++)if(i%8)box(i*1.61/8,.53,7.52,.049,.67,.056,sage)
  const rails=finish(),lanterns=glow.finish()
  rails.name='Rails'
  lanterns.name='Lanterns'
  lanterns.castShadow=lanterns.receiveShadow=false
  return {rails,lanterns}
}

// Match the five world-space batches in the owner collection. Pivots belong to the controller.
export function terraceArt(){
  const {rails,lanterns}=railing()
  return {deck:deckBoards(),rails,left:door(-1),right:door(1),lanterns}
}
