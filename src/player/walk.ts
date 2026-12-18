import { Vector3, DataTexture, LinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import { createBall } from '../world/ball.ts'
import { createBumps } from './bumps.ts'
import { doorSide, doorZ, type Layout } from '../world/layout.ts'
import type { Look } from './look.ts'
import { disposeModels, type createStudio } from '../world/studio.ts'
import { createFollowCamera } from './camera.ts'
import { movePlayer, type Box } from './controller.ts'
import { entry, type Destination } from './travel.ts'
import { createVisitor } from './visitor.ts'

// Keep a continuous sliding edge along the deepest trim on each wall.
function windowReveals(w: number): Box[] {
  return [
    { minX:-w, maxX:w, minZ:-4.5, maxZ:-4.13 },
    { minX:-w, maxX:.2-w, minZ:-4.5, maxZ:4.5 },
    { minX:w-.2, maxX:w, minZ:-4.5, maxZ:4.5 },
  ]
}

function contactShadow() {
  const rgba = new Uint8Array(64*64*4)
  for (let y=0; y<64; y++) for (let x=0; x<64; x++) {
    const radius = Math.hypot(x-31.5, y-31.5) / 32
    rgba[4*(y*64+x)+3] = 88 * Math.max(0, 1-radius*radius)**3
  }
  const map = new DataTexture(rgba,64,64)
  map.magFilter = map.minFilter = LinearFilter
  map.needsUpdate = true
  const shadow = new Mesh(new PlaneGeometry(1.25,.93),
    new MeshBasicMaterial({map, transparent:true, depthWrite:false}))
  shadow.rotation.x = -Math.PI/2
  shadow.position.y = .004
  return shadow
}

export function createWalk(studio: ReturnType<typeof createStudio>, rooms: readonly Layout[] = [], look?: Look) {
  const {scene,camera,updateCutaway} = studio
  const rig = createVisitor(look)
  const {root} = rig
  let animate = rig.animate
  function dress(next:Look) {
    const replacement = createVisitor(next)
    root.remove(shadow)
    disposeModels(root)
    root.clear().add(...replacement.root.children.slice(),shadow)
    animate = replacement.animate
    pose(0,0,false)
  }
  root.position.set(entry.x,0,entry.z)
  const shadow = contactShadow()
  root.add(shadow)

  // Reuse the two meshes across room changes. Only the floor plan changes.
  const halfWidth = studio.layout?.halfWidth ?? 6
  let bumps = createBumps(studio.layout?.obstacles ?? [],halfWidth)
  const axis = new Vector3()
  const toys = studio.layout ? bumps.balls.map(({radius,x,z},i) => {
    const toy = createBall(radius,i)
    toy.root.name = 'Play ball'
    toy.sphere.name = 'Rolling panels'
    toy.root.position.set(x,0,z)
    scene.add(toy.root)
    return toy
  }) : []
  function syncBalls(reset=false) {
    for (let i=0;i<toys.length;i++) {
      const {root:base,sphere} = toys[i]!
      const {x,z,radius} = bumps.balls[i]!
      const dx = x-base.position.x, dz = z-base.position.z
      if (reset) sphere.quaternion.identity()
      else if (dx || dz) sphere.rotateOnWorldAxis(axis.set(dz,0,-dx).normalize(),Math.hypot(dx,dz)/radius)
      base.position.set(x,0,z)
    }
  }

  // Only the joints leave the ground. Collision, camera and contact shadow stay put.
  const impact = .42, recovery = .34, settled = impact + recovery
  let landing: number | undefined
  function startLanding() {
    landing ??= 0
  }
  function pose(dt: number, distance: number, reduced: boolean) {
    let height = 0, dip = 0
    if (landing !== undefined && landing < settled) {
      landing = reduced ? settled : landing + dt
      studio.placeFurniture(Math.min(1,landing / settled))
      height = .88 * Math.max(0, 1 - (landing / impact) ** 2)
      // Quick compression at contact, then a slower ease back to standing.
      const t = Math.max(0, Math.min(1, (landing - impact) / recovery))
      dip = .9 * t * (1 - t) ** 3
      shadow.material.opacity = 1 - .8 * height
      for (let i=0;i<toys.length;i++) {
        toys[i]!.sphere.position.y = bumps.balls[i]!.radius + .68*height + dip
      }
    }
    animate(dt, distance, reduced, height, dip)
  }
  scene.add(root)
  const walls = windowReveals(halfWidth)
  let obstacles = [...walls, ...(studio.layout?.obstacles ?? [])]
  let follow = createFollowCamera(camera, root.position, halfWidth)

  function arrive(index: number, side: number, target = entry) {
    const next = rooms[index]
    if (!next) return
    if (landing !== undefined && landing < settled) pose(0,0,true)
    if (next !== studio.layout) {
      studio.setRoom(next)
      obstacles = [...walls, ...next.obstacles]
      bumps = createBumps(next.obstacles,halfWidth)
    } else {
      bumps.reset()
    }
    syncBalls(true)
    if (side) {
      // Keep walking in the same direction from just inside the opposite door.
      root.position.set(-side*4.45,0,doorZ)
    } else {
      root.position.set(target.x,0,target.z)
      root.rotation.y = target.yaw
      follow = createFollowCamera(camera,root.position,halfWidth)
      follow.turn(target.yaw,0,0,true)
    }
    follow.update(root.position,0,true,!next.previous,rooms.length>1)
    updateCutaway(camera.position,root.position)
  }
  function visit(index: number, side = 0) {
    if (rooms[index] !== studio.layout) arrive(index,side)
  }
  function travel(destination: Destination) {
    arrive(destination.room,0,destination)
  }
  function step(dt: number, right: number, forward: number, turn: number, tilt: number, reduced: boolean) {
    follow.turn(turn, tilt, dt, reduced)
    const next = movePlayer(root.position, right, forward, follow.yaw, dt, obstacles, halfWidth)
    const dx = next.x - root.position.x, dz = next.z - root.position.z
    const distance = Math.hypot(dx,dz)
    if (distance > 1e-8) {
      const angle = Math.atan2(-dx, -dz) - root.rotation.y
      const shortest = Math.atan2(Math.sin(angle), Math.cos(angle))
      root.rotation.y += shortest * (reduced ? 1 : 1 - Math.exp(-20*dt))
    }
    if (toys.length && (reduced || landing === undefined || landing >= impact)) {
      bumps.step(root.position,next,dt,reduced)
      syncBalls()
    }
    root.position.set(next.x,0,next.z)
    pose(dt, distance, reduced)
    const room = studio.layout
    if (room && rooms.length > 1) {
      const side = doorSide(next,room)
      if (side && distance > 0) return visit(room.index+side,side)
    }
    follow.update(root.position, dt, reduced, !room?.previous, rooms.length>1)
    updateCutaway(camera.position,root.position,reduced ? 0 : dt)
  }
  return {root, step, visit, travel, dress, startLanding,
    get placing() { return landing !== undefined && landing < settled }
  }
}
