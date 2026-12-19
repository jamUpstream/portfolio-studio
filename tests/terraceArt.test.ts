import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Matrix4, Raycaster, Vector3 } from 'three'
import { terraceArt } from '../src/world/terraceArt.ts'

const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-5, `${a} != ${b}`)

test('terrace parts are five vertex-coloured batches in room coordinates',()=>{
  const art=terraceArt()
  assert.deepEqual(Object.values(art).map(mesh=>mesh.name),['Deck','Rails','Left','Right','Lanterns'])
  for(const mesh of Object.values(art)){
    mesh.updateMatrix()
    assert.ok(mesh.matrix.equals(new Matrix4()))
    const position=mesh.geometry.getAttribute('position')
    const color=mesh.geometry.getAttribute('color')
    assert.ok(mesh.material.vertexColors && position.count===color.count)
    assert.ok(position.array.every(Number.isFinite) && color.array.every(Number.isFinite))
  }
  const deck=new Box3().setFromObject(art.deck)
  near(deck.min.x,-3.3)
  near(deck.max.x,3.3)
  near(deck.max.y,0)
  near(deck.min.z,4.74)
  near(deck.max.z,7.6)
  const down=(x:number,z:number)=>new Raycaster(new Vector3(x,1,z),new Vector3(0,-1,0)).intersectObject(art.deck)
  near(down(0,4.77)[0]!.distance,1)
  assert.equal(down(2,4.57).length,0)
  near(down(2,6.4)[0]!.distance,1)
  const rails=new Box3().setFromObject(art.rails)
  assert.ok(rails.min.z>=4.739 && rails.max.z<=7.61)
  assert.ok(rails.min.x>=-3.31 && rails.max.x<=3.31)
})

test('both French doors have open panes, solid lower panels and room to swing outward',()=>{
  const {left,right}=terraceArt()
  for(const side of [-1,1]){
    const leaf=side<0?left:right
    const hinge=side*1.235
    const bounds=new Box3().setFromObject(leaf)
    assert.ok(bounds.min.y>=0 && bounds.max.y<=3.49)
    near(side<0?bounds.min.x:bounds.max.x,hinge)
    const through=(y:number)=>new Raycaster(new Vector3(side*.39,y,0),new Vector3(0,0,1)).intersectObject(leaf)
    assert.equal(through(1.65).length,0)
    assert.ok(through(.53).length>0)
    leaf.geometry.translate(-hinge,0,-4.57)
    leaf.position.set(hinge,0,4.57)
    leaf.rotation.y=side*Math.PI/2
    const open=new Box3().setFromObject(leaf)
    assert.ok(open.max.z>5.78 && open.max.z<5.81)
    assert.ok(Math.min(Math.abs(open.min.x),Math.abs(open.max.x))>1)
  }
})
