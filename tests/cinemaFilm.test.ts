import assert from 'node:assert/strict'
import test from 'node:test'
import { drawFilm, filmDuration } from '../src/world/cinemaFilm.ts'

// Record the drawing instructions so this works in Node without a DOM or a GPU.
function frame(t:number){
  const ops:unknown[][]=[]
  const context=new Proxy({},{
    get:(_,name)=>(...args:unknown[])=>{
      for(const value of args)if(typeof value==='number')assert.ok(Number.isFinite(value))
      ops.push([name,...args])
      return {addColorStop(){}}
    },
    set:(_,name,value)=>{ops.push([name,typeof value==='object'?'gradient':value]);return true}
  }) as CanvasRenderingContext2D
  drawFilm(context,t)
  return ops
}

test('the cinema reel can be joined at any time and wraps without playback state',()=>{
  const poster=frame(24)
  assert.notDeepEqual(frame(0),poster)
  assert.deepEqual(frame(filmDuration),frame(0))
  assert.deepEqual(frame(24+filmDuration),poster)
  assert.deepEqual(frame(24-filmDuration),poster)
})

test('the short keeps drawing finite coordinates and restores canvas state',()=>{
  for(let t=0;t<filmDuration;t+=1.25){
    const ops=frame(t)
    assert.equal(ops.filter(([op])=>op==='save').length,ops.filter(([op])=>op==='restore').length)
    assert.ok(ops.length<5000)
  }
})
