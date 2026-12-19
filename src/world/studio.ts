import {
  InstancedMesh, BoxGeometry, Color, DirectionalLight, Fog, Group, HemisphereLight, Mesh, MeshLambertMaterial,
  MathUtils, PerspectiveCamera, PlaneGeometry, PointLight, Points, Scene, type Object3D, type Vector3,
} from 'three'
import { createTerrace } from './terrace.ts'
import { createFloor } from './floor.ts'
import { createOutlook, createSky } from './outlook.ts'
import { createOrbit } from './orbit.ts'
import { createShell } from './shell.ts'
import type { Landscape, Profile } from '../data/content.ts'
import type { Layout } from './layout.ts'
import { furnish } from './furnish.ts'

// Furnished rooms have independent geometry, materials and canvas textures.
export function disposeModels(root: Object3D) {
  root.traverse(object => {
    if (object instanceof Mesh || object instanceof Points) {
      if(object instanceof InstancedMesh)object.dispose()
      object.geometry.dispose()
      object.material.map?.dispose()
      object.material.dispose()
    }
  })
}

export function createStudio(layout?: Layout, profile?: Profile) {
  const halfWidth = layout?.halfWidth ?? 6
  const extra = halfWidth - 6
  const scene = new Scene()
  const sky = new Color(0xfff9eb)
  const fog = new Fog(sky, 17, 52)
  scene.background = sky
  scene.fog = fog
  let { shell, bulbs, updateCutaway: cutShell, setRoom: updateWalls } = createShell(halfWidth, layout)
  // A low base and sloping garden keep the floor edge grounded in cutaway views.
  const threshold = layout ? .24 : 0
  const base = new Mesh(new BoxGeometry(halfWidth*2,.21,9+threshold), new MeshLambertMaterial({color:0x926846}))
  base.position.set(0,-.108,threshold/2)
  const lawn = new PlaneGeometry(48+extra*2,48,32,32).rotateX(-Math.PI/2)
  const points = lawn.getAttribute('position')
  for (let i=0; i<points.count; i++) {
    const edge = Math.max(Math.abs(points.getX(i))-halfWidth, Math.abs(points.getZ(i))-4.5, 0)
    points.setY(i, -.18 - edge*edge*.03)
  }
  lawn.computeVertexNormals()
  const ground = new Mesh(lawn, new MeshLambertMaterial({color:0xbac6a8}))
  ground.receiveShadow = true
  const outlook = createOutlook()
  let scenery:Landscape='hills'
  let night=0
  const { blendSky, twilight, stars, motes, animate: drift } = createSky()
  let shellWidth=halfWidth, floorWidth=halfWidth
  const usesShell=(next:Layout)=>!next.cafe && !next.cinema && !next.bowling && !next.golf
  let floor=createFloor(halfWidth*2,threshold)
  scene.add(floor, shell, outlook, ground, base, twilight, stars, motes)
  const terrace=layout ? createTerrace() : undefined
  if(terrace)scene.add(terrace.root)
  const room = new Group()
  scene.add(room)
  let contents = layout && furnish(room,layout,profile)
  let danceLights:((dt:number,reduced:boolean)=>void)|undefined
  let court:ReturnType<typeof import('./court.ts').createCourt>|undefined
  let cafe:ReturnType<typeof import('./cafe.ts').createCafe>|undefined
  let golf:Awaited<ReturnType<typeof import('./golf.ts').createGarden>>
  let bowling:Awaited<ReturnType<typeof import('./bowling.ts').createAlley>>
  let cinema:ReturnType<typeof import('./cinema.ts').createCinema>|undefined
  let arcade:ReturnType<typeof import('./arcade.ts').createArcade>|undefined
  let workshop:ReturnType<typeof import('./workshop.ts').createWorkshop>|undefined
  let gallery:Awaited<ReturnType<typeof import('./gallery.ts').createGallery>>
  const totals:{visits?:number,hearts?:number}={}
  function stage(next:Layout) {
    gallery=undefined
    if(next.trophy)void import('./gallery.ts').then(async({createGallery})=>{
      const valid=()=>layout===next && !!room.parent
      if(!valid())return
      const loaded=await createGallery(room,next,valid)
      if(valid()){
        gallery=loaded
        gallery?.totals(totals.visits,totals.hearts)
      }
    })
    golf=undefined
    floor.visible=base.visible=!next.golf
    // The nearest coast starts 8.6 units out. Keep it beyond the garden corners.
    if(next.golf)outlook.scale.setScalar(2.2)
    else outlook.scale.set(next.halfWidth/6,1,1)
    if(next.golf) void import('./golf.ts').then(async({createGarden})=>{
      const valid=()=>layout===next && !!room.parent
      if(!valid())return
      const loaded=await createGarden(room,valid)
      if(valid())golf=loaded
    })
    bowling=undefined
    if(next.bowling) void import('./bowling.ts').then(async({createAlley})=>{
      const valid=()=>layout===next && !!room.parent
      if(!valid())return
      const loaded=await createAlley(room,valid)
      if(valid())bowling=loaded
    })
    cinema=undefined
    if(next.cinema) void import('./cinema.ts').then(({createCinema})=>{
      if(layout===next && room.parent) cinema=createCinema(room)
    })
    arcade=undefined
    if(next.arcade) void import('./arcade.ts').then(({createArcade})=>{
      if(layout===next && room.parent) arcade=createArcade(room)
    })
    workshop=undefined
    if(next.workshop) void import('./workshop.ts').then(({createWorkshop})=>{
      if(layout===next && room.parent) workshop=createWorkshop(room)
    })
    shell.visible=usesShell(next)
    ground.position.y=next.cafe?-2.8:0
    cafe=undefined
    if(next.cafe) void import('./cafe.ts').then(({createCafe})=>{
      if(layout===next && room.parent) cafe=createCafe(room)
    })
    court=undefined
    if(next.court) void import('./court.ts').then(({createCourt})=>{
      if(layout===next && room.parent) court=createCourt(room)
    })
    if(terrace) terrace.root.visible=next.index===0
    danceLights=undefined
    if (next.party) void import('./party.ts').then(({createParty})=>{
      if(layout===next && room.parent) danceLights=createParty(room,next)
    })
  }
  if(layout) stage(layout)
  let visits:number|undefined
  function setVisits(total:number|undefined) {
    visits=total
    totals.visits=total
    gallery?.totals(total,totals.hearts)
    contents?.counter?.update(total)
  }
  type Choices=(id:string)=>{total:number|undefined,liked:boolean}
  let choices:Choices|undefined
  function setHearts(read:Choices) {
    choices=read
    totals.hearts=read('portfolio').total
    gallery?.totals(totals.visits,totals.hearts)
    contents?.hearts.forEach((prop,id)=>{
      const {total,liked}=read(id)
      prop.update(total,liked)
    })
  }
  function setRoom(next: Layout) {
    disposeModels(room)
    room.clear()
    sun.shadow.needsUpdate=true
    const width=next.halfWidth
    // Keep just the last indoor surfaces. Outdoor rooms have their own scenery.
    if(usesShell(next) && width!==shellWidth){
      scene.remove(shell)
      disposeModels(shell)
      const frame=createShell(width,next)
      shell=frame.shell
      cutShell=frame.updateCutaway
      updateWalls=frame.setRoom
      bulbs=frame.bulbs
      bulbs.visible=night>0
      for(const light of bulbs.children) if(light instanceof PointLight) light.intensity=6*night
      shellWidth=width
      scene.add(shell)
    }else if(usesShell(next)) updateWalls(next)
    if(!next.golf && width!==floorWidth){
      scene.remove(floor)
      disposeModels(floor)
      floor=createFloor(width*2,threshold)
      floorWidth=width
      scene.add(floor)
    }
    if(width!==layout?.halfWidth){
      base.scale.x=ground.scale.x=width/halfWidth
      const size=width+2
      Object.assign(sun.shadow.camera,{left:-size,right:size,top:size,bottom:-size})
      sun.shadow.camera.updateProjectionMatrix()
    }
    stage(next)
    layout = next
    contents = furnish(room,next,profile)
    setVisits(visits)
    if (choices) setHearts(choices)
  }
  function placeFurniture(progress: number) {
    contents?.place(progress)
  }
  function updateCutaway(eye: Vector3, visitor?: Vector3, dt = 0) {
    if(shell.visible) cutShell(eye,visitor)
    cafe?.cutaway(eye,visitor)
    golf?.cutaway(eye,visitor)
    gallery?.cutaway(eye,visitor)
    bowling?.cutaway(eye)
    cinema?.cutaway(eye,visitor)
    arcade?.cutaway(eye)
    workshop?.cutaway(eye,visitor)
    if(court) court.hoop.visible=eye.z> -2.8
    if(terrace?.root.visible)terrace.cutaway(eye,visitor)
    const booth=layout?.party && room.getObjectByName("Party stage")
    if(booth) booth.visible=eye.z> -2.6
    contents?.updateCutaway(eye,visitor,dt)
  }

  const daylight = new HemisphereLight(0xfffcf8, 0xf6dcc8, 2.16)
  const bounce = new DirectionalLight(0xfff6e3, .97)
  bounce.position.set(-5, 3, 4)
  const sun = new DirectionalLight(0xffefdc, 2.3)
  sun.position.set(-10, 5.4, -5).multiplyScalar(1+extra/10)
  sun.castShadow = true
  sun.shadow.mapSize.set(1536, 1536)
  Object.assign(sun.shadow.camera, {left:-8-extra, right:8+extra, top:8+extra, bottom:-8-extra, near:.1, far:26+extra*3})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = .018
  sun.shadow.bias = -.00016
  sun.shadow.radius = 5
  scene.add(daylight, bounce, sun)

  const colors = [
    [sky,0x353e59], [ground.material.color,0x455663],
    [daylight.color,0xffebdb], [daylight.groundColor,0xe5bf98],
    [bounce.color,0xffd7aa], [sun.color,0xb6ceff],
  ] as const
  const palette = colors.map(([color,hex])=>({color,day:color.clone(),night:new Color(hex)}))
  const daylightTint=new Color(0xffffff),nightTint=new Color(0x536581)
  function tintView(t:number) {
    for(const mesh of outlook.children) if(mesh instanceof Mesh && mesh.name!=='Lights'){
      mesh.material.color.lerpColors(daylightTint,nightTint,t)
    }
  }
  function placeView(view:Group) {
    disposeModels(outlook)
    outlook.clear()
    outlook.name=view.name
    outlook.add(...view.children)
    tintView(night)
  }
  function setScenery(id:Landscape) {
    if(scenery!==id)placeView(createOutlook(id))
    scenery=id
  }
  const sunset = new Color(0xffb38c)
  const orbit = createOrbit(t=>{
    bulbs.visible = stars.visible = t>0
    night=t
    blendSky(t)
    tintView(t)
    stars.material.opacity = .75*t*t
    for (const lamp of bulbs.children) if (lamp instanceof PointLight) lamp.intensity = 6*t
    for (const {color,day,night} of palette) color.lerpColors(day,night,t)
    sky.lerp(sunset,4*t*(1-t))
    fog.color.copy(sky)
    daylight.intensity = MathUtils.lerp(2.16,1.22,t)
    bounce.intensity = MathUtils.lerp(.97,.77,t)
    sun.intensity = MathUtils.lerp(2.3,.95,t)
  })
  scene.add(orbit.sun,orbit.moon)
  function animate(dt:number,reduced:boolean) {
    golf?.animate(dt,reduced,night)
    cinema?.animate(reduced)
    arcade?.animate(dt,reduced)
    danceLights?.(dt,reduced)
    drift(dt,reduced)
    orbit.step(dt,reduced)
    terrace?.animate(dt,reduced,night)
  }

  const camera = new PerspectiveCamera(40, 1, .1, 85)
  camera.position.set(0, 4.3, 10)
  camera.lookAt(0, 1.61, -.1)
  updateCutaway(camera.position)
  return { scene, camera, sun, totals, get gallery(){return gallery}, get golf(){return golf}, get bowling(){return bowling}, get cinema(){return cinema}, get workshop(){return workshop}, get cafe(){return cafe}, get court(){return court}, get gate(){return layout?.index===0?terrace?.gate:undefined}, outlook, setScenery, setNight:orbit.setNight, animate, get layout() { return layout }, setRoom, setVisits, setHearts, updateCutaway, placeFurniture }
}

export function frameStudio(camera: PerspectiveCamera, width: number, height: number) {
  camera.aspect = width / height
  // Preserve the entry view on wide screens and reveal more ceiling on a phone.
  camera.fov = 40 + Math.min(1, Math.max(0, 1.6 - camera.aspect)) * 5
  camera.updateProjectionMatrix()
}
