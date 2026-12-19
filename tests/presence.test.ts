import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultLook} from '../src/player/look.ts'
import {readPlayer, entranceSpot, readTicket, movement, type Player} from '../src/player/presence.ts'
import {projects} from '../src/data/content.ts'
import {createLayout} from '../src/world/layout.ts'
import {entry} from '../src/player/travel.ts'

const id='a0a25c5b-08c1-4417-aeb3-a767acccd111'
const guest: Player={id,owner:false,name:'Pixel Pickle',look:defaultLook,room:0,...entry,seat:0,updated_at:'2026-12-19T02:10:10Z'}

test('public presence reads accept only bounded states with a valid look and reserved owner name',()=>{
  assert.deepEqual(readPlayer(guest),guest)
  for (const patch of [{id:'bad'},{seat:2},{name:'James Tercenio'},{owner:true},{room:-1},{x:30},
    {yaw:Infinity},{z:NaN},{updated_at:'never'},{look:{...defaultLook,hair:-1}}]) {
    assert.equal(readPlayer({...guest,...patch}),undefined)
  }
  const owner={...guest,owner:true,name:'James Tercenio'}
  assert.deepEqual(readPlayer(owner),owner)
  assert.equal(readTicket('#studio-ticket='+id),id)
  assert.equal(readTicket('#studio-ticket=owner'),undefined)
  assert.equal(readTicket('#read-work'),undefined)
})

test('entrance placements avoid the easel, desks, balls and other visitors across simultaneous joins',()=>{
  const room=createLayout(projects)
  const others:Player[]=[]
  for(let i=0;i<10;i++) {
    const spot=entranceSpot(others,room)
    for(const p of [...others,{x:.72,z:1.15},{x:-.94,z:-.38}]) assert.ok(Math.hypot(p.x-spot.x,p.z-spot.z)>.78)
    for(const b of room.obstacles) assert.ok(Math.hypot(Math.max(b.minX-spot.x,0,spot.x-b.maxX),
      Math.max(b.minZ-spot.z,0,spot.z-b.maxZ))>.39)
    others.push({...guest,...spot,id:String(i)})
  }
  assert.deepEqual(entranceSpot([{...guest,room:1}],room),{x:entry.x,z:entry.z})
})

test('outgoing movement contains no owner, name, id, or ticket and normalizes yaw',()=>{
  const frame=movement({...guest,yaw:Math.PI*18+.5})
  assert.deepEqual(frame,{p_room:0,p_x:0,p_z:2.58,p_yaw:.5,p_seat:0,p_look:defaultLook,p_dance:0})
})

test('a burst of arrivals reserves distinct spots before earlier guests report their new positions',()=>{
  const room=createLayout(projects)
  const earlier:Player[]=[]
  const spots=new Set<string>()
  for(let i=0;i<25;i++) {
    const spot=entranceSpot(earlier,room)
    spots.add(JSON.stringify(spot))
    earlier.push({...guest,id:String(i)})
  }
  assert.equal(spots.size,25)
})

test('the second guest lands alongside the first at the entrance',()=>{
  const {x,z}=entranceSpot([guest],createLayout(projects))
  assert.ok(Math.abs(x-entry.x)>.8)
  assert.equal(z,entry.z)
})

test('simultaneous arrivals at a preselected alternate slot also reserve unique landings',()=>{
  const room=createLayout(projects)
  const reserved={...guest,...entranceSpot([guest],room)}
  const a=entranceSpot([guest,reserved],room)
  const b=entranceSpot([guest,reserved,{...reserved,id:'another'}],room)
  assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>.8)
})

test('live terrace coordinates are accepted only in the first studio',()=>{
  for(const [x,z] of [[0,4.5],[2.85,7.15],[-2.85,5.05]] as const) {
    assert.ok(readPlayer({...guest,x,z}))
    assert.equal(readPlayer({...guest,x,z:6,room:1}),undefined)
  }
  for(const [x,z] of [[1,4.72],[2.86,6.3],[0,7.16]] as const)
    assert.equal(readPlayer({...guest,x,z}),undefined)
})
