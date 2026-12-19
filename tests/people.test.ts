import test from 'node:test'
import assert from 'node:assert/strict'
import { Mesh, PerspectiveCamera, Scene } from 'three'
import { defaultLook, type Look } from '../src/player/look.ts'
import type { Player } from '../src/player/presence.ts'
import { createVisitor } from '../src/player/visitor.ts'
import { createPeople } from '../src/world/people.ts'

class Element {
  children: Element[] = []
  parent?: Element
  style = { transform:'' }
  hidden = false
  id = ''
  textContent = ''
  className = ''
  setAttribute() {}
  append(...items:Element[]) {
    for (const item of items) {
      item.parent = this
      this.children.push(item)
    }
  }
  remove() {
    if (this.parent) this.parent.children.splice(this.parent.children.indexOf(this),1)
  }
}

function setup(t:test.TestContext) {
  Object.defineProperty(globalThis,'document',{value:{documentElement:{clientWidth:900,clientHeight:900},createElement:()=>new Element()},configurable:true})
  t.after(()=>{Reflect.deleteProperty(globalThis,'document')})
  const controls = new Element()
  const scene = new Scene()
  const camera = new PerspectiveCamera(45,1,.1,80)
  camera.position.set(0,2,8)
  camera.updateMatrixWorld()
  const local = createVisitor().root
  scene.add(local)
  const outfits:Look[] = []
  const people = createPeople(scene,camera,controls as unknown as HTMLElement,look=>{
    outfits.push(look)
    return createVisitor()
  })
  const element = (id:string)=>controls.children.find(el=>el.id===id)!
  const guests = ()=>scene.getObjectsByProperty('name','Remote visitor')
  const self:Player = {id:'1',name:'Pixel Pickle',look:defaultLook,owner:false,seat:0,room:0,x:0,z:2.58,yaw:0,updated_at:''}
  const peer:Player = {...self,id:'2',name:'Cache Me Outside',x:1,z:1}
  return {controls,scene,local,element,people,self,peer,guests,outfits}
}

test('in-room peers interpolate, turn, change outfits and leave without touching the local rig', t=>{
  const {people,self,peer,controls,scene,local,element,guests,outfits} = setup(t)
  people.update(self,[],0)
  assert.ok(element('live-status').hidden)
  people.update(self,[peer,{...peer,id:'3',room:1}],0)
  people.step(.016,false)
  assert.equal(guests().length,1)
  assert.equal(element('people').children[0]!.textContent,peer.name)
  assert.ok(element('live-status').textContent.includes(self.name))
  const root = guests()[0]!
  let disposed = false
  const coat = root.getObjectByName('Coat')!
  coat.traverse(part=>{if (part instanceof Mesh) part.geometry.addEventListener('dispose',()=>{disposed=true})})
  people.update(self,[{...peer,x:2,yaw:1}],0)
  people.step(.016,false)
  assert.ok(root.position.x>1 && root.position.x<2 && root.rotation.y>0 && root.rotation.y<1)
  people.step(.016,true)
  assert.equal(root.position.x,2)
  assert.equal(outfits.length,1)
  const look = {...defaultLook,hat:2}
  people.update(self,[{...peer,look}],0)
  assert.deepEqual(outfits,[defaultLook,look])
  assert.ok(disposed)
  people.update(self,[],0)
  assert.equal(guests().length,0)
  assert.equal(element('people').children.length,0)
  people.dispose()
  assert.equal(controls.children.length,0)
  assert.deepEqual(scene.children,[local])
})

test('verified owner and seat state follow the current room and clear on disconnect', t=>{
  const {people,self,peer,element,guests} = setup(t)
  const owner = {...peer,name:'James Tercenio',owner:true,seat:-1,room:1}
  people.update(self,[owner],0)
  assert.equal(guests().length,0)
  assert.ok(element('live-status').textContent.includes('Studio 02'))
  people.update({...self,room:1},[owner],1)
  people.step(.016,true)
  assert.deepEqual(guests()[0]!.position.toArray(),[-3.75,0,3.4])
  assert.ok(guests()[0]!.getObjectByName('Left shin')!.visible)
  assert.match(element('people').children[0]!.className,/is-owner/)
  people.update({...self,room:1},[{...owner,seat:0}],1)
  people.step(.016,true)
  assert.ok(!guests()[0]!.getObjectByName('Left shin')!.visible)
  people.update(undefined,[],1)
  assert.ok(element('live-status').hidden)
  assert.equal(guests().length,0)
  people.dispose()
})

test('only newly connected visitors in other rooms cue the owner', t=>{
  const {people,self,peer,element} = setup(t)
  const owner = {...self,owner:true,room:1}
  people.update(owner,[],1)
  people.update(owner,[peer],1)
  const arrival = element('live-arrival')
  assert.ok(arrival.textContent.includes(peer.name) && arrival.textContent.includes('Studio 01'))
  people.step(10,true)
  people.update(owner,[{...peer,x:2}],1)
  assert.ok(arrival.hidden)
  people.update(owner,[{...peer,id:'3',room:1}],1)
  assert.ok(arrival.hidden)
  people.dispose()
})

test('steady walking remains even between irregular deliveries and stops at the last report', t=>{
  const {people,self,peer,guests} = setup(t)
  const sample=(i:number)=>({...peer,x:i*.43,updated_at:new Date(i*200).toISOString()})
  people.update(self,[sample(0)],0)
  const root=guests()[0]!
  const arrival=[20,43,57,82,100,124,138,160]
  const speeds:number[]=[]
  for(let i=1;i<=250;i++) {
    const index=arrival.indexOf(i)
    if (index!==-1) people.update(self,[sample(index+1)],0)
    const before=root.position.x
    people.step(.01,false)
    if (i>=55 && i<=180) speeds.push((root.position.x-before)*100)
    assert.ok(root.position.x>=before && root.position.x<=8*.43)
  }
  assert.ok(speeds.every(s=>Math.abs(s-2.15)<.01),`speed range ${Math.min(...speeds)} to ${Math.max(...speeds)}`)
  assert.equal(root.position.x,8*.43)
  people.dispose()
})

test('remote turns take the short arc and fast travel clears unfinished steps', t=>{
  const {people,self,peer,guests} = setup(t)
  people.update(self,[{...peer,yaw:3.1}],0)
  const root=guests()[0]!
  people.update(self,[{...peer,x:1.4,yaw:-3.1}],0)
  people.step(.08,false)
  assert.ok(root.rotation.y>3.1 && root.rotation.y<3.2)
  people.update(self,[{...peer,x:-4}],0)
  people.step(.01,false)
  assert.equal(root.position.x,-4)
  people.step(.4,false)
  assert.equal(root.position.x,-4)
  people.dispose()
})

test('batched position reports keep moving through a late packet without overshooting', t=>{
  const {people,self,peer,guests} = setup(t)
  const sample=(i:number)=>({...peer,x:i*.43,updated_at:new Date(i*200).toISOString()})
  people.update(self,[sample(0)],0)
  const root=guests()[0]!
  for(let i=0;i<3;i++) {
    people.update(self,[sample(2*i+1)],0)
    people.update(self,[sample(2*i+2)],0)
    for(let frame=0;frame<[62,23,42][i]!;frame++) {
      const before=root.position.x
      people.step(.01,false)
      assert.ok(root.position.x>before && root.position.x<=(2*i+2)*.43,`stalled on batch ${i}, frame ${frame}`)
    }
  }
  for(let i=0;i<70;i++)people.step(.01,false)
  assert.equal(root.position.x,6*.43)
  people.dispose()
})
