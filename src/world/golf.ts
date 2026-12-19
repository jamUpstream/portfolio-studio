import {
  AdditiveBlending, BufferGeometry, Float32BufferAttribute, Points, PointsMaterial, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DirectionalLight, Group, HemisphereLight,
  InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, OrthographicCamera,
  Path, PlaneGeometry, Scene, Shape, ShapeGeometry, SphereGeometry, SRGBColorSpace, type Vector3, type WebGLRenderer,
} from 'three'
import { golfCopy } from '../data/content.ts'
import { golfTees } from '../player/arcade.ts'
import { ballRadius, cupRadius, holes, obstacleX, type Golf, type Hole } from '../player/golf.ts'
import { joinery } from './desks.ts'
import { golfArt } from './golfArt.ts'

const pine=0x144b40, cream=0xffe7ac, honey=0xf5ae48, coral=0xe25343
function disc(r:number,color:number,x:number,y:number,z:number){
  const mesh=new Mesh(new CircleGeometry(r,28).rotateX(-Math.PI/2),new MeshBasicMaterial({color}))
  mesh.position.set(x,y,z)
  return mesh
}
function flag(n:number){
  const canvas=document.createElement('canvas')
  canvas.width=192
  canvas.height=128
  const c=canvas.getContext('2d')!
  c.fillStyle='#df483a'
  c.beginPath()
  c.moveTo(0,0);c.lineTo(192,0);c.lineTo(164,64);c.lineTo(192,128);c.lineTo(0,128)
  c.fill()
  c.fillStyle='#fff4c6'
  c.fillRect(0,0,9,128)
  c.font='800 96px Schibsted, sans-serif'
  c.textAlign='center'
  c.fillText(String(n),86,98)
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  const banner=new Mesh(new PlaneGeometry(.62,.415),new MeshBasicMaterial({map,alphaTest:.5,side:2}))
  banner.position.set(.32,1.44,0)
  const post=joinery()
  post.box(0,.86,0,.034,1.72,.034,cream)
  post.box(0,1.74,0,.075,.07,.075,honey)
  return new Group().add(post.finish(),banner)
}

function green(h:Hole,i:number){
  const root=new Group()
  root.name=h.name
  const b=joinery()
  const tee=golfTees[i]!
  root.position.set(tee.x,0,tee.z-4.45)
  b.box(0,.057,0,5.68,.12,6.88,0x854a31,.05)
  // Mown bands meet the physical rail at x ±2.7, z ±3.3.
  for(let j=0;j<12;j++)b.box(0,.115,(j-5.5)*.55,5.41,.01,.55,j%2?0x64aa6b:0x6cb375)
  for(const s of [-1,1]){
    b.box(s*2.77,.18,0,.14,.24,6.88,pine,.025)
    b.box(0,.18,s*3.37,5.42,.24,.14,pine,.025)
    b.box(s*2.77,.301,0,.09,.008,6.73,cream)
    b.box(0,.301,s*3.37,5.43,.008,.09,cream)
    for(const t of [-1,1])b.box(s*2.764,.224,t*3.36,.18,.206,.18,honey,.018)
    for(let j=-2;j<=2;j++)b.box(s*2.615,.125,j*1.25,.044,.01,.16,cream)
  }
  const pole=flag(i+1)
  pole.position.set(h.cup.x,.12,h.cup.z)
  // Keep each green independently cullable. Batch its static discs and
  // bumper layers by material, leaving the ball, shade and flag movable.
  const marks=[[h.cup,cupRadius+.045,.127,0xffefc7],[h.cup,cupRadius,.131,0x10332e],
    [h.tee,.227,.126,0xe5efb5],[h.tee,.19,.128,0x408863]] as const
  const discs=new InstancedMesh(new CircleGeometry(1,28).rotateX(-Math.PI/2),new MeshBasicMaterial(),marks.length)
  const transform=new Matrix4(),color=new Color()
  marks.forEach(([p,r,y,tint],k)=>{
    discs.setMatrixAt(k,transform.makeScale(r,1,r).setPosition(p.x,y,p.z))
    discs.setColorAt(k,color.setHex(tint))
  })
  root.add(pole,discs)
  const movers: {mesh:Mesh,update:(time:number)=>number}[]=[]
  const bumps=h.obstacles.filter(o=>'radius' in o)
  if(bumps.length){
    const layers=[[1,.23,.235,pine],[.95,.06,.366,cream],[.75,.035,.413,0x37867b],[.23,.024,.44,honey]] as const
    const batch=new InstancedMesh(new CylinderGeometry(1,1,1,24),new MeshLambertMaterial(),bumps.length*layers.length)
    let k=0
    for(const o of bumps)for(const [scale,height,y,tint] of layers){
      const r=o.radius*scale
      batch.setMatrixAt(k,transform.makeScale(r,height,r).setPosition(o.x,y,o.z))
      batch.setColorAt(k++,color.setHex(tint))
    }
    batch.castShadow=batch.receiveShadow=true
    root.add(batch)
  }
  for(const o of h.obstacles)if('width' in o){
    const shape=o.travel?joinery():b
    const x=o.travel?0:o.x
    shape.box(x,.27,o.z,o.width,.3,o.depth,o.travel?coral:pine,.04)
    shape.box(x,.42,o.z,o.width-.065,.025,o.depth-.065,o.travel?honey:0x4f9785,.012)
    for(const s of [-1,1])shape.box(x+s*(o.width/2-.14),.28,o.z,.085,.32,o.depth+.008,cream)
    if(o.travel){
      const mesh=shape.finish()
      mesh.position.x=o.x
      root.add(mesh)
      movers.push({mesh,update:t=>obstacleX(o,t)})
    }
  }
  const ball=new Mesh(new SphereGeometry(ballRadius,16,10),new MeshLambertMaterial({color:0xffffff}))
  ball.position.set(h.tee.x,.12+ballRadius,h.tee.z)
  ball.castShadow=true
  const shade=disc(.126,0x3b6c4b,h.tee.x,.133,h.tee.z)
  root.add(b.finish(),shade,ball)
  function sync(time:number,g?:Golf){
    const p=g??h.tee
    for(const m of movers)m.mesh.position.x=m.update(time)
    ball.visible=shade.visible=!g?.sunk
    ball.position.set(p.x,.12+ballRadius,p.z)
    shade.position.set(p.x,.133,p.z)
    pole.visible=!g
  }
  return {root,sync}
}

function grounds(){
  const b=joinery()
  b.box(0,-.109,0,46,.21,39,0x82a85e)
  // Terracotta walks and stone borders leave a continuous loop between the greens.
  for(const z of [-9.45,0,9.45]){
    for(let i=-14;i<=14;i++)for(let k=-1;k<=1;k++)
      b.box(i,-.048,z+k*.71,.982,.096,.692,(i+k)%3?0xe4bd87:0xdeb27d)
    for(const s of [-1,1])b.box(0,-.032,z+s*1.09,29,.068,.09,cream)
  }
  for(const x of [-12.6,-4.2,4.2,12.6]){
    for(const z of [-4.73,4.73]){
      for(let i=-4;i<=4;i++)for(let k=-1;k<=1;k++)
        b.box(x+k*.71,-.048,z+i*.8,.692,.096,.78,(i+k)%3?0xe4bd87:0xdeb27d)
      for(const s of [-1,1])b.box(x+s*1.09,-.032,z,.09,.068,7.18,cream)
    }
  }
  for(const side of [-1,1]){
    for(let i=-7;i<=7;i++){
      const x=i*2.1
      b.box(x,.42,side*10.96,.145,.84,.145,pine)
      b.box(x,.86,side*10.96,.19,.08,.19,honey)
    }
    for(const y of [.26,.65])b.box(0,y,side*10.96,29.4,.092,.077,cream)
    for(let i=-5;i<=5;i++){
      b.box(side*14.83,.42,i*2.12,.145,.84,.145,pine)
      b.box(side*14.83,.86,i*2.12,.19,.08,.19,honey)
    }
    for(const y of [.26,.65])b.box(side*14.83,y,0,.077,.092,21.8,cream)
    for(const s of [-1,1])b.box(side*14.88,1.64,.86+s*1.13,.42,3.28,.32,0xa3663e)
    b.box(side*14.87,3.34,.86,.95,.22,3.1,pine)
    b.box(side*14.87,3.2,.86,.88,.11,3.02,honey)
  }
  const mesh=b.finish()
  mesh.castShadow=false
  return mesh
}

export async function createGarden(room:Group,valid:()=>boolean){
  const kit=await golfArt()
  if(!valid())return
  const root=new Group()
  root.name=golfCopy.name
  room.add(root)
  root.add(grounds())
  const greens=holes.map(green)
  for(const g of greens)root.add(g.root)
  const mill=new Group()
  mill.add(kit.Mill,kit.Sails)
  kit.Sails.position.set(0,3.06,1.18)
  kit.Sails.rotation.z=.58
  mill.position.set(0,0,-10.1)
  root.add(mill)
  const trees:Mesh[]=[]
  const stand=(model:Mesh,x:number,z:number,scale=1,angle=0)=>{
    const piece=model.clone()
    piece.position.set(x,0,z)
    piece.scale.setScalar(scale)
    piece.rotation.y=angle
    root.add(piece)
    return piece
  }
  const shadow=new InstancedMesh(new CircleGeometry(1,16).rotateX(-Math.PI/2),new MeshBasicMaterial({color:0x264b27,transparent:true,opacity:.24,depthWrite:false}),64)
  let shadowCount=0
  function shade(x:number,z:number,r:number,d:number){
    shadow.setMatrixAt(shadowCount++,new Matrix4().makeScale(r,1,d).setPosition(x,.006,z))
  }
  shade(0,-10,2,1.34)
  for(const s of [-1,1]){
    for(const z of [-6,6]){
      trees.push(stand(kit.Tree,14*s,z,1.16,z))
      shade(14*s,z,1,1.15)
    }
    for(const z of [-3.9,3.85,-8.5,8.5]){
      stand(kit.Planter,14.38*s,z,1,-s*Math.PI/2)
      shade(14.38*s,z,.43,.92)
    }
    for(const x of [-12,-6,6,12]){
      stand(kit.Planter,x,s*10.65,1,s<0?0:Math.PI)
      shade(x,s*10.65,.94,.42)
    }
    for(const x of [-9,-3,3,9]){
      stand(kit.Lantern,x,s*10.62,1)
      shade(x,s*10.62,.37,.37)
    }
    // The outer grove screens the edge of the landscape beyond the fence.
    for(let i=-4;i<=4;i++){
      if(!i && s<0)continue
      const tree=stand(kit.Tree,i*3.86,s*(13.4+Math.sin(i)*.8),1.1+.23*Math.cos(i*3),i)
      trees.push(tree)
    }
    for(const z of [-9,-3,3,9])trees.push(stand(kit.Tree,17.8*s,z,1.48,z))
  }
  shadow.count=shadowCount
  root.add(shadow)
  // A single soft halo batch keeps the night lamps inexpensive.
  const halo=document.createElement('canvas')
  halo.width=halo.height=64
  const ctx=halo.getContext('2d')!
  const gradient=ctx.createRadialGradient(32,32,0,32,32,32)
  gradient.addColorStop(0,'#fff3bd')
  gradient.addColorStop(.24,'#ffbb56ad')
  gradient.addColorStop(1,'#ffac3900')
  ctx.fillStyle=gradient
  ctx.fillRect(0,0,64,64)
  const lamps=new BufferGeometry()
  lamps.setAttribute('position',new Float32BufferAttribute([-10.62,10.62].flatMap(z=>
    [-9,-3,3,9].flatMap(x=>[x,1.24,z])),3))
  const light=new Points(lamps,new PointsMaterial({map:new CanvasTexture(halo),size:4,transparent:true,
    blending:AdditiveBlending,depthWrite:false,depthTest:false,opacity:0}))
  root.add(light)
  let clock=0
  function animate(dt:number,reduced:boolean,night:number){
    light.visible=night>0
    light.material.opacity=night*.85
    if(!reduced)clock+=dt
    kit.Sails.rotation.z=.58-clock*.38
    for(const g of greens)g.sync(reduced?0:clock)
  }
  const blockers=[...trees,mill]
  function cutaway(eye:Vector3,visitor?:Vector3){
    if(!visitor)return
    const dx=eye.x-visitor.x,dz=eye.z-visitor.z
    for(const obj of blockers){
      const x=obj.position.x-visitor.x,z=obj.position.z-visitor.z
      const t=(x*dx+z*dz)/(dx*dx+dz*dz)
      obj.visible=t<=0 || t>1.2 || Math.hypot(x-dx*t,z-dz*t)>2.15
    }
  }
  function play(renderer:WebGLRenderer){
    const view=new Scene(),camera=new OrthographicCamera(-1,1,1,-1,.1,65)
    const key=new DirectionalLight(0xfff5de,1.85)
    key.position.set(-5,8,4)
    view.background=new Color(0x628753)
    light.visible=false
    view.add(root,key,new HemisphereLight(0xfffcf4,0xffdfc6,2.23))
    for(const tree of trees)tree.visible=true
    mill.visible=true
    const dots=new InstancedMesh(new CircleGeometry(.041,10).rotateX(-Math.PI/2),new MeshBasicMaterial({color:0xfff8ce}),22)
    view.add(dots)
    // Darken the surrounding paths and inactive holes so the current green is clear.
    const border=new Shape()
    border.moveTo(-40,-40).lineTo(-40,40).lineTo(40,40).lineTo(40,-40).closePath()
    const active=new Path()
    active.moveTo(-2.91,-3.55).lineTo(2.91,-3.55).lineTo(2.91,3.55).lineTo(-2.91,3.55).closePath()
    border.holes.push(active)
    const mat=new MeshBasicMaterial({color:0x082d24,transparent:true,opacity:.62,depthTest:false,depthWrite:false})
    const surround=new Mesh(new ShapeGeometry(border).rotateX(-Math.PI/2),mat)
    surround.renderOrder=3
    view.add(surround)
    const mark=new Matrix4()
    const pixels=(area:DOMRect)=>Math.min(area.width/6.12,area.height/6.35)
    const slope=13-.14
    const foreshorten=slope/Math.hypot(slope,7.5)
    function point(game:Golf,area:DOMRect,x:number,y:number){
      const scale=pixels(area)
      const dx=(x-area.x-area.width/2)/scale-game.x
      const dz=(y-area.y-area.height/2)/scale/foreshorten-game.z
      if(Math.hypot(dx,dz)>.14)return Math.round(Math.atan2(dx,-dz)*180/Math.PI)
    }
    function draw(index:number,game:Golf,angle:number,power:number,area:DOMRect){
      const green=greens[index]!
      const {x,z}=green.root.position
      surround.position.set(x,.14,z)
      for(const g of greens)g.sync(0)
      green.sync(game.time,game)
      dots.count=0
      if(!game.moving && !game.sunk){
        const a=angle*Math.PI/180
        const length=Math.min(5,power*power/800)
        for(let d=.19;d<=length;d+=.22){
          const u=game.x+d*Math.sin(a),v=game.z-d*Math.cos(a)
          if(Math.abs(u)>2.67 || Math.abs(v)>3.27)break
          if(game.hole.obstacles.some(o=>{
            const dx=Math.abs(u-obstacleX(o,game.time)),dz=Math.abs(v-o.z)
            return 'radius' in o ? Math.hypot(dx,dz)<o.radius+.06 : dx<o.width/2+.06 && dz<o.depth/2+.06
          }))break
          dots.setMatrixAt(dots.count++,mark.makeTranslation(x+u,.15,z+v))
        }
        dots.instanceMatrix.needsUpdate=true
        dots.frustumCulled=false
      }
      // Fit the entire green between the scoreboard and controls, including on rotation.
      const {clientWidth:w,clientHeight:h}=renderer.domElement
      const scale=pixels(area)
      const cx=area.x+area.width/2,cy=area.y+area.height/2
      camera.left=-cx/scale
      camera.right=(w-cx)/scale
      camera.top=cy/scale
      camera.bottom=(cy-h)/scale
      camera.position.set(x,13,z+7.5)
      camera.lookAt(x,.14,z)
      camera.updateProjectionMatrix()
      renderer.render(view,camera)
    }
    return {draw,point,stop(){
      mat.dispose()
      surround.geometry.dispose()
      dots.dispose()
      dots.geometry.dispose()
      dots.material.dispose()
      room.add(root)
      animate(0,false,0)
    }}
  }
  return {animate,cutaway,play}
}
