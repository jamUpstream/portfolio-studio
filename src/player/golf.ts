import { golfCopy } from '../data/content.ts'
import type { Position } from './collision.ts'

export type Obstacle=Position & {travel?:number,period?:number} & ({radius:number}|{width:number,depth:number})
export type Hole={name:string,par:number,tee:Position,cup:Position,obstacles:Obstacle[]}
export const ballRadius=.11,cupRadius=.23,stepSeconds=1/120
const edgeX=2.7-ballRadius,edgeZ=3.3-ballRadius

export const holes:Hole[]=[
  {name:golfCopy.holes[0]!,par:2,tee:{x:0,z:2.55},cup:{x:0,z:-2.45},obstacles:[
    {x:-.98,z:.16,radius:.44},{x:.98,z:.16,radius:.44},
    {x:-1.68,z:-1.42,width:1.28,depth:.36},{x:1.68,z:-1.42,width:1.28,depth:.36}
  ]},
  {name:golfCopy.holes[1]!,par:3,tee:{x:0,z:2.55},cup:{x:1.3,z:-2.35},obstacles:[
    {x:-.18,z:.12,width:2.85,depth:.46},{x:-.95,z:-1.55,radius:.55}
  ]},
  {name:golfCopy.holes[2]!,par:2,tee:{x:0,z:2.55},cup:{x:-.55,z:-2.46},obstacles:[
    {x:.72,z:.32,width:1.02,depth:.36,travel:1.06,period:3.4},
    {x:-1.86,z:.32,radius:.36},{x:.87,z:-1.35,radius:.46}
  ]},
  {name:golfCopy.holes[3]!,par:3,tee:{x:0,z:2.55},cup:{x:-1.32,z:-2.46},obstacles:[
    {x:0,z:1.1,radius:.39},{x:-1,z:.05,radius:.45},{x:1,z:.05,radius:.45},
    {x:-1.91,z:-1.06,radius:.34},{x:0,z:-1.06,radius:.34},{x:1.91,z:-1.06,radius:.34}
  ]},
  {name:golfCopy.holes[4]!,par:3,tee:{x:0,z:2.55},cup:{x:.42,z:-2.5},obstacles:[
    {x:.86,z:.84,width:1.14,depth:.36,travel:-.96,period:3.6},
    {x:-.86,z:-.84,width:1.14,depth:.36,travel:.96,period:4.8},
    {x:-1.96,z:.84,radius:.36},{x:1.96,z:-.84,radius:.36}
  ]},
  {name:golfCopy.holes[5]!,par:4,tee:{x:0,z:2.55},cup:{x:0,z:-2.45},obstacles:[
    {x:0,z:.26,radius:.72},{x:-1.93,z:1.34,radius:.36},{x:1.93,z:1.34,radius:.36},
    {x:0,z:-1.34,width:1.59,depth:.36,travel:.78,period:4.4}
  ]}
]

export function obstacleX(o:Obstacle,seconds:number){
  return o.travel && o.period ? o.x+o.travel*Math.sin(seconds*2*Math.PI/o.period) : o.x
}

export function createGolf(hole:Hole,reduced=false){
  return {hole,...hole.tee,reduced,time:0,elapsed:0,vx:0,vz:0,moving:false,sunk:false}
}
export type Golf=ReturnType<typeof createGolf>

export function putt(game:Golf,angle:number,power:number){
  if(game.sunk || game.moving || !Number.isFinite(angle) || !Number.isFinite(power))return
  const radians=angle*Math.PI/180,speed=Math.max(1,Math.min(100,power))*.1
  game.vx=speed*Math.sin(radians)
  game.vz=-speed*Math.cos(radians)
  game.elapsed=0
  game.moving=true
}

// Resolve against a circle or the closest point on a box. The fixed tick
// keeps travel shorter than one ball radius, even at full power.
function contact(g:Golf,o:Obstacle,time:number){
  const x=obstacleX(o,time)
  let dx=g.x-x,dz=g.z-o.z,reach=ballRadius
  if('radius' in o)reach+=o.radius
  else{
    dx-=Math.max(-o.width/2,Math.min(o.width/2,dx))
    dz-=Math.max(-o.depth/2,Math.min(o.depth/2,dz))
  }
  if(dx*dx+dz*dz>=reach*reach)return false
  if(!g.moving)return true
  const distance=Math.hypot(dx,dz)
  const nx=dx/distance,nz=dz/distance
  g.x+=nx*(reach-distance)
  g.z+=nz*(reach-distance)
  const gateSpeed=(x-obstacleX(o,g.time))/stepSeconds
  const approach=(g.vx-gateSpeed)*nx+g.vz*nz
  if(approach<0){
    g.vx-=1.78*approach*nx
    g.vz-=1.78*approach*nz
  }
  return true
}

export function stepGolf(g:Golf){
  if(g.sunk)return
  const time=g.reduced ? 0 : g.time+stepSeconds
  if(!g.moving){
    // A sliding gate waits at a parked ball until the next stroke.
    if(!g.reduced && !g.hole.obstacles.some(o=>o.travel && contact(g,o,time)))g.time=time
    return
  }
  g.elapsed+=stepSeconds
  g.x+=g.vx*stepSeconds
  g.z+=g.vz*stepSeconds
  if(Math.abs(g.x)>edgeX){
    g.x=Math.sign(g.x)*edgeX
    g.vx*=-.78
  }
  if(Math.abs(g.z)>edgeZ){
    g.z=Math.sign(g.z)*edgeZ
    g.vz*=-.78
  }
  for(const o of g.hole.obstacles)contact(g,o,time)
  g.time=time
  const speed=Math.hypot(g.vx,g.vz),cup=g.hole.cup
  if(speed<4.5 && Math.hypot(g.x-cup.x,g.z-cup.z)<cupRadius){
    g.sunk=true
    g.x=cup.x
    g.z=cup.z
  }
  // Constant rolling resistance. Bound energy from moving gates and end
  // a rally if the ball is repeatedly batted between two of them.
  const next=Math.min(10,speed-4*stepSeconds)
  if(g.sunk || next<=0 || g.elapsed>=4.5){
    g.moving=false
    g.vx=g.vz=0
  }else{
    g.vx*=next/speed
    g.vz*=next/speed
  }
}
