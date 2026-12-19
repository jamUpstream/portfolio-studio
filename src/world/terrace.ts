import {Group,MathUtils,type Vector3} from 'three'
import {terraceArt} from './terraceArt.ts'
import {createGate} from '../player/terrace.ts'

export function createTerrace(art=terraceArt()){
  const root=new Group()
  root.name='Entry terrace'
  const gate=createGate()
  const {deck,rails,lanterns}=art
  root.add(deck,rails,lanterns)
  function hinge(side:number){
    const leaf=side<0?art.left:art.right
    const pivot=new Group()
    pivot.position.set(side*1.235,0,4.57)
    leaf.position.copy(pivot.position).multiplyScalar(-1)
    pivot.add(leaf)
    root.add(pivot)
    return pivot
  }
  const left=hinge(-1),right=hinge(1)
  function animate(dt:number,reduced:boolean,night:number){
    gate.step(dt,reduced)
    left.rotation.y=-gate.angle
    right.rotation.y=gate.angle
    lanterns.material.emissive.setHex(0xffc778)
    lanterns.material.emissiveIntensity=.25+1.65*night
  }
  function cutaway(eye:Vector3,visitor?:Vector3){
    // Match the entrance wall when looking in, and reveal its outside face on the deck.
    const z=visitor?.z??2.58
    const outside=z>4.6
    const clearance=outside?eye.z-4.74:4.5-eye.z
    for(const leaf of [art.left,art.right]){
      const m=leaf.material
      m.opacity=MathUtils.smoothstep(clearance,.46,1.18)
      m.transparent=m.opacity<1
      m.depthWrite=!m.transparent
      m.colorWrite=m.opacity>0
    }
    const behind=eye.z>7.4 || Math.abs(eye.x)>3.25 && eye.z>4.8
    rails.visible=lanterns.visible=!behind
  }
  return {root,gate,animate,cutaway}
}
