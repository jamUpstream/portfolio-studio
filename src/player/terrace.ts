import type {Box,Position} from './collision.ts'

// Studio 01's live position envelope. The opening is narrower than the deck.
export function terracePosition(x:number,z:number){
  return z<=4 || (z<=7.15 && Math.abs(x)<=(z<5.05 ? .9 : 2.85))
}

const perimeter:Box[]=[
  {minX:-6,maxX:-1.1,minZ:4.34,maxZ:4.79},
  {minX:1.1,maxX:6,minZ:4.34,maxZ:4.79},
  {minX:-6,maxX:-3.12,minZ:4.65,maxZ:8},
  {minX:3.12,maxX:6,minZ:4.65,maxZ:8},
  {minX:-3.3,maxX:-1.74,minZ:7.08,maxZ:8},
  {minX:1.74,maxX:3.3,minZ:7.08,maxZ:8},
]
const shut=[...perimeter,{minX:-1.25,maxX:1.25,minZ:4.38,maxZ:4.79}]
const open=[...perimeter,
  {minX:-1.36,maxX:-1.07,minZ:4.34,maxZ:5.86},
  {minX:1.07,maxX:1.36,minZ:4.34,maxZ:5.86},
]
const swing=[...perimeter,{minX:-1.36,maxX:1.36,minZ:4.38,maxZ:5.86}]

export function createGate(){
  let target=0,progress=0
  function action({x,z}:Position){
    if(target!==progress || Math.abs(x)>(z>4?1.75:1.28) || z<3.08 || z>7.15)return
    if(z>4 && z<6.26)return target?'clearDoors':'stepBack'
    return target?'closeDoors':'openDoors'
  }
  return {
    action,
    toggle(p:Position){
      const prompt=action(p)
      if(prompt!=='openDoors' && prompt!=='closeDoors')return false
      target=1-target
      return true
    },
    step(dt:number,reduced:boolean){
      const delta=dt/.58
      progress=reduced ? target : target ? Math.min(1,progress+delta) : Math.max(0,progress-delta)
    },
    get angle(){return Math.PI/2*progress*progress*(3-2*progress)},
    get walls(){return progress!==target?swing:target?open:shut},
  }
}
