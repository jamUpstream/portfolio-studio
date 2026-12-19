import test from 'node:test'
import assert from 'node:assert/strict'
import { projects } from '../src/data/content.ts'
import { createGolfLayout,createBowlingLayout,createCinemaLayout,createArcadeLayout, createWorkshopLayout, createCafeLayout, createCourtLayout, createPartyLayout, createRooms } from '../src/world/layout.ts'
import { floorMap } from '../src/ui/floorMap.ts'

class SymbolNode {
  attrs:Record<string,string>={}
  children:SymbolNode[]=[]
  dataset:Record<string,string>={}
  textContent=''
  writes=0
  setAttribute(id:string,value:string){this.attrs[id]=value;this.writes++}
  removeAttribute(id:string){delete this.attrs[id];this.writes++}
  append(...items:SymbolNode[]){this.children.push(...items)}
  replaceChildren(...items:SymbolNode[]){this.children=items}
  all():SymbolNode[]{return [this,...this.children.flatMap(n=>n.all())]}
}

test('floor plan tracks station numbers, heading and available exits across room changes',t=>{
  Object.defineProperty(globalThis,'document',{configurable:true,value:{createElementNS:()=>new SymbolNode()}})
  t.after(()=>{Reflect.deleteProperty(globalThis,'document')})
  const {map,update}=floorMap()
  const nodes=()=> (map as unknown as SymbolNode).all()
  const labels=()=>nodes().map(n=>n.textContent).filter(Boolean)
  const exits=()=>nodes().filter(n=>n.dataset.exit).map(n=>n.dataset.exit)
  const rooms=createRooms([...projects,...projects.slice(0,1)])
  const first=rooms[0]!
  const target=first.desks[2]!
  update(first,target.approach,0,target.project.id)
  assert.deepEqual(labels().filter(l=>/^\d+$/.test(l)),['01','02','03','04','05'])
  assert.deepEqual(exits(),['west','east'])
  assert.equal(nodes().find(n=>n.dataset.station===target.project.id)?.attrs.fill,'#3c744d')
  update(first,{x:1,z:-2},Math.PI/2)
  assert.equal(nodes().at(-1)?.attrs.transform,'translate(10.0 -20.0) rotate(-90)')
  update(rooms[1]!,{x:0,z:0},0)
  assert.deepEqual(exits(),['west'])
  assert.ok(labels().includes('06') && !labels().includes('05'))
  update(createPartyLayout(rooms.length),{x:0,z:0},0,'party')
  assert.deepEqual(exits(),['west','east'])
  assert.ok(nodes().some(n=>n.dataset.station==='party'))
  update(createCourtLayout(rooms.length),{x:0,z:0},0,'court')
  assert.deepEqual(exits(),['west','east'])
  assert.ok(nodes().some(n=>n.dataset.station==='court'))
  update(createCafeLayout(rooms.length),{x:0,z:0},0,'cafe')
  assert.deepEqual(exits(),['west','east'])
  assert.ok(nodes().some(n=>n.dataset.station==='cafe'))
  update(createWorkshopLayout(rooms.length),{x:0,z:0},0,'workshop')
  assert.deepEqual(exits(),['west','east'])
  assert.ok(nodes().some(n=>n.dataset.station==='workshop'))
  update(createArcadeLayout(rooms.length),{x:0,z:0},0,'arcade')
  assert.deepEqual(exits(),['west','east'])
  assert.ok(nodes().some(n=>n.dataset.station==='arcade'))
  update(createCinemaLayout(rooms.length),{x:0,z:0},0,'cinema')
  assert.deepEqual(exits(),['west','east'])
  assert.ok(nodes().some(n=>n.dataset.station==='cinema'))
  update(createBowlingLayout(rooms.length),{x:0,z:0},0,'bowling')
  assert.deepEqual(exits(),['west','east'])
  assert.ok(nodes().some(n=>n.dataset.station==='bowling'))
  update(createGolfLayout(rooms.length),{x:0,z:9.1},0,'golf')
  assert.deepEqual(exits(),['west','east'])
  assert.equal(nodes().filter(n=>n.dataset.station==='golf').length,6)
  assert.ok(!labels().includes('06'))
})

test('moving between stations reuses map symbols and rotating leaves the halo still',t=>{
  Object.defineProperty(globalThis,'document',{configurable:true,value:{createElementNS:()=>new SymbolNode()}})
  t.after(()=>{Reflect.deleteProperty(globalThis,'document')})
  const {map,update}=floorMap()
  const nodes=()=> (map as unknown as SymbolNode).all()
  const room=createRooms(projects)[0]!
  const position={x:0,z:2}
  update(room,position,0,'about')
  const first=nodes()
  const about=first.find(n=>n.dataset.station==='about')!
  const contact=first.find(n=>n.dataset.station==='contact')!
  const halo=first.at(-2)!
  const before=halo.writes
  update(room,position,Math.PI/2,'contact')
  assert.ok(nodes().every((n,i)=>n===first[i]),'station change rebuilt the map')
  assert.equal(about.attrs.fill,undefined)
  assert.equal(contact.attrs.fill,'#3c744d')
  assert.equal(halo.writes,before)
  const golf=createGolfLayout(2)
  update(golf,position,Math.PI/2,'golf')
  assert.equal(nodes().filter(n=>n.dataset.station==='golf' && n.attrs.fill).length,6)
  assert.equal(nodes().at(-1)?.attrs.transform,'translate(0.0 20.0) rotate(-90) scale(1.7)')
})
