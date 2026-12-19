import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Mesh, Raycaster, Vector3 } from 'three'
import { createLayout } from '../src/world/layout.ts'
import { createStudio } from '../src/world/studio.ts'
import { floorMap } from '../src/ui/floorMap.ts'

const rooms = [0,1,2,1,0].map(index=>createLayout([],index,3))
rooms.push(createLayout([]))

test('only Studio 01 has a south entrance, including on return', t => {
  const context = {beginPath(){}, roundRect(){}, fill(){}, fillRect(){}, fillText(){}}
  Object.defineProperty(globalThis,'document',{
    value:{createElement:()=>({getContext:()=>context})}, configurable:true,
  })
  t.after(()=>{ Reflect.deleteProperty(globalThis,'document') })
  const studio = createStudio(rooms[0])
  const shell = studio.scene.getObjectByName('Studio shell')!
  const floor = studio.scene.getObjectByName('Floor')!
  for (const room of rooms) {
    studio.setRoom(room)
    studio.updateCutaway(new Vector3(0,2,0))
    studio.scene.updateMatrixWorld()
    const south = (x:number, y:number)=>new Raycaster(
      new Vector3(x,y,0),new Vector3(0,0,1),0,6,
    ).intersectObject(shell)[0]
    const middle = south(0,1.72)
    assert.equal(Boolean(middle),room.index>0)
    if (room.index) {
      // No surviving door posts, lintel or gap in the skirting.
      for (const x of [-1.35,0,1.35]) {
        for (const y of [1.72,3.61]) assert.ok(Math.abs(south(x,y)!.distance-4.5)<.001)
        assert.ok(south(x,.11)!.distance < 4.46)
      }
    }
    const wall = south(2,1.72)!.object as Mesh
    assert.ok(!Array.isArray(wall.material))
    assert.equal(wall.material.opacity,1)
    studio.updateCutaway(new Vector3(0,4.3,10))
    assert.equal(wall.material.opacity,0)
    // Keep the original extra flooring for the camera's wide arrival crop.
    assert.ok(new Box3().setFromObject(floor).max.z>4.5)
  }
})

test('the minimap closes the south wall in later rooms and retains side doors', t => {
  const paths: Record<string,string>[] = []
  Object.defineProperty(globalThis,'document',{
    configurable:true,
    value:{createElementNS(_:string,tag:string) {
      const attrs:Record<string,string> = {}
      if (tag==='path') paths.push(attrs)
      return {dataset:{}, append(){}, replaceChildren(){},
        setAttribute(key:string,value:string){attrs[key]=value}}
    }},
  })
  t.after(()=>{ Reflect.deleteProperty(globalThis,'document') })
  const {update} = floorMap()
  for (const room of rooms) {
    update(room,{x:0,z:0},0)
    const path = paths[0]!.d!
    assert.equal(path.endsWith('H-10'),room.index>0)
    assert.equal(path.includes('M-60 0'),room.previous || room.partyDoor)
    assert.equal(path.includes('M60 17'),room.next)
  }
})
