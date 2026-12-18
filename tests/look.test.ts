import assert from 'node:assert/strict'
import test from 'node:test'
import { defaultLook, randomLook, readLook, guestLook, saveGuest } from '../src/player/look.ts'

test('only a complete supported fit is accepted from storage or the CMS',()=>{
  assert.deepEqual(readLook(defaultLook),defaultLook)
  for (const bad of [null, {}, [], {...defaultLook,shirt:8}, {...defaultLook,bag:2},
    {...defaultLook,hat:-1}, {...defaultLook,skin:1.2}, {...defaultLook,top:'1'}, {...defaultLook,admin:true}])
    assert.equal(readLook(bad),undefined)
  const looks = Array.from({length:100},()=>randomLook())
  assert.ok(looks.every(readLook))
  assert.ok(new Set(looks.map(l=>l.top)).size>1)
})

test('different guests start random, a tab keeps its look and explicit saves survive new tabs',()=>{
  const memory = ()=> {
    let data: string|null=null
    return {getItem:()=>data,setItem:(_key:string,value:string)=>{data=value}}
  }
  const local=memory(), session=memory()
  const first=guestLook(local,session)
  assert.deepEqual(guestLook(local,session),first)
  assert.equal(local.getItem(),null)
  assert.equal(saveGuest(defaultLook,local,session),true)
  assert.deepEqual(guestLook(local,memory()),defaultLook)
  const blocked={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}}
  assert.ok(readLook(guestLook(blocked,blocked)))
  assert.equal(saveGuest(first,blocked,blocked),false)
  assert.equal(saveGuest({...defaultLook,hat:2},blocked,session),false)
  assert.deepEqual(guestLook(blocked,session),defaultLook)
})
