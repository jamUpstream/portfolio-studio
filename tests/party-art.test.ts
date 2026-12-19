import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Group, Mesh } from 'three'
import { createPartyLayout } from '../src/world/layout.ts'
import { createParty } from '../src/world/party.ts'

const layout=createPartyLayout(2)
function setup() {
  const room=new Group()
  const animate=createParty(room,layout)
  return {room,animate}
}

test('party furniture stays inside its collision zone and leaves the floor and sightlines clear',()=>{
  const {room}=setup()
  const bounds=(name:string)=>new Box3().setFromObject(room.getObjectByName(name)!,true)
  const stage=bounds('Party stage')
  assert.ok(stage.min.x>=-4.25 && stage.max.x<=4.25)
  assert.ok(stage.min.z>=-4.35 && stage.max.z<=-2.65)
  assert.ok(stage.min.y>=-.0001 && stage.max.y>1.8)
  const floor=bounds('Party floor')
  assert.ok(floor.min.y>0 && floor.max.y<.004,'preserve avatar contact shadows')
  assert.ok(floor.max.x>4 && floor.min.x< -4)
  for(const name of ['Party lights','Mirror ball']){
    const overhead=bounds(name)
    assert.ok(overhead.min.y>3.4 && overhead.max.y<5.6)
    assert.ok(overhead.min.x> -9 && overhead.max.x<9)
  }
  let draws=0,triangles=0
  room.traverse(part=>{
    if(!(part instanceof Mesh))return
    draws++
    const g=part.geometry
    triangles+=(g.index??g.attributes.position).count/3
  })
  assert.ok(draws<=12,'draws '+draws)
  assert.ok(triangles<20000,'triangles '+triangles)
})

test('floor light and mirror rotation animate locally and freeze with reduced motion',()=>{
  const {room,animate}=setup()
  const ball=room.getObjectByName('Mirror ball')!
  const tiles=room.getObjectByName('Dance tiles') as Mesh
  const sample=()=>[ball.rotation.y,...tiles.geometry.getAttribute('color').array]
  const before=sample()
  for(let i=0;i<65;i++)animate(1/60,false)
  const playing=sample()
  assert.notEqual(playing[0],before[0])
  assert.notDeepEqual(playing.slice(1),before.slice(1))
  for(let i=0;i<65;i++)animate(1/60,true)
  assert.deepEqual(sample(),playing)
  const next=setup()
  assert.equal(next.room.getObjectByName('Mirror ball')!.rotation.y,before[0])
})
