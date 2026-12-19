import { test } from 'node:test'
import assert from 'node:assert/strict'
import { best, saveBest, resultText, trophyRanks } from '../src/core/trophies.ts'

test('records preserve leaderboard tie order and repeated names while showing golf strokes',()=>{
  const rows=[{name:'B',score:55},{name:'A',score:55},{name:'B',score:44},...Array(20).fill({name:'C',score:1})]
  const board=trophyRanks(5,rows)!
  assert.equal(board.length,20)
  assert.deepEqual(board.slice(0,3),rows.slice(0,3))
  assert.deepEqual(board.slice(0,3).map(row=>resultText(5,row.score)),['6','6','17'])
  assert.equal(resultText(5,1),'60')
  assert.equal(resultText(5,0),'—')
  assert.equal(resultText(4,300),'300')
})

test('empty records are distinct from unavailable or malformed boards',()=>{
  assert.deepEqual(trophyRanks(1,[]),[])
  for(const rows of [null,{},[{name:'No score'}],[{name:'Tiny',score:56}]]){
    assert.equal(trophyRanks(5,rows),undefined)
  }
})

test('personal records read existing keys, ignore invalid scores and survive blocked storage',t=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  t.after(()=>{
    if(original)Object.defineProperty(globalThis,'localStorage',original)
    else Reflect.deleteProperty(globalThis,'localStorage')
  })
  const values=new Map([['studio.arcade.best.5','44'],['studio.arcade.best.1','1.5'],['studio.basketball.best','12']])
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:(key:string)=>values.get(key)??null,
    setItem:(key:string,value:string)=>values.set(key,value),
  }})
  assert.equal(best(1),0)
  assert.equal(resultText(5,best(5)),'17')
  assert.equal(best('basketball'),12)
  saveBest('basketball',7)
  assert.equal(values.get('studio.basketball.best'),'12')
  saveBest(5,55)
  assert.equal(values.get('studio.arcade.best.5'),'55')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('blocked')}})
  saveBest('basketball',15)
  saveBest(4,208)
  assert.equal(best('basketball'),15)
  assert.equal(best(4),208)
  assert.equal(best(5),55)
})
