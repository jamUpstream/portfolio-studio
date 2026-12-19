import assert from 'node:assert/strict'
import test from 'node:test'
import { workshopId, cafeId } from '../src/data/content.ts'
import { createCafeLayout,createWorkshopLayout,connectingRoom,doorSide,doorZ } from '../src/world/layout.ts'
import { defaultLook } from '../src/player/look.ts'
import { readPlayer } from '../src/player/presence.ts'
import { atBoard,blank,readNotes,validDraft,paintLine } from '../src/player/notes.ts'

test('workshop connects the arcade and rooftop, with clear access to the drawing board',()=>{
  const room=createWorkshopLayout(2)
  assert.equal(connectingRoom(createCafeLayout(2),-1),workshopId)
  assert.equal(connectingRoom(room,1),cafeId)
  assert.equal(doorSide({x:-5.15,z:doorZ},room),-1)
  assert.equal(doorSide({x:5.15,z:doorZ},room),1)
  assert.equal(room.benches.length,0)
  assert.equal(room.pots.length,0)
  assert.ok(atBoard(workshopId,{x:0,z:-2.7}))
  assert.ok(!atBoard(workshopId,{x:3,z:-2})&&!atBoard(cafeId,{x:0,z:-2}))
  for(const b of room.obstacles)assert.ok(b.maxX<-.39||b.minX>.39||b.maxZ<-3.1)
})
test('workshop accepts standing guests only, inside its own walls',()=>{
  const guest={id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',name:'Mango',owner:false,look:defaultLook,
    room:workshopId,x:5.5,z:4,yaw:0,seat:0,updated_at:new Date().toISOString()}
  assert.ok(readPlayer(guest))
  for(const update of [{room:1009},{seat:1},{x:5.51},{z:-4.01}])assert.equal(readPlayer({...guest,...update}),undefined)
})
test('draw continuous strokes including corners and erase without wrapping',()=>{
  assert.equal(blank.length,160)
  const stroke=paintLine(blank,144,159,3)
  assert.equal(stroke,blank.slice(16)+'3'.repeat(16))
  assert.equal(paintLine(stroke,159,144,0),blank)
  assert.equal(paintLine(blank,0,159,1).split('1').length,17)
})
test('accept text or artwork, reject malformed or old notes and sort newest first',()=>{
  const now=Date.now(),note={id:'a',name:'Jam',body:'Hi',drawing:blank,paper:1,created_at:new Date(now).toISOString()}
  assert.ok(validDraft(note))
  assert.ok(validDraft({...note,body:'',drawing:paintLine(blank,2,2,4)}))
  for(const change of [{body:'   '},{drawing:'1'},{drawing:'5'.repeat(160)},{paper:4},{body:'x'.repeat(101)}]){
    assert.ok(!validDraft({...note,...change}))
  }
  const older={...note,id:'b',created_at:new Date(now-1000).toISOString()}
  const stale={...note,id:'c',created_at:new Date(now-86400000).toISOString()}
  assert.deepEqual(readNotes([older,null,stale,{...note,body:42},note],now),[note,older])
})
