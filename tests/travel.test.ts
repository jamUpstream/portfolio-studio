import assert from 'node:assert/strict'
import test from 'node:test'
import { trophyId, golfId, bowlingId, cinemaId, arcadeId, workshopId, cafeId, courtId, partyCopy, partyId, projects } from '../src/data/content.ts'
import { createTrophyLayout, createGolfLayout, createBowlingLayout, createCinemaLayout, createArcadeLayout, createWorkshopLayout, createCafeLayout, createCourtLayout, createPartyLayout, createRooms, doorSide } from '../src/world/layout.ts'
import { createStudio, disposeModels } from '../src/world/studio.ts'
import { destinations } from '../src/player/travel.ts'
import { nearestStation } from '../src/player/stations.ts'
import { nearestDesk } from '../src/player/triggers.ts'
import { createWalk } from '../src/player/walk.ts'

const work = Array.from({length:12}, (_,i)=>({
  ...projects[i%5]!, id:'00000000-0000-4000-9000-'+String(i).padStart(12,'0'),
}))

test('travel points clear obstacles and activate exactly their intended station',()=>{
  for (const count of [0,1,5,6,12]) {
    const rooms = createRooms(work.slice(0,count))
    const list = destinations(rooms)
    assert.equal(list.length,count+14)
    assert.deepEqual(list.at(-9),{id:'party',kind:'party',label:partyCopy.name,room:partyId,x:0,z:2.1,yaw:0})
    assert.equal(new Set(list.map(item=>item.id)).size,list.length)
    for (const stop of list) {
      const room = stop.room===trophyId ? createTrophyLayout(rooms.length) : stop.room===golfId ? createGolfLayout(rooms.length) : stop.room===bowlingId ? createBowlingLayout(rooms.length) : stop.room===cinemaId ? createCinemaLayout(rooms.length) : stop.room===arcadeId ? createArcadeLayout(rooms.length) : stop.room===workshopId ? createWorkshopLayout(rooms.length) : stop.room===cafeId ? createCafeLayout(rooms.length) : stop.room===courtId ? createCourtLayout(rooms.length) : stop.room===partyId ? createPartyLayout(rooms.length) : rooms[stop.room]!
      assert.equal(doorSide(stop,room),0)
      assert.ok(Math.abs(stop.x)<=5.41 && stop.z>=-3.74 && stop.z<=room.halfDepth-.51)
      for (const box of room.obstacles) {
        const dx = Math.max(0,box.minX-stop.x,stop.x-box.maxX)
        const dz = Math.max(0,box.minZ-stop.z,stop.z-box.maxZ)
        assert.ok(Math.hypot(dx,dz)>.39,stop.id+' overlaps furniture')
      }
      const station = nearestStation(room,stop,2)
      const project = nearestDesk(room,stop)
      if (stop.kind==='project') {
        assert.equal(project?.project.id,stop.id)
        assert.equal(station,undefined)
      } else if(stop.kind==='trophy') {
        assert.ok(room.trophy && !project && !station)
      } else if(stop.kind==='golf') {
        assert.ok(room.golf && !project && !station)
      } else if(stop.kind==='bowling') {
        assert.ok(room.bowling && !project && !station)
      } else if(stop.kind==='cinema') {
        assert.ok(room.cinema && !project && !station)
      } else if(stop.kind==='arcade') {
        assert.ok(room.arcade && !project && !station)
      } else if(stop.kind==='workshop') {
        assert.ok(room.workshop && !project && !station)
      } else if(stop.kind==='cafe') {
        assert.equal(room.cafe,true)
        assert.equal(project,undefined)
        assert.equal(station,undefined)
      } else if(stop.kind==='court') {
        assert.equal(room.court,true)
        assert.equal(project,undefined)
        assert.equal(station,undefined)
      } else if(stop.kind==='party') {
        assert.equal(room.party,true)
        assert.equal(project,undefined)
        assert.equal(station,undefined)
      } else if(stop.kind==='lounge') {
        assert.equal(stop.room,1)
        assert.equal(project,undefined)
        assert.equal(station,undefined)
        assert.equal(stop.yaw,room.counter!.yaw)
      } else {
        assert.equal(stop.room,0)
        assert.equal(project,undefined)
        assert.equal(station,stop.kind==='entry'?undefined:stop.kind==='experience'?0:stop.kind)
      }
    }
  }
})

test('reordering repeated project names preserves UUID identity and global numbering',()=>{
  for (const rows of [work,work.slice().reverse()]) {
    const list = destinations(createRooms(rows)).filter(stop=>stop.kind==='project')
    assert.deepEqual(list.map(stop=>stop.id),rows.map(row=>row.id))
    list.forEach((stop,i)=>{
      assert.equal(stop.label,rows[i]!.name)
      assert.equal(stop.number,i+1)
      assert.equal(stop.room,Math.floor(i/5))
    })
  }
})

test('same-room and cross-room jumps reset camera, update collision and return home',t=>{
  const context = {beginPath(){},roundRect(){},fill(){},fillRect(){},fillText(){}}
  Object.defineProperty(globalThis,'document',{
    value:{createElement:()=>({getContext:()=>context})},configurable:true,
  })
  t.after(()=>{Reflect.deleteProperty(globalThis,'document')})
  const rooms = createRooms(work)
  const studio = createStudio(rooms[0]!)
  t.after(()=>disposeModels(studio.scene))
  const walk = createWalk(studio,rooms)
  const stops = destinations(rooms)
  const home = stops.find(stop=>stop.kind==='entry')!
  const start = walk.root.position.clone()
  for (const stop of [...stops,home]) {
    walk.step(.05,0,0,.6,.1,false)
    walk.travel(stop)
    if (stop.room===courtId) assert.equal(studio.layout?.court,true)
    else if (stop.room===trophyId) assert.equal(studio.layout?.trophy,true)
    else if (stop.room===golfId) assert.equal(studio.layout?.golf,true)
    else if (stop.room===bowlingId) assert.equal(studio.layout?.bowling,true)
    else if (stop.room===cinemaId) assert.equal(studio.layout?.cinema,true)
    else if (stop.room===arcadeId) assert.equal(studio.layout?.arcade,true)
    else if (stop.room===workshopId) assert.equal(studio.layout?.workshop,true)
    else if (stop.room===cafeId) assert.equal(studio.layout?.cafe,true)
    else if (stop.room===partyId) assert.equal(studio.layout?.party,true)
    else assert.equal(studio.layout,rooms[stop.room])
    assert.equal(walk.root.rotation.y,stop.yaw)
    assert.equal(studio.camera.rotation.y,stop.yaw)
    const eye = studio.camera.position.clone()
    walk.step(.05,0,0,0,0,false)
    assert.ok(eye.distanceTo(studio.camera.position)<1e-8)
    assert.deepEqual(walk.root.position.toArray(),[stop.x,0,stop.z])
    if (stop.kind==='cinema') {
      for(const bench of studio.layout!.benches){
        walk.root.position.set(bench.x,0,bench.approach.z)
        walk.toggleSeat()
        walk.step(.05,0,0,0,0,true)
        assert.equal(walk.seatSide,bench.seat)
        const look=studio.camera.getWorldDirection(walk.root.position.clone())
        const time=(-3.86-studio.camera.position.z)/look.z
        assert.ok(time>0 && Math.abs(studio.camera.position.x+look.x*time)<.01)
        walk.toggleSeat()
        walk.step(.05,0,0,0,0,true)
        assert.equal(walk.seatSide,0)
      }
    }
    if (stop.kind==='project') {
      const desk = nearestDesk(studio.layout!,stop)!
      for(let i=0;i<10;i++) walk.step(.05,0,1,0,0,true)
      assert.ok(Math.abs(walk.root.position.z-desk.z-.89)<1e-6)
    }
  }
  assert.deepEqual(walk.root.position,start)
  assert.equal(studio.layout,rooms[0])
})
