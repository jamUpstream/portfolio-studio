import { BoxGeometry, Group, Mesh, MeshBasicMaterial, type Object3D } from 'three'
import { joinery } from './desks.ts'

const gold=0xf7ae37,cream=0xffe6a2,brass=0xb76923,oak=0x985434,walnut=0x572d26
const ink=0x123342,pine=0x186764,red=0xc24543

type Case='Records'|'Personal'|'Milestones'

// Glass stops behind the front stiles. No depth writes over the miniature figures.
function glaze(name:Case,body:Object3D){
  const group=new Group()
  group.name=name
  group.userData=body.userData
  const pane=new Mesh(new BoxGeometry(name==='Records'?6.18:2.18,1.28,.90),
    new MeshBasicMaterial({color:0xbffbff,transparent:true,depthWrite:false,opacity:.062}))
  pane.position.y=1.52
  group.add(body,pane)
  return group
}

function cabinet(name:Case){
  const {box,finish}=joinery()
  const long=name==='Records', width=long?6.4:2.4
  const stain=name==='Personal'?0x753544:name==='Milestones'?pine:ink
  box(0,.44,0,width-.11,.88,1,oak)
  for(const y of [.12,.82,2.26]){
    box(0,y,0,width,.16,1.067,walnut)
    box(0,y-.025,0,width,.024,1.08,gold)
  }
  box(0,1.53,-.442,width-.22,1.30,.09,stain)
  for(const sign of [-1,1]){
    const x=sign*(width/2-.115)
    for(const z of [-.44,.44])box(x,1.54,z,.086,1.3,.09,brass)
    box(x,.105,0,.14,.21,.97,walnut)
  }
  const count=long?5:1
  for(let i=0;i<count;i++){
    const x=long?(i-2)*1.24:0
    box(x,.52,.5,long?1.16:2.02,.486,.058,gold)
    box(x,.53,.524,long?1.105:1.96,.455,.026,ink)
    box(x,2.172,0,.45,.032,.48,cream)
    box(x,.964,0,long?.65:1.36,.155,.65,walnut)
    box(x,1.04,0,long?.68:1.42,.048,.68,gold)
    if(long){
      box(x,1.184,0,.15,.25,.15,brass)
      box(x,1.305,0,.51,.07,.41,cream)
      if(i===0){
        // Pixel lightning
        for(let k=0;k<3;k++)box(x+(k-1)*.089,1.45+.19*k,0,.22,.25,.18,gold)
        box(x,1.63,0,.56,.13,.20,cream)
      }else if(i===1){
        for(let k=0;k<4;k++)box(x+Math.sin(k*3.8)*.09,1.41+.155*k,0,.65-k*.055,.155,.43,k%2?cream:gold)
      }else if(i===2){
        for(const side of [-1,1]){
          box(x+side*.185,1.608,side*.074,.415,.665,.106,gold,0,-side*.21)
          box(x+side*.185,1.608,side*.074+.06,.19,.19,.03,red,0,Math.PI/4)
        }
      }else if(i===3){
        box(x-.078,1.49,0,.27,.34,.24,gold,.12)
        box(x-.078,1.723,0,.132,.26,.132,red)
        box(x-.078,1.87,0,.196,.20,.19,cream,.09)
        box(x+.148,1.475,.14,.323,.323,.323,ink,.16)
      }else{
        box(x-.107,1.66,0,.05,.68,.05,cream)
        box(x+.056,1.86,0,.32,.225,.064,red)
        box(x+.152,1.477,0,.3,.30,.3,gold,.14)
      }
    }else if(name==='Personal'){
      box(0,1.19,0,.226,.26,.23,gold)
      for(let k=0;k<4;k++)box(0,1.37+k*.15,0,.48+k*.15,.166,.33+k*.054,gold)
      box(0,1.955,0,1.03,.066,.536,cream)
      box(0,1.695,.255,.24,.24,.064,ink,0,Math.PI/4)
      for(const d of [-1,1]){
        box(d*.57,1.86,0,.36,.065,.08,cream)
        box(d*.65,1.71,0,.065,.39,.08,cream,0,-d*.45)
        box(d*.44,1.535,0,.31,.064,.08,cream)
      }
    }else{
      // Open journal with a ribbon bookmark.
      for(const d of [-1,1]){
        box(d*.365,1.52,0,.76,.958,.146,red)
        box(d*.35,1.52,.093,.665,.868,.085,cream)
        for(let i=0;i<4;i++)box(d*.35,1.662-.125*i,.14,.47,.028,.028,brass)
      }
      box(.104,1.78,.165,.089,.392,.066,gold)
    }
  }
  return glaze(name,finish())
}

export async function trophyArt(){
  return {Records:cabinet('Records'),Personal:cabinet('Personal'),Milestones:cabinet('Milestones')}
}
