import assert from 'node:assert/strict'
import test from 'node:test'
import { createLayout } from '../src/world/layout.ts'
import { projects } from '../src/data/content.ts'
import { nearestStation } from '../src/player/stations.ts'
import { nearestDesk } from '../src/player/triggers.ts'
import { slide } from '../src/player/collision.ts'

test('the welcome print, spawn, project approaches and later studios do not trigger profile stations',()=>{
  const layout = createLayout(projects)
  for (const p of [{x:0,z:2.58},layout.easel.approach,...layout.desks.map(d=>d.approach)]) {
    assert.equal(nearestStation(layout,p,2),undefined)
  }
  assert.equal(nearestStation(createLayout([],1,2),layout.timeline.approach,2),undefined)
})

test('a full studio gives each side of the aisle one clear interaction',()=>{
  const layout = createLayout(projects)
  for(const [x,station] of [[-4.24,'about'],[3.65,0],[4.36,1]] as const){
    const stop = {x,z:1.62}
    assert.equal(nearestStation(layout,stop,2),station)
    assert.equal(nearestDesk(layout,stop),undefined)
    assert.equal(nearestStation(layout,{x,z:.98},2),undefined)
    assert.ok(nearestDesk(layout,{x,z:.98}))
  }
})

test('side stations work with no projects, from opposite sides of the tables and at the collision stop',()=>{
  const layout = createLayout([])
  const {about,timeline} = layout
  assert.equal(nearestStation(layout,about.approach,2),'about')
  assert.equal(nearestStation(layout,{x:about.x,z:1.5},2),'about')
  assert.equal(nearestStation(layout,timeline.approach,2),'contact')
  assert.equal(nearestStation(layout,slide({x:0,z:2.58},4,0,layout.obstacles),2),'contact')
  for(const [i,offset] of [-.57,.11].entries()){
    const pos=slide({x:timeline.x+offset,z:1},0,1,layout.obstacles)
    assert.equal(nearestStation(layout,pos,2),i)
    assert.equal(nearestStation(layout,pos,1),0)
    assert.equal(nearestStation(layout,pos,0),0)
  }
})
