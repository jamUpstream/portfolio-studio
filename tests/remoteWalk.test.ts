import test from 'node:test'
import assert from 'node:assert/strict'
import { cinemaId, golfId } from '../src/data/content.ts'
import { defaultLook } from '../src/player/look.ts'
import { remoteWalk } from '../src/player/remoteWalk.ts'

function sample(x:number,ms:number,room=0) {
  return {id:'1',name:'Guest',look:defaultLook,owner:false,x,z:0,yaw:0,room,seat:0,updated_at:new Date(ms).toISOString()}
}

// The sender walks steadily and reports every 200 ms. Each report has
// separate upload and delivery delays. The viewer never sees sender time.
function simulate(speed:number,room:number,hz:number){
  const walk=remoteWalk(sample(0,0,room))
  const delays=[[0,0],[90,14],[5,0],[48,65],[0,20],[135,15],[4,3],[8,40]] as const
  const reports=Array.from({length:24},(_,i)=>{
    const sent=(i+1)*200
    const [upload,delivery]=delays[i%delays.length]!
    return {row:sample(speed*sent/1000,sent+upload,room),at:sent+upload+delivery}
  })
  let confirmed=0
  const errors:number[]=[],lags:number[]=[]
  for(let i=1;i<=6*hz;i++){
    const time=i*1000/hz
    while(reports.length && reports[0]!.at<=time){
      const {row}=reports.shift()!
      confirmed=row.x
      walk.receive(row)
    }
    const before=walk.pose.x
    const moved=walk.advance(1/hz,false)
    assert.ok(walk.pose.x>=before && walk.pose.x<=confirmed+1e-9)
    if(time>=800 && time<=4800){
      errors.push(Math.abs(moved*hz-speed))
      lags.push(time-1000*walk.pose.x/speed)
    }
  }
  assert.ok(Math.abs(walk.pose.x-confirmed)<1e-9)
  const mean=(values:number[])=>values.reduce((sum,n)=>sum+n)/values.length
  return {peak:Math.max(...errors),error:mean(errors),delay:mean(lags)}
}

test('variable server timestamps and delivery times do not turn steady walking into bursts',()=>{
  for(const [speed,room,hz] of [[2.15,0,60],[3.7,golfId,30]] as const){
    const result=simulate(speed,room,hz)
    assert.ok(result.peak<speed*.5 && result.error<speed*.1 && result.delay<425,JSON.stringify(result))
  }
})

test('recovery from a gap eases toward the last confirmed position without racing or drifting',()=>{
  const walk=remoteWalk(sample(0,0))
  walk.receive(sample(1.5,700))
  for(let i=0;i<90;i++)assert.ok(walk.advance(1/60,false)*60<=3.2)
  assert.equal(walk.pose.x,1.5)
  walk.receive(sample(1.93,900))
  walk.advance(.08,false)
  walk.receive(sample(-3,1100))
  assert.equal(walk.advance(.1,false),0)
  assert.equal(walk.pose.x,-3)
})

test('cinema seats use the server chair position and clear any pending walk',()=>{
  for(const [seat,x] of [[-2,-3.8],[-1,-1.6],[1,1.6],[2,3.8]] as const){
    const walk=remoteWalk(sample(0,0,cinemaId))
    walk.receive(sample(.43,200,cinemaId))
    walk.receive({...sample(x,400,cinemaId),z:3.4,seat})
    assert.equal(walk.advance(1/60,false),0)
    assert.deepEqual(walk.pose,{x,z:3.4,yaw:0})
  }
})

test('a burst after a paused render loop uses the visible pose to limit catch-up speed',()=>{
  const walk=remoteWalk(sample(0,0))
  for(let i=1;i<=4;i++)walk.receive(sample(i*.43,200*i))
  for(let i=0;i<90;i++)assert.ok(walk.advance(1/60,false)*60<=3.2)
  assert.equal(walk.pose.x,1.72)
})
