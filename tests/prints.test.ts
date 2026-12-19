import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, Vector3 } from 'three'
import { fallbackProfile, profileCopy, welcome } from '../src/data/content.ts'
import { createLayout } from '../src/world/layout.ts'
import { disposeModels } from '../src/world/studio.ts'
import { furnish } from '../src/world/furnish.ts'
import { easel } from '../src/world/prints.ts'

function setup(t: TestContext) {
  const labels: {text:string,y:number}[] = []
  const context = {
    font:'', fillRect(){},
    measureText(text:string) { return {width:parseInt(this.font.split(' ')[1]!) * text.length * .55} },
    fillText(text:string,_x:number,y:number) { labels.push({text,y}) },
  }
  const images: FakeImage[] = []
  class FakeImage {
    src = ''
    constructor() { images.push(this) }
    removeAttribute() { this.src = '' }
  }
  Object.defineProperty(globalThis,'document',{
    configurable:true, value:{createElement:()=>({getContext:()=>context})},
  })
  Object.defineProperty(globalThis,'Image',{configurable:true,value:FakeImage})
  const scene = new Group()
  t.after(() => {
    disposeModels(scene)
    Reflect.deleteProperty(globalThis,'document')
    Reflect.deleteProperty(globalThis,'Image')
  })
  return {labels,images,scene}
}

test('the easel fits the full CMS headline between the rule and role, without markup', t => {
  const {labels,scene} = setup(t)
  const headline = 'A *much longer* headline with several words beyond the seventh including a final unusualword'.repeat(2)
  scene.add(easel(headline))
  const lines = labels.filter(({text})=>text!==welcome.name.toUpperCase() && text!==welcome.role)
  assert.equal(lines.map(({text})=>text).join(' '),headline.replaceAll('*',''))
  assert.ok(lines.every(({y})=>y>130 && y<450))
})

test('the About desk and date frames reflect CMS order and stay in Studio 01', t => {
  const {labels,images,scene} = setup(t)
  const layout = createLayout([])
  const profile = {
    ...fallbackProfile, portrait:'https://example.test/portrait.jpg',
    groups:['First','Second','Third'].map(title=>({title,skills:[]})),
    experience:['Recent','Earlier','Oldest'].map(period=>({period,title:period,description:''})),
  }
  const {updateCutaway:update} = furnish(scene,layout,profile)
  const words = labels.map(l=>l.text)
  assert.deepEqual(words.filter(s=>profile.groups.some(g=>g.title===s)),['First','Second','Third'])
  assert.deepEqual(words.filter(s=>profile.experience.some(e=>e.period===s)),['Recent','Earlier'])
  assert.equal(scene.getObjectsByProperty('name','Aisle date').length,2)
  const desk=scene.getObjectByName('About')!
  assert.equal(desk.rotation.y,layout.about.yaw)
  assert.equal(scene.getObjectByName('Experience and contact')!.rotation.y,layout.timeline.yaw)
  // Check the shelf footprint in the writing desk's own axes.
  desk.rotation.y=0
  scene.updateMatrixWorld()
  const shelf = new Box3().setFromObject(scene.getObjectByName('Skill shelves')!)
  assert.ok(shelf.min.x >= layout.about.x-.98 && shelf.max.x <= layout.about.x+.98)
  assert.ok(shelf.min.z >= layout.about.z-.5 && shelf.max.z <= layout.about.z+.5)
  assert.ok(words.includes(welcome.initials))
  const eye = new Vector3(0,4,10)
  update(eye,new Vector3(0,0,2.58))
  assert.equal(images.length,0)
  for(let i=0;i<2;i++) update(eye,new Vector3(layout.about.x,0,3.9))
  assert.deepEqual(images.map(i=>i.src),[profile.portrait])
  disposeModels(scene)
  scene.clear()
  assert.equal(images[0]!.src,'')
  labels.length = 0
  furnish(scene,createLayout([],1,2),profile)
  assert.equal(scene.getObjectByName('Skill shelves'),undefined)
  assert.ok(!labels.some(l=>l.text==='Recent' || l.text===welcome.initials))
})

test('empty sections use initials and an undated print without sample data', t => {
  const {labels,scene} = setup(t)
  furnish(scene,createLayout([]),fallbackProfile)
  assert.ok(labels.some(l=>l.text===welcome.initials))
  assert.ok(labels.some(l=>l.text===profileCopy.experience))
  assert.ok(!labels.some(l=>welcome.periods.includes(l.text)))
  assert.equal(scene.getObjectByName('Skill shelves'),undefined)
})
