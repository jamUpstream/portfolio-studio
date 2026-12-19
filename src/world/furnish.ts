import {
  Box3, BufferAttribute, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry,
  Ray, Vector3, type Material, type Object3D,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { profileCopy, welcome, type Profile } from '../data/content.ts'
import { createDesk, createDisplay, joinery } from './desks.ts'
import { createHeartStand } from './heartStand.ts'
import { createVisitStand } from './visitStand.ts'
import { createBench } from './bench.ts'
import { createDoor } from './door.ts'
import { nearBench } from '../player/seating.ts'
import { connectingRoom, doorZ, type Layout } from './layout.ts'
import { easel, frame, mail, skillShelves } from './prints.ts'
import { showScreen } from './media.ts'
import { books, lamp, pencilCup, plant } from './props.ts'
import { createRug } from './rug.ts'

function at(object: Object3D, x: number, y: number, z: number, yaw = 0) {
  object.position.set(x,y,z)
  object.rotation.y = yaw
  return object
}

function workstation({project, number, width}: Layout['desks'][number]) {
  const desk = createDesk(width)
  desk.name = project.id
  desk.add(at(createDisplay(project.device,number,project.name),0,1,0))
  if (project.device === 'phone') {
    const left = number % 3 === 1 ? lamp(.76) : plant(.64,true)
    desk.add(at(left,-.82,1,.04),at(books(.51),.75,1,.06))
  } else {
    desk.add(at(pencilCup(),-1.06,1,0),at(plant(.49,true),1.08,1,.03))
  }
  return desk
}

function shelf(side: number) {
  const {box,finish} = joinery()
  box(0,-.043,0,1.46,.086,.47,0xd6af82,.02)
  return new Group().add(finish(),at(plant(.55,true),side*.39,0,0),at(books(.64),-side*.26,0,0))
}

// One soft contact layer for the pots and easel feet, including in full shade.
function floorShadows(layout: Layout) {
  function patch(x: number, z: number, width: number) {
    const plane = new PlaneGeometry(width,width,14,14).rotateX(-Math.PI/2)
    const points = plane.getAttribute('position')
    const colors = new Float32Array(4*points.count).fill(1)
    for (let i=0; i<points.count; i++) {
      const r = Math.hypot(points.getX(i),points.getZ(i))/width
      colors[4*i+3] = .46 * (1-MathUtils.smoothstep(r,.07,.5))
    }
    plane.setAttribute('color',new BufferAttribute(colors,4))
    return plane.translate(x,.003,z)
  }
  const shadows = layout.pots.map(p => patch(p.x,p.z,p.width*1.85))
  if (!layout.index) {
    for (const side of [-1,1]) shadows.push(patch(layout.easel.x+side*.605,layout.easel.z,.52))
  }
  for(const c of layout.cases){
    const n=Math.round(c.width)
    for(let i=0;i<n;i++)shadows.push(patch(c.x+i-(n-1)/2,c.z,2.1))
  }
  if(layout.arcade || layout.bowling){
    for(const box of layout.obstacles)if(box.maxX-box.minX>1)
      shadows.push(patch((box.minX+box.maxX)/2,(box.minZ+box.maxZ)/2,3.1))
  }
  if(layout.workshop)for(const side of [-1,1]){
    shadows.push(patch(2*side,-3.6,1),patch(4.08*side,-2.85,3),patch(4.36*side,3.22,2))
  }
  if (layout.heart) shadows.push(patch(layout.heart.x,layout.heart.z,.74))
  if (layout.counter) {
    for (const side of [-1,1]) shadows.push(patch(layout.counter.x+side*.5,layout.counter.z,.66))
  }
  for (const {x,z} of layout.benches) {
    for (const offset of [-1,1]) shadows.push(patch(x+offset*(layout.cafe?.43:layout.party?.7:1),z,.98))
  }
  return new Mesh(mergeGeometries(shadows),new MeshBasicMaterial({
    vertexColors:true, transparent:true, depthWrite:false, color:0x64442e,
  }))
}

function mainStations(contents: Group, layout: Layout, profile?: Profile) {
  const {about,timeline} = layout
  const writing = createDesk(about.width)
  writing.name = 'About'
  const portrait = frame(welcome.initials,true)
  writing.add(at(lamp(.91),.74,1,-.18,Math.PI),at(portrait.model,-.39,1,.2),
    at(books(.64),.42,1,.20),at(pencilCup(),.42,1.256,.18))
  if (profile?.groups.length) writing.add(at(skillShelves(profile.groups),-.40,1,-.34))
  const letters = createDesk(timeline.width)
  letters.name = 'Experience and contact'
  letters.add(at(lamp(1.13),.69,1,.09,Math.PI),at(mail(),-.27,1,.255))
  const dates = profile ? profile.experience.slice(0,2).map(entry=>entry.period) : welcome.periods
  for (const [i,date] of (dates.length ? dates : [profileCopy.experience]).entries()) {
    letters.add(at(frame(date).model,-.57+i*.68,1,-.18))
  }
  contents.add(at(writing,about.x,0,about.z,about.yaw),at(letters,timeline.x,0,timeline.z,timeline.yaw),
    at(easel(profile?.headline),layout.easel.x,0,layout.easel.z))
  return portrait.paper
}

export function furnish(scene: Group, layout: Layout, profile?: Profile) {
  const { halfWidth } = layout
  const contents = new Group()
  contents.name = 'Furniture'
  scene.add(contents)
  if(!layout.golf)scene.add(floorShadows(layout))
  if (!layout.party && !layout.court && !layout.cafe && !layout.arcade && !layout.cinema && !layout.bowling && !layout.golf) scene.add(at(createRug(halfWidth*2-5.1),0,0,.55))
  const hearts=new Map<string,ReturnType<typeof createHeartStand>>()
  function stand(target:string,mini:boolean) {
    const prop=createHeartStand(mini)
    prop.root.name=mini?'Project heart':'Portfolio heart'
    prop.root.userData.target=target
    hearts.set(target,prop)
    return prop.root
  }
  for (const desk of layout.desks) {
    const table=workstation(desk)
    table.add(at(stand(desk.project.id,true),desk.project.device==='phone'?.57:.78,1,.38))
    contents.add(at(table,desk.x,0,desk.z))
  }
  if(layout.heart) contents.add(at(stand('portfolio',false),layout.heart.x,0,layout.heart.z,layout.heart.yaw))

  const counter=layout.counter && createVisitStand()
  if (counter && layout.counter) contents.add(at(counter.root,layout.counter.x,0,layout.counter.z,layout.counter.yaw))
  let portrait: Mesh | undefined
  if (layout.index === 0) {
    portrait = mainStations(contents,layout,profile)
  } else if (!layout.cafe && !layout.cinema) {
    for (const {x,z} of layout.benches) {
      const bench=at(createBench(layout.index + Number(x>0)),x,0,z,Math.PI)
      if (layout.party) bench.scale.x=1.72/2.36
      contents.add(bench)
    }
  }
  const doors: {side:number, door:Group}[] = []
  for (const side of [-1,1]) {
    if (!(side === 1 ? layout.next : layout.previous || layout.partyDoor)) continue
    const door = createDoor(connectingRoom(layout,side)+1)
    // Return the frame to the plaster without a window casing or transom.
    const trim = joinery()
    trim.box(0,1.50,-.11,1.8,3,.22,0xb48660)
    trim.box(0,3.045,-.11,1.85,.09,.22,0xb48660)
    door.add(trim.finish())
    scene.add(at(door,side*(halfWidth-.22),0,doorZ,-side*Math.PI/2))
    doors.push({side,door})
  }
  for (const {x,z,height} of layout.pots) contents.add(at(plant(height,height<1),x,0,z))
  const shelves = new Group()
  for (const side of [-1,1]) {
    if(layout.trophy || layout.golf || layout.bowling || layout.cinema || layout.cafe || layout.workshop || layout.arcade)break
    for (const y of [2.96,3.77]) shelves.add(at(shelf(side),side*(halfWidth-.95),y,-4.24))
    if (!layout.party && !layout.court && !layout.cafe) shelves.add(at(plant(.57),side*1.48,1.169,-4.31))
  }
  scene.add(shelves)

  // Sweep from the window toward the entrance. Move complete arrangements
  // together so books, screens and plants never pass through their supports.
  const placements = [...contents.children, ...shelves.children].map(object => {
    const {x,y,z} = object.position
    const delay = .25 * (x + halfWidth) / (2*halfWidth) + .11 * (z + 4.5) / 9
    const shadow = object.getObjectByName('Desk contact')
    return {object,y,delay,shadow,contactY:shadow?.position.y ?? 0}
  })
  function place(progress: number) {
    for (const {object,y,delay,shadow,contactY} of placements) {
      const t = Math.max(0,progress-delay)
      const bounce = Math.min(1,Math.max(0,(t-.43)/.21))
      const lift = (y > 0 ? .17 : .56) * (Math.max(0,1-(t/.43)**2) + .32*bounce*(1-bounce))
      object.position.y = y + lift
      if (shadow instanceof Mesh) {
        shadow.position.y = contactY - lift
        shadow.material.opacity = 1 - lift
      }
    }
  }

  // Precompute bounds and keep contact patches transparent when the desk returns.
  const groups = contents.children.map(object => {
    const bounds = new Box3().setFromObject(object,true)
    bounds.expandByScalar(.19)
    const parts: Material[] = []
    object.traverse(part => { if (part instanceof Mesh && !part.material.transparent) parts.push(part.material) })
    return {bounds,parts,opacity:1,bench:object.name==='Reading bench' ? object.position : undefined}
  })
  const ray = new Ray()
  const hit = new Vector3()
  const target = new Vector3()
  function updateCutaway(eye: Vector3, visitor?: Vector3, dt = 0) {
    shelves.visible = eye.z > -3.75
    for (const {side,door} of doors) door.visible = side*eye.x < halfWidth-.6
    if (!visitor) return
    if (portrait && profile?.portrait &&
        Math.hypot(visitor.x-layout.about.x,visitor.z-layout.about.z)<2.5) {
      // Reuse the project's deferred image loader and its room disposal hook.
      showScreen(portrait,profile.portrait)
      portrait = undefined
    }
    target.copy(visitor).setY(.8)
    ray.origin.copy(target)
    ray.direction.subVectors(eye,target).normalize()
    const distance = eye.distanceTo(target)
    const nearby = nearBench(layout,visitor)
    for (const group of groups) {
      // Keep the low bench visible from the first Sit prompt through standing up.
      const occupied = group.bench && (nearby?.x===group.bench.x || group.bounds.containsPoint(target))
      const blocked = !occupied && ray.intersectBox(group.bounds,hit) && hit.distanceTo(target)<distance
      const goal = blocked ? 0 : 1
      const fade = dt ? MathUtils.damp(group.opacity,goal,26,dt) : goal
      const opacity = Math.abs(fade-goal)<.01 ? goal : fade
      if (group.opacity === opacity) continue
      group.opacity = opacity
      for (const material of group.parts) {
        material.opacity = opacity
        material.transparent = opacity < 1
        material.depthWrite = opacity === 1
        material.colorWrite = opacity > 0
      }
    }
  }
  return {place,updateCutaway,counter,hearts}
}
