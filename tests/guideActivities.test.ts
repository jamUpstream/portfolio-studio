import assert from 'node:assert/strict'
import test from 'node:test'
import { Mesh, Scene, Vector3 } from 'three'
import { createVisitor } from '../src/player/visitor.ts'
import { flight } from '../src/player/shots.ts'
import { createGuideActivities } from '../src/world/guideActivities.ts'
import type { GuideActivity } from '../src/player/guideActivities.ts'

function fixture(){
  const scene=new Scene(),ball=new Mesh(),cup=new Mesh()
  ball.visible=false
  cup.position.set(1,2,3)
  const {root,animate}=createVisitor()
  scene.add(root)
  const studio={scene,court:{ball},cafe:{cup}}
  const guide=createGuideActivities(root,studio)
  function play(kind:GuideActivity['kind']|undefined,seconds=0,reduced=false){
    animate(1/60,0,reduced,0,0,kind==='cafe'?1:0,0,.4)
    guide.step(kind?{kind,seconds,slot:1}:undefined,reduced)
  }
  return {root,scene,ball,cup,guide,studio,play}
}

test('the guide takes repeat shots from the palm and through the rim with a separate ball',()=>{
  const {root,scene,ball,play}=fixture()
  root.position.set(-3.5,0,.1)
  root.rotation.y=Math.atan2(-3.5,3.05)
  play('basketball')
  const copy=scene.getObjectByName('Guide basketball')!
  assert.ok(copy.visible && copy!==ball)
  const palm=root.getObjectByName('Right arm')!.localToWorld(new Vector3(.043,-.382,-.006))
  assert.ok(copy.position.distanceTo(palm)<.24)
  const last=copy.position.clone()
  let baskets=0
  for(let i=1;i<=420;i++){
    play('basketball',i/60)
    assert.ok(copy.position.distanceTo(last)<.2,'ball jumped at '+i)
    assert.ok(copy.position.y>=.16)
    if(last.y>2.65 && copy.position.y<=2.65){
      assert.ok(Math.hypot(copy.position.x,copy.position.z+2.95)<.12)
      baskets++
    }
    last.copy(copy.position)
  }
  assert.equal(baskets,2)
  assert.equal(scene.children.length,2)
  assert.ok(!ball.visible && ball.position.length()===0)
  play('basketball',flight,true)
  last.copy(copy.position)
  play('basketball',flight+1,true)
  assert.ok(copy.position.equals(last))
})

test('borrowed props change with the room and leave the visitor resources intact',()=>{
  const {scene,root,play,studio,cup,guide}=fixture()
  play('basketball')
  const original=scene.getObjectByName('Guide basketball')!
  studio.court.ball=new Mesh()
  play('basketball',.15)
  assert.equal(original.parent,null)
  play('cafe')
  const copy=scene.getObjectByName('Guide cup')!
  assert.ok(copy instanceof Mesh && copy.visible && copy.geometry===cup.geometry)
  assert.equal(scene.children.length,2)
  const rest=copy.position.clone()
  play('cafe',1.65)
  assert.ok(copy.position.y>rest.y+.18 && copy.rotation.x>.3)
  assert.ok(cup.position.equals(new Vector3(1,2,3)) && cup.rotation.x===0)
  cup.geometry.addEventListener('dispose',()=>assert.fail('disposed visitor cup'))
  play('arcade',.6)
  assert.equal(copy.parent,null)
  const left=root.getObjectByName('Left arm')!,right=root.getObjectByName('Right arm')!
  const pose=[left.rotation.z,right.rotation.x]
  play('arcade',.85)
  assert.notEqual(left.rotation.z,pose[0])
  assert.notEqual(right.rotation.x,pose[1])
  play(undefined)
  for(const arm of [left,right]){
    assert.equal(arm.rotation.y,0)
    assert.equal(arm.position.z,0)
    assert.equal(arm.scale.y,1)
  }
  play('cafe')
  play('browse')
  assert.equal(scene.children.length,1)
  play('cafe')
  guide.dispose()
  guide.dispose()
  assert.deepEqual(scene.children,[root])
})
