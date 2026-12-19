import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, type Group } from 'three'
import { createVisitor } from '../src/player/visitor.ts'

const pose=(root:Group)=>root.children.filter(c=>c.visible).map(c=>{
  c.updateMatrix()
  return c.matrix.elements.slice()
})

test('each dance moves the body and arms, keeps a planted shoe and leaves the controller alone',()=>{
  const {root,animate}=createVisitor()
  root.position.set(-1.5,0,2)
  root.rotation.y=.4
  const left=root.getObjectByName('Left shoe')!, right=root.getObjectByName('Right shoe')!
  const signatures=new Set<string>()
  for(let move=1;move<=8;move++){
    const arm=root.getObjectByName('Right arm')!, coat=root.getObjectByName('Coat')!
    const arms=new Set<string>(), body=new Set<string>()
    for(let i=0;i<160;i++){
      animate(1/40,0,false,0,0,0,move)
      root.updateMatrixWorld()
      root.traverseVisible(c=>assert.ok(c.matrixWorld.elements.every(Number.isFinite)))
      arms.add(arm.quaternion.toArray().map(n=>n.toFixed(2)).join())
      body.add(coat.quaternion.toArray().map(n=>n.toFixed(2)).join())
      const low=Math.min(left.position.y,right.position.y)
      assert.equal(low,0)
      if(i%8===0) assert.ok(Math.abs(Math.min(...[left,right].map(foot=>new Box3().setFromObject(foot,true).min.y)))<.0001)
    }
    assert.ok(arms.size>8 && body.size>8,'static dance '+move)
    signatures.add([...arms].join())
    assert.deepEqual(root.position.toArray(),[-1.5,0,2])
    assert.equal(root.rotation.y,.4)
  }
  assert.equal(signatures.size,8)
})

test('reduced motion holds each pose and stop, walk or sit restores the original joints',()=>{
  const {root,animate}=createVisitor()
  const signatures=new Set<string>()
  for(let move=1;move<=8;move++){
    animate(.1,0,true,0,0,0,move)
    const held=pose(root)
    animate(3,0,true,0,0,0,move)
    assert.deepEqual(pose(root),held)
    signatures.add(JSON.stringify(held))
  }
  assert.equal(signatures.size,8)
  for(const [distance,sitting] of [[0,0],[.04,0],[0,1]] as const){
    const reference=createVisitor()
    animate(.65,0,false,0,0,0,8)
    animate(.02,distance,true,0,0,sitting)
    reference.animate(.02,distance,true,0,0,sitting)
    assert.deepEqual(pose(root),pose(reference.root))
  }
})

test('loops close across frame rates without separating clothing, knees or shoes',()=>{
  const fast=createVisitor(), slow=createVisitor()
  const periods=[1.3,1.6,.96,1.9,1.12,1.36,1.8,2.2]
  const bounds=(name:string)=>new Box3().setFromObject(slow.root.getObjectByName(name)!,true)
  periods.forEach((period,index)=>{
    const move=index+1
    for(let i=0;i<60;i++) fast.animate(period/60,0,false,0,0,0,move)
    for(let i=0;i<60;i++){
      slow.animate(period/30,0,false,0,0,0,move)
      if(i%4) continue
      slow.root.updateMatrixWorld()
      const coat=bounds('Coat')
      for(const side of ['Left','Right']){
        const leg=bounds(side+' leg'), shin=bounds(side+' shin')
        assert.ok(coat.intersectsBox(bounds(side+' arm')) && coat.intersectsBox(leg))
        assert.ok(shin.intersectsBox(leg) && shin.intersectsBox(bounds(side+' shoe')))
        assert.ok(shin.min.y>0)
      }
    }
    const next=pose(slow.root).flat()
    pose(fast.root).flat().forEach((n,i)=>assert.ok(Math.abs(n-next[i]!)<1e-6,'seam in dance '+move))
  })
})
