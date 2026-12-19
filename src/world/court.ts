import {CircleGeometry, Group, Mesh, MeshBasicMaterial, RingGeometry} from 'three'
import {spots} from '../player/shots.ts'
import {courtArt} from './courtArt.ts'

export function createCourt(room:Group,art=courtArt()){
  art.name='Half Court'
  const hoop=art.getObjectByName('Hoop')!
  const ball=art.getObjectByName('Ball')!
  ball.visible=false
  const shade=new Mesh(new CircleGeometry(.17,24),new MeshBasicMaterial({
    transparent:true,depthWrite:false,color:0x281705,opacity:.26,
  }))
  shade.rotation.x=-Math.PI/2
  shade.visible=false
  art.add(shade)
  const rings=spots.map(({x,z})=>{
    const ring=new Mesh(new RingGeometry(.61,.67,48),new MeshBasicMaterial({color:0xfff3bc}))
    ring.rotation.x=-Math.PI/2
    ring.position.set(x,.026,z)
    art.add(ring)
    return ring
  })
  room.add(art)
  return {hoop,ball,shade,rings}
}
