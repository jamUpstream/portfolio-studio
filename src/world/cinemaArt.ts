import { Group, Mesh, MeshBasicMaterial } from 'three'
import { joinery } from './desks.ts'

export function cinemaArt(parent:Group){
  const frame=joinery(), lights=joinery()
  const brass=0xdda350, wine=0x781d34, scarlet=0xb13949, oak=0x492332, black=0x181222
  frame.box(0,2.46,-4.13,11.98,4.92,.34,black)
  frame.box(0,2.46,-3.96,6.62,3.82,.14,brass,.06)
  frame.box(0,.24,-3.91,11.95,.48,.92,oak,.04)
  frame.box(0,.45,-3.43,11.95,.045,.03,brass)
  for(const side of [-1,1]){
    for(let i=0;i<10;i++){
      const x=side*(3.48+.26*i)
      frame.box(x,2.57,-3.78,.32,4.28,.34,i%2?wine:scarlet,.14)
      frame.box(x,4.54,-3.55,.32,.56,.32,wine,.14)
    }
    const x=side*4.58
    frame.box(x,1.41,-3.47,.82,1.84,.45,oak,.07)
    frame.box(x,1.41,-3.24,.72,1.72,.03,black)
    for(const y of [1,1.8]){
      frame.box(x,y,-3.212,.56,.56,.04,brass,.15,Math.PI/4)
      frame.box(x,y,-3.18,.48,.48,.04,black,.16,Math.PI/4)
    }
    for(let i=0;i<17;i++)lights.box(side*3.29,.7+i*.22,-3.83,.06,.06,.06,0xffdda0,.03)
  }
  for(let i=-13;i<=13;i++){
    frame.box(.25*i,4.63,-3.75,.3,.52,.34,i%2?wine:scarlet,.13)
    lights.box(.25*i,4.33,-3.81,.06,.06,.06,0xffdda0,.03)
  }
  const bulbs=lights.finish()
  bulbs.material.dispose()
  const stage=new Group()
  stage.name='Cinema stage'
  stage.add(frame.finish(),new Mesh(bulbs.geometry,new MeshBasicMaterial({vertexColors:true})))
  parent.add(stage)
  const seat=joinery()
  seat.box(0,.13,0,1.04,.26,.74,oak,.06)
  seat.box(0,.315,-.06,1.04,.17,.82,scarlet,.07)
  seat.box(0,.73,.34,1.1,1.08,.26,wine,.12)
  for(let i=-2;i<=2;i++)seat.box(.19*i,.86,.22,.2,.69,.13,scarlet,.06)
  for(const side of [-1,1]){
    seat.box(side*.6,.36,0,.18,.66,.86,oak,.05)
    seat.box(side*.6,.65,0,.19,.04,.85,brass,.02)
    seat.box(side*.6,.71,0,.2,.11,.86,wine,.05)
  }
  const prototype=seat.finish()
  for(const x of [-3.8,-1.6,1.6,3.8]){
    const chair=prototype.clone()
    chair.name='Cinema chair'
    chair.position.set(x,0,3.64)
    parent.add(chair)
  }
}
