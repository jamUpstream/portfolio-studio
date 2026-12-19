import assert from 'node:assert/strict'
import test from 'node:test'
import { partyScore, partyTempo } from '../src/core/partyTracks.ts'

test('each DJ selection has its own rhythm, melody and sixteen-bar turnaround',()=>{
  assert.deepEqual(partyTempo,{house:124,island:100,arcade:136})
  const patterns=new Set<string>(),melodies=new Set<string>()
  for (const id of ['house','island','arcade'] as const) {
    const kicks:number[]=[],hook:number[]=[]
    const bars=Array.from({length:32},(_,bar)=>{
      const notes:string[]=[]
      let bass=false
      for(let i=0;i<16;i++){
        const step=bar*16+i
        let peak=0
        partyScore(id,step,(voice,key,beats,gain)=>{
          assert.ok(Number.isInteger(key) && key>=0 && key<=90)
          assert.ok(beats>=.1 && beats<=4 && gain>0 && gain<=.22)
          peak+=gain
          if(voice==='bass')bass=true
          if(voice==='kick')kicks.push(step)
          if(voice==='lead'||voice==='pluck'||voice==='square')hook.push(key)
          notes.push([i,voice,key,beats,gain].join('/'))
        })
        assert.ok(peak<=.65,'leave headroom for overlapping notes and sound effects')
      }
      assert.ok(bass && notes.length<=80)
      return notes.join(',')
    })
    assert.ok(new Set(hook).size>=8)
    assert.ok(new Set(bars).size>=12)
    assert.deepEqual(bars.slice(0,16),bars.slice(16))
    melodies.add(hook.join())
    patterns.add(kicks.join())
  }
  assert.equal(melodies.size,3)
  assert.equal(patterns.size,3)
})
