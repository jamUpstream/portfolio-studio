import {
  CanvasTexture, CircleGeometry, Color, DirectionalLight, Group, HemisphereLight, Mesh,
  MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene, SRGBColorSpace, Vector3, type WebGLRenderer,
} from 'three'
import { bowlingCopy as copy } from '../data/content.ts'
import { createBowling } from '../player/bowling.ts'
import { bowlingArt } from './bowlingArt.ts'
import { joinery } from './desks.ts'

function marquee(){
  const board=document.createElement('canvas')
  board.width=1536
  board.height=640
  const c=board.getContext('2d')!
  c.translate(768,320)
  const peach='#ff815c',amber='#ffc969',mint='#70e1c0',white='#fff2c4'
  c.fillStyle='#102d38'
  c.fillRect(-768,-320,1536,640)
  function star(x:number,y:number,r:number,color:string){
    c.fillStyle=color
    c.beginPath()
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,s=i%2===0?r:r*.24
      c.lineTo(x+s*Math.cos(a),y+s*1.3*Math.sin(a))
    }
    c.fill()
  }
  for(const side of [-1,1]){
    c.save()
    c.scale(side,1)
    for(const [i,tint] of [mint,amber,peach].entries()){
      c.strokeStyle=tint
      c.lineWidth=22
      c.beginPath()
      c.moveTo(380,96+36*i)
      c.lineTo(530,96+36*i)
      c.lineTo(700,-74+36*i)
      c.lineTo(780,-74+36*i)
      c.stroke()
    }
    star(513,-148,32,amber)
    star(633,-204,14,mint)
    star(390,-180,15,peach)
    star(682,170,23,white)
    c.restore()
  }
  c.textAlign='center'
  c.font='italic 1000 178px Schibsted, sans-serif'
  c.save()
  c.rotate(-.047)
  for(const [y,color] of [[82,peach],[74,'#c2493a'],[62,white]] as const){
    c.fillStyle=color
    c.fillText(copy.sign,0,y,1010)
  }
  c.restore()
  c.fillStyle=mint
  c.font='800 44px Schibsted, sans-serif'
  c.fillText(copy.lane.toUpperCase(),0,162)
  for(let i=-1;i<=1;i++){
    c.save()
    c.translate(i*55,-152+Math.abs(i)*12)
    c.rotate(i*.42)
    c.fillStyle=white
    c.beginPath()
    c.roundRect(-11,-63,22,78,11)
    c.fill()
    c.beginPath()
    c.roundRect(-21,-16,42,73,20)
    c.fill()
    c.fillStyle=peach
    c.fillRect(-11,-38,22,8)
    c.fillRect(-11,-26,22,6)
    c.restore()
  }
  const map=new CanvasTexture(board)
  map.colorSpace=SRGBColorSpace
  const sign=new Mesh(new PlaneGeometry(7.2,3),new MeshBasicMaterial({map}))
  sign.position.set(0,2.92,-4.35)
  return sign
}

function interior(root:Group){
  const ink=0x11313c,wood=0x98583d
  const walls:Group[]=[]
  for(let i=0;i<4;i++){
    const wall=new Group(),solid=joinery(),lights=joinery()
    const w=i%2?9:12
    wall.rotation.y=-i*Math.PI/2
    wall.position.set([0,6,0,-6][i]!,0,[-4.5,0,4.5,0][i]!)
    solid.box(0,2.75,-.125,w+.08,5.5,.25,ink)
    for(let j=0;j<w*4;j++){
      solid.box(-w/2+.125+j*.25,.63,.015,.225,1.26,.055,j%2?wood:0x814139)
    }
    solid.box(0,1.25,.04,w,.085,.09,0xd99858)
    solid.box(0,.1,.04,w,.18,.1,ink)
    for(const [n,tint] of [0x59dfc1,0xffc871,0xff754a].entries()){
      lights.box(0,4.9-.1*n,.04,w,.041,.06,tint)
      if(i!==0){
        for(const side of [-1,1]){
          const end=i%2 ? .86+side*1.05 : 0
          const length=w/2-side*end
          lights.box(end+side*length/2,2.12+.11*n,.05,length,.055,.06,tint)
        }
      }
    }
    if(!i){
      for(const side of [-1,1]){
        for(let j=0;j<8;j++){
          solid.box(side*(3.79+j*.29),2.94,.03,.23,3.13,.09,0x24525a)
          lights.box(side*(3.79+j*.29),2.94,.085,.044,2.52-Math.abs(j-3.5)*.48,.047,j%2?0xffb669:0x6ce6c8)
        }
      }
      for(const y of [1.39,4.45])lights.box(0,y,.13,7.28,.034,.06,0xffb669)
    }
    const strips=lights.finish()
    strips.material.dispose()
    wall.add(solid.finish(),new Mesh(strips.geometry,new MeshBasicMaterial({vertexColors:true})))
    root.add(wall)
    walls.push(wall)
  }
  const sign=marquee()
  const floor=joinery(),top=joinery()
  floor.box(0,-.009,0,34,.022,32,0x102632)
  for(let i=-13;i<=13;i++)for(let j=-10;j<=10;j++){
    const x=i*.44,z=j*.44+(i%2)*.22
    if(Math.abs(x)<1.61 && z<1.56)continue
    floor.box(x,.002,z,.067,.008,.057,(i+j)%3===0?0x993c32:0x23515a)
  }
  for(let i=-4;i<=4;i++)top.box(i*1.4,5.05,0,.094,.114,9,0x2f5559)
  top.box(0,5.21,0,12.2,.24,9.2,ink)
  const ceiling=top.finish()
  ceiling.castShadow=false
  const carpet=floor.finish()
  carpet.castShadow=false
  root.add(sign,ceiling,carpet)
  return (eye:Vector3)=>{
    walls[0]!.visible=sign.visible=eye.z> -4.1
    walls[1]!.visible=eye.x<5.75
    walls[2]!.visible=eye.z<4.26
    walls[3]!.visible=eye.x> -5.75
    ceiling.visible=eye.y<4.9
  }
}

export async function createAlley(room:Group,valid:()=>boolean){
  const {lane,pin,ball}=await bowlingArt()
  if(!valid())return
  const root=new Group()
  root.name=copy.name
  room.add(root)
  const cutaway=interior(root)
  const game=createBowling()
  const pins=game.pins.map(()=>pin.clone())
  const shadow=new Mesh(new CircleGeometry(1,20),new MeshBasicMaterial({color:0x4e2115,opacity:.44,transparent:true,depthWrite:false}))
  shadow.rotation.x=-Math.PI/2
  const dots=new Group()
  const guideY=.09,releaseZ=1.05,run=3.55
  const dot=new Mesh(new CircleGeometry(.031,12),new MeshBasicMaterial({color:0x143342}))
  dot.rotation.x=-Math.PI/2
  for(let i=0;i<13;i++)dots.add(dot.clone())
  const shadows=[...pins,ball].map((_,i)=>{
    const spot=shadow.clone()
    spot.scale.setScalar(i===10?.16:.111)
    return spot
  })
  ball.name='Bowling ball'
  root.add(lane,ball,...pins,...shadows,dots)
  function sync(aim?:number){
    const b=game.ball
    ball.visible=b.visible
    ball.position.set(b.x,b.gutter?.18:.237,b.z)
    ball.rotation.set((b.z-1.05)/.155,0,-b.x/.155)
    for(const [i,p] of game.pins.entries()){
      const body=pins[i]!
      body.visible=p.visible
      body.position.set(p.x,.081+.08*Math.sin(p.fall),p.z)
      body.rotation.set(p.fall,p.yaw,0,'YXZ')
    }
    for(const [i,spot] of shadows.entries()){
      const obj=pins[i]??ball
      spot.visible=obj.visible
      spot.position.set(obj.position.x,.086,obj.position.z)
    }
    dots.visible=aim!==undefined && !game.rolling
    if(dots.visible)dots.children.forEach((piece,i)=>{
      const t=(i+1)/14
      piece.position.set(t*aim!,guideY,releaseZ-t*run)
    })
  }
  sync()
  let last=0
  function demo(time:number){
    const phase=time%3.2
    if(phase<last)game.reset()
    if(phase>=.58 && last<.58)game.roll(.15,.95)
    if(game.rolling)game.step(Math.max(0,phase-last))
    if(time || last)sync()
    last=phase
  }
  // Reuse the studio renderer and lane. Visitors and labels stay outside this view.
  function play(renderer:WebGLRenderer){
    const view=new Scene(),camera=new PerspectiveCamera(42,1,.05,60)
    view.background=new Color(0x102632)
    const light=new DirectionalLight(0xfff0d6,1.76)
    light.position.set(-3,6,3)
    view.add(root,new HemisphereLight(0xfffcfa,0xe4bbb6,2.05),light)
    game.reset()
    last=0
    camera.position.set(0,3.85,4.5)
    camera.lookAt(0,0,-.62)
    function draw(aim:number,area:DOMRect){
      sync(aim)
      const {clientWidth:w,clientHeight:h}=renderer.domElement
      camera.aspect=w/h
      // Keep the release point, pins and gutters inside the unobscured strip.
      const scale=Math.min(area.width/3.65,area.height/3.63)
      camera.zoom=2*scale*Math.tan(Math.PI*camera.fov/360)*5.25/h
      camera.setViewOffset(w,h,w/2-area.x-area.width/2,h/2-area.y-area.height/2,w,h)
      cutaway(camera.position)
      renderer.render(view,camera)
    }
    const ray=new Vector3()
    function point(x:number,y:number){
      if(!camera.view || game.rolling || game.over)return
      // Intersect the rendered guide plane, then extend that line to the head pin.
      const {fullWidth,fullHeight}=camera.view
      ray.set(2*x/fullWidth-1,1-2*y/fullHeight,0).unproject(camera).sub(camera.position)
      if(ray.y>=0)return
      ray.multiplyScalar((guideY-camera.position.y)/ray.y).add(camera.position)
      const forward=releaseZ-ray.z
      if(forward<.2)return // Ignore the ball and points behind the release.
      const aim=ray.x*run/forward
      return Math.round(Math.max(-1.5,Math.min(1.5,aim))*20)*5 || 0
    }
    return {game,draw,point,stop(){
      game.reset()
      sync()
      room.add(root)
    }}
  }
  return {cutaway,play,demo}
}
