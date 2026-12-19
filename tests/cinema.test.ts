import test from 'node:test'
import assert from 'node:assert/strict'
import { arcadeId, cinemaId, studioLabel } from '../src/data/content.ts'
import { createCinemaLayout,createArcadeLayout,doorSide,doorZ,connectingRoom } from '../src/world/layout.ts'
import { nearBench,seatHeight,standSpot } from '../src/player/seating.ts'
import { readPlayer } from '../src/player/presence.ts'
import { defaultLook } from '../src/player/look.ts'
import { roam } from '../src/player/trail.ts'

test('cinema is west of the arcade and returns through its east door',()=>{
  const cinema=createCinemaLayout(2), arcade=createArcadeLayout(2)
  assert.equal(cinema.index,1005)
  assert.equal(studioLabel(cinemaId+1),'Cinema Room')
  assert.equal(doorSide({x:-5.15,z:doorZ},arcade),-1)
  assert.equal(connectingRoom(arcade,-1),cinemaId)
  assert.equal(doorSide({x:-5.15,z:doorZ},cinema),-1)
  assert.equal(doorSide({x:5.15,z:doorZ},cinema),1)
  assert.equal(connectingRoom(cinema,1),arcadeId)
  assert.ok(cinema.obstacles.some(b=>b.minZ< -3.86 && b.maxZ>=-3.24 && b.minX<0 && b.maxX>0))
})
test('four cinema seats have usable approaches, live occupancy and safe exits',()=>{
  const cinema=createCinemaLayout(2)
  assert.equal(seatHeight(cinemaId),.4)
  const row={id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',name:'Mango',owner:false,look:defaultLook,
    room:cinemaId,x:0,z:3.4,yaw:0,seat:0,updated_at:new Date().toISOString()}
  assert.deepEqual(cinema.benches.map(b=>b.x),[-3.8,-1.6,1.6,3.8])
  for(const bench of cinema.benches){
    assert.equal(nearBench(cinema,bench.approach),bench)
    assert.ok(standSpot(cinema,bench,[]))
    assert.equal(readPlayer({...row,x:bench.x,seat:bench.seat})?.seat,bench.seat)
  }
  for(const bad of [{room:1007},{seat:3},{x:5.6},{z:-4.1},{arcade:1}]){
    assert.equal(readPlayer({...row,...bad}),undefined)
  }
  assert.equal(roam(cinema,120000)?.activity?.kind,'cinema')
})
