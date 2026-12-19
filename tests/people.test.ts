import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Mesh, PerspectiveCamera, Scene } from 'three'
import { defaultLook, type Look } from '../src/player/look.ts'
import type { Player } from '../src/player/presence.ts'
import { createVisitor } from '../src/player/visitor.ts'
import { cafeId } from '../src/data/content.ts'
import { createPeople } from '../src/world/people.ts'

class Element {
  tagName:string
  constructor(tagName='div') { this.tagName=tagName }
  children: Element[] = []
  parent?: Element
  style = { transform:'' }
  offsetWidth = 132
  offsetHeight = 33
  hidden = false
  id = ''
  textContent = ''
  className = ''
  attributes = new Map<string,string>()
  dataset:Record<string,string> = {}
  onclick?:()=>void
  setAttribute(key:string,value:string) { this.attributes.set(key,value) }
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

function setup(t:test.TestContext,greet?:(player:Player)=>void) {
  Object.defineProperty(globalThis,'document',{value:{documentElement:{clientWidth:900,clientHeight:900},createElement:(tag:string)=>new Element(tag)},configurable:true})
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
  },greet)
  const element = (id:string)=>controls.children.find(el=>el.id===id)!
  const guests = ()=>scene.getObjectsByProperty('name','Remote visitor')
  const self:Player = {id:'1',name:'Pixel Pickle',look:defaultLook,owner:false,seat:0,room:0,x:0,z:2.58,yaw:0,updated_at:''}
  const peer:Player = {...self,id:'2',name:'Cache Me Outside',x:1,z:1}
  const bubbles = ()=>element('people').children.filter(el=>el.className==='speech-bubble')
  return {controls,scene,camera,local,element,people,self,peer,guests,outfits,bubbles}
}

test('a name is a native greeting button and uses the current player record', t=>{
  const hits:Player[]=[]
  const {people,self,peer,element}=setup(t,player=>hits.push(player))
  people.update(self,[peer],0)
  people.step(.016,false)
  const label=element('people').children[0]!
  assert.equal(label.tagName,'button')
  assert.equal(label.hidden,false)
  assert.ok(label.attributes.get('aria-label')?.includes(peer.name))
  const moved={...peer,x:1.1}
  people.update(self,[moved],0)
  label.onclick!()
  assert.deepEqual(hits,[moved])
  people.dispose()
})

test('plain speech follows remote steps, clears out of sight and never replays after a room change', t=>{
  const {people,self,peer,bubbles,camera}=setup(t)
  people.update(self,[peer],0)
  people.step(.016,false)
  people.bubble(peer.id,'<img onerror=alert(1)>')
  people.step(.016,false)
  assert.equal(bubbles().length,1)
  const speech=bubbles()[0]!
  assert.equal(speech.children[0]!.textContent,'<img onerror=alert(1)>')
  const start=speech.style.transform
  people.update(self,[{...peer,x:1.4}],0)
  people.step(.1,false)
  assert.notEqual(speech.style.transform,start)
  camera.position.x=12
  camera.updateMatrixWorld()
  people.step(.016,false)
  assert.equal(bubbles().length,0)
  people.bubble(peer.id,'still out of sight')
  camera.position.x=0
  camera.updateMatrixWorld()
  people.step(.016,false)
  assert.equal(bubbles().length,0)
  people.bubble(peer.id,'one room only')
  people.update(self,[{...peer,room:1}],0)
  people.bubble(peer.id,'in a different room')
  people.update(self,[peer],0)
  people.step(.016,false)
  assert.equal(bubbles().length,0)
  people.dispose()
})

test('local and seated speech tracks avatar height and clears on mute, room exit or expiry', t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const {people,self,peer,bubbles,local,camera}=setup(t)
  people.update(self,[],0)
  people.bubble(self.id,'test')
  people.step(.016,true)
  const initial=bubbles()[0]!.style.transform
  local.getObjectByName('Head')!.position.y+=.315
  people.step(.016,true)
  assert.notEqual(bubbles()[0]!.style.transform,initial)
  camera.position.x=-3.75
  camera.updateMatrixWorld()
  const seated={...peer,room:1,seat:-1}
  people.update({...self,room:1},[seated],1)
  assert.equal(bubbles().length,0)
  people.step(.016,true)
  people.bubble(peer.id,'on a bench')
  people.step(.016,true)
  assert.equal(bubbles().length,1)
  assert.ok(bubbles()[0]!.style.transform)
  people.clearBubble(peer.id)
  assert.equal(bubbles().length,0)
  people.bubble(peer.id,'first')
  t.mock.timers.tick(3000)
  people.bubble(peer.id,'second')
  t.mock.timers.tick(2500)
  assert.deepEqual(bubbles().map(el=>el.children[0]!.textContent),['second'])
  t.mock.timers.tick(3000)
  assert.equal(bubbles().length,0)
  people.dispose()
})

test('nearby messages stack independently and disconnect clears all speech', t=>{
  const {people,self,peer,bubbles,element}=setup(t)
  const other={...peer,id:'3',name:'Button Mushroom'}
  people.update(self,[peer,other],0)
  people.step(.016,false)
  people.bubble(peer.id,'🙂'.repeat(210))
  people.bubble(other.id,'Hello')
  people.step(.016,false)
  const [first,second]=bubbles()
  assert.equal(Array.from(first!.children[0]!.textContent).length,200)
  assert.notEqual(first!.style.transform,second!.style.transform)
  people.clearBubble(peer.id)
  assert.deepEqual(bubbles().map(node=>node.dataset.playerId),[other.id])
  people.bubble(self.id,'Here')
  people.update(undefined,[],0)
  assert.equal(element('people').children.length,0)
  people.dispose()
})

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

test('remote guests settle on the low rooftop chair and rise without a lingering offset',t=>{
  const {people,self,peer,guests}=setup(t)
  const local={...self,room:cafeId}
  const seated={...peer,room:cafeId,seat:1,x:1.6,z:3.4}
  people.update(local,[seated],cafeId)
  people.step(.016,true)
  const guest=guests()[0]!
  guest.updateMatrixWorld()
  const thigh=new Box3().setFromObject(guest.getObjectByName('Left leg')!,true)
  assert.ok(Math.abs(thigh.min.y-.4)<.02,'seated thigh height '+thigh.min.y)
  const head=guest.getObjectByName('Head')!
  assert.ok(Math.abs(head.position.y-.987)<.001)
  people.update(local,[{...seated,seat:0,z:2.3}],cafeId)
  people.step(.016,true)
  assert.equal(head.position.y,.92)
  people.dispose()
})
