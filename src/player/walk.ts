import { MathUtils, Vector3, DataTexture, LinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import { trophyId, golfId, bowlingId, cinemaId, arcadeId, workshopId, cafeId, courtId, danceCopy, partyId } from '../data/content.ts'
import { createBall } from '../world/ball.ts'
import { nearBench, seatHeight, standSpot, type Bench } from './seating.ts'
import { guestLanding } from './guestSpace.ts'
import type { Player } from './presence.ts'
import type { Position } from './collision.ts'
import { createBumps } from './bumps.ts'
import { connectingRoom, createTrophyLayout, createGolfLayout, createBowlingLayout, createCinemaLayout, createArcadeLayout, createWorkshopLayout, createCafeLayout, createCourtLayout, createPartyLayout, doorSide, doorZ, type Layout } from '../world/layout.ts'
import type { Look } from './look.ts'
import { disposeModels, type createStudio } from '../world/studio.ts'
import { createFollowCamera } from './camera.ts'
import { movePlayer, type Box } from './controller.ts'
import { entry, golfEntry, type Destination } from './travel.ts'
import { createVisitor } from './visitor.ts'

// Keep a continuous sliding edge along the deepest trim on each wall.
function windowReveals(w: number): Box[] {
  return [
    { minX:-w, maxX:w, minZ:-4.5, maxZ:-4.13 },
    { minX:-w, maxX:.2-w, minZ:-4.5, maxZ:4.5 },
    { minX:w-.2, maxX:w, minZ:-4.5, maxZ:4.5 },
  ]
}

export function contactShadow() {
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
  let halfWidth = studio.layout?.halfWidth ?? 6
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
  let move=0, facing=0
  function dance(id:number) {
    if (seat || !Number.isInteger(id) || id<0 || id>danceCopy.moves.length) return
    move=id
    // Face the viewer once. Visitors can still orbit freely during the dance.
    facing=follow.yaw+Math.PI
  }
  let sitting = 0
  let seat: {
    bench:Bench, start:Position, yaw:number, orbit:number, elapsed:number, leaving:boolean
  } | undefined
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
    shadow.visible = sitting < .5
    animate(dt, distance, reduced, height, dip, sitting, move, seatHeight(studio.layout?.index))
  }
  scene.add(root)
  let obstacles = [...(studio.layout?.golf?[]:windowReveals(halfWidth)), ...(studio.layout?.obstacles ?? [])]
  let follow = createFollowCamera(camera, root.position, halfWidth)
  let guests:readonly Player[]=[]
  function setGuests(self:Player|undefined,others:readonly Player[]) {
    guests=self ? others : []
  }

  const balls=()=>(studio.layout?.index??0)>=partyId ? [] : bumps.balls
  function exitSpot(room:Layout,bench:Bench) {
    const bodies=guests.filter(p=>p.room===room.index).map(({x,z})=>({x,z,radius:.41}))
    // During the transition the seat claim is only valid near its bench.
    // If the whole front row is occupied, step farther out after releasing it.
    return standSpot(room,bench,[...balls(),...bodies]) ?? standSpot(room,bench,balls())
  }

  function toggleSeat() {
    const room = studio.layout
    if (!room || seat?.leaving) return
    if (seat) {
      const exit = exitSpot(room,seat.bench)
      if (!exit) return
      if (sitting === 1) seat.start = exit
      seat.leaving = true
      seat.orbit = 0
      return
    }
    const bench = nearBench(room,root.position)
    if (!bench || !standSpot(room,bench,balls())) return
    const {x,z} = root.position
    // Reveal the seated pose from the rug, taking the short arc. Keep a front view if already there.
    const angle = (room.cinema ? Math.atan2(bench.x,bench.z-.24+3.86) : -Math.sign(bench.x)*2.58) - follow.yaw
    const orbit = !room.cinema && Math.cos(follow.yaw)<-.65 ? 0 : Math.atan2(Math.sin(angle),Math.cos(angle))
    const yaw = Math.atan2(Math.sin(root.rotation.y),Math.cos(root.rotation.y))
    move=0
    seat = {bench,start:{x,z},yaw,orbit,elapsed:0,leaving:false}
  }

  function arrive(index: number, side: number, target = index===golfId ? golfEntry : entry) {
    const next = index===trophyId ? createTrophyLayout(rooms.length) : index===golfId ? createGolfLayout(rooms.length) : index===bowlingId ? createBowlingLayout(rooms.length) : index===cinemaId ? createCinemaLayout(rooms.length) : index===arcadeId ? createArcadeLayout(rooms.length) : index===workshopId ? createWorkshopLayout(rooms.length) : index===cafeId ? createCafeLayout(rooms.length) : index===courtId ? createCourtLayout(rooms.length) : index===partyId ? createPartyLayout(rooms.length) : rooms[index]
    if (!next) return
    move=0
    if (seat) {
      seat = undefined
      sitting = 0
      pose(0,0,true)
    }
    if (landing !== undefined && landing < settled) pose(0,0,true)
    if (next !== studio.layout) {
      studio.setRoom(next)
      if (halfWidth!==next.halfWidth) {
        halfWidth=next.halfWidth
        const yaw=follow.yaw
        follow=createFollowCamera(camera,root.position,halfWidth)
        follow.turn(yaw,0,0,true)
      }
      obstacles = [...(next.golf?[]:windowReveals(halfWidth)), ...next.obstacles]
      bumps = createBumps(next.obstacles,halfWidth)
    } else {
      bumps.reset()
    }
    syncBalls(true)
    for (const toy of toys) toy.root.visible=next.index<partyId
    const landingPoint=guestLanding(side?{x:-side*(halfWidth-1.55),z:doorZ}:target,guests,next,next.index>=partyId?[]:bumps.balls)
    root.position.set(landingPoint.x,0,landingPoint.z)
    // Keep the same heading when walking through a door.
    if (!side) {
      root.rotation.y = target.yaw
      follow = createFollowCamera(camera,root.position,halfWidth)
      follow.turn(target.yaw,0,0,true)
    }
    follow.update(root.position,0,true,next.index===0,rooms.length>1)
    updateCutaway(camera.position,root.position)
  }
  function faceBasket(reduced:boolean) {
    const target=Math.atan2(root.position.x,root.position.z+2.95)
    follow.aim(target,reduced)
    root.rotation.y=target
  }
  function visit(index: number, side = 0) {
    if (rooms[index] !== studio.layout) arrive(index,side)
  }
  function travel(destination: Destination) {
    arrive(destination.room,0,destination)
  }
  function step(dt: number, right: number, forward: number, turn: number, tilt: number, reduced: boolean) {
    const room = studio.layout
    if (seat && room) {
      if (right || forward) toggleSeat()
      if (turn || tilt) seat.orbit = 0
      const previous = seat.elapsed
      const rate = seat.leaving ? -1/.38 : 1/.85
      seat.elapsed = reduced ? Number(!seat.leaving) : MathUtils.clamp(previous + dt*rate,0,1)
      const orbit = seat.orbit * (MathUtils.smoothstep(seat.elapsed,0,1) - MathUtils.smoothstep(previous,0,1))
      follow.turn(turn+orbit,tilt,dt,reduced)
      sitting = MathUtils.smoothstep(seat.elapsed,0,1)
      const {bench,start,yaw} = seat
      root.position.set(MathUtils.lerp(start.x,bench.x,sitting),0,
        MathUtils.lerp(start.z,bench.z-.24,sitting*sitting))
      root.rotation.y = yaw*(1-MathUtils.smoothstep(sitting,0,.72))
      // Transition movement is cosmetic. Never kick a ball from the cushion.
      if(!room.party && !room.cafe && !room.cinema) {
        bumps.step(root.position,root.position,dt,reduced)
        syncBalls()
      }
      if (seat.leaving && sitting === 0) {
        // A visitor or a rolling ball may have reached the exit while standing up.
        if (guests.some(g=>g.room===room.index && Math.hypot(g.x-start.x,g.z-start.z)<.8) ||
            balls().some(ball=>Math.hypot(ball.x-start.x,ball.z-start.z)<.39+ball.radius)) {
          const exit = exitSpot(room,bench)
          if (exit) {
            const spot=guestLanding(exit,guests,room,balls())
            root.position.set(spot.x,0,spot.z)
          }
        }
        seat = undefined
      }
      pose(dt,0,reduced)
      follow.update(root.position,dt,reduced,false,rooms.length>1)
      updateCutaway(camera.position,root.position,reduced ? 0 : dt)
      return
    }
    if (right || forward) move=0
    if (move) {
      const angle=facing-root.rotation.y
      root.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(reduced?1:1-Math.exp(-10*dt))
    }
    follow.turn(turn, tilt, dt, reduced)
    const next = movePlayer(root.position, right, forward, follow.yaw, dt, obstacles, halfWidth, studio.gate, studio.layout?.halfDepth)
    const dx = next.x - root.position.x, dz = next.z - root.position.z
    const distance = Math.hypot(dx,dz)
    if (distance > 1e-8 && (right || forward)) {
      const angle = Math.atan2(-dx, -dz) - root.rotation.y
      const shortest = Math.atan2(Math.sin(angle), Math.cos(angle))
      root.rotation.y += shortest * (reduced ? 1 : 1 - Math.exp(-20*dt))
    }
    if ((room?.index??0)<partyId && toys.length && (reduced || landing === undefined || landing >= impact)) {
      bumps.step(root.position,next,dt,reduced)
      syncBalls()
    }
    root.position.set(next.x,0,next.z)
    pose(dt, distance, reduced)
    if (room && rooms.length > 1 && (right || forward)) {
      const side = doorSide(next,room)
      if (side && distance > 0) return visit(connectingRoom(room,side),side)
    }
    follow.update(root.position, dt, reduced, !room?.index, rooms.length>1)
    updateCutaway(camera.position,root.position,reduced ? 0 : dt)
  }
  return {root, faceBasket, step, visit, travel, dance, get move(){return move}, dress, startLanding, toggleSeat, setGuests,
    get kicking() {
      return (studio.layout?.index??0)<partyId && bumps.balls.some(b=>Math.hypot(b.vx,b.vz)>.18 &&
        Math.hypot(b.x-root.position.x,b.z-root.position.z)<b.radius+.54)
    },
    get seatSide() { return seat?.bench.seat ?? 0 },
    get seatAction(): 'sit'|'stand'|undefined {
      if (seat) return seat.leaving ? undefined : 'stand'
      const room = studio.layout
      if (room && nearBench(room,root.position)) return 'sit'
    },
    get placing() { return landing !== undefined && landing < settled }
  }
}
