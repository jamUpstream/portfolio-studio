import type { Box, Position } from './collision.ts'

type Ball = Position & {radius:number, mass:number, vx:number, vz:number}

// Resolve the normal component only, so a glancing hit rolls along the edge.
function rebound(ball:Ball, nx:number, nz:number, depth:number) {
  ball.x += depth*nx
  ball.z += depth*nz
  const speed = Math.min(0,ball.vx*nx+ball.vz*nz)
  ball.vx -= 1.35*speed*nx
  ball.vz -= 1.35*speed*nz
}

function collide(a:Ball,b:Ball) {
  const dx = b.x-a.x, dz = b.z-a.z
  const distance = Math.hypot(dx,dz)
  const depth = a.radius+b.radius-distance
  if (depth<=0 || !distance) return
  const nx = dx/distance, nz = dz/distance
  const impulse = 1.55*Math.max(0,(a.vx-b.vx)*nx+(a.vz-b.vz)*nz)
  const weight = b.mass/(a.mass+b.mass)
  a.x -= weight*depth*nx
  a.z -= weight*depth*nz
  a.vx -= weight*impulse*nx
  a.vz -= weight*impulse*nz
  b.x += (1-weight)*depth*nx
  b.z += (1-weight)*depth*nz
  b.vx += (1-weight)*impulse*nx
  b.vz += (1-weight)*impulse*nz
}

export function createBumps(obstacles:readonly Box[], halfWidth:number) {
  const light = {x:.72,z:1.15,radius:.16,mass:1,vx:0,vz:0}
  const heavy = {x:-.94,z:-.38,radius:.21,mass:2,vx:0,vz:0}
  const balls:[Ball,Ball] = [{...light},{...heavy}]
  const limitX = Math.min(3.85,halfWidth-.6) // leave the door landings free
  function reset() {
    Object.assign(balls[0],light)
    Object.assign(balls[1],heavy)
  }

  function constrain(ball:Ball,prevX:number,prevZ:number) {
    const {x,z} = ball
    for (const box of obstacles) {
      const dx = ball.x-Math.max(box.minX,Math.min(box.maxX,ball.x))
      const dz = ball.z-Math.max(box.minZ,Math.min(box.maxZ,ball.z))
      if (dx*dx+dz*dz>=ball.radius*ball.radius) continue
      const distance = Math.hypot(dx,dz)
      if (distance>0) rebound(ball,dx/distance,dz/distance,ball.radius-distance)
    }
    if (Math.abs(ball.x)>limitX) rebound(ball,-Math.sign(ball.x),0,Math.abs(ball.x)-limitX)
    if (Math.abs(ball.z)>3.85) rebound(ball,0,-Math.sign(ball.z),Math.abs(ball.z)-3.85)
    // A second contact can push the ball back into an earlier obstacle.
    if ((x!==ball.x || z!==ball.z) && obstacles.some(box=>Math.hypot(
      ball.x-Math.max(box.minX,Math.min(box.maxX,ball.x)),
      ball.z-Math.max(box.minZ,Math.min(box.maxZ,ball.z)),
    )<ball.radius-1e-9)) {
      ball.x=prevX
      ball.z=prevZ
      ball.vx=ball.vz=0
    }
  }

  function step(from:Position,to:Position,dt:number,reduced:boolean) {
    if (dt<=0) return
    const dx = to.x-from.x, dz = to.z-from.z
    if (!dx && !dz && balls.every(b=>!b.vx && !b.vz)) return
    // Keep travel per substep shorter than the smallest radius, even on slow frames.
    const count = Math.ceil(dt*120)
    const h = dt/count
    const [a,b] = balls
    for (let i=1;i<=count;i++) {
      const ax = a.x, az = a.z, bx = b.x, bz = b.z
      for (const ball of balls) {
        const x = ball.x-(from.x+dx*i/count), z = ball.z-(from.z+dz*i/count)
        const distance = Math.hypot(x,z)
        const depth = .39+ball.radius-distance
        if (depth>0 && distance>0) {
          const nx = x/distance, nz = z/distance
          // Actual inward movement drives the kick. A trapped ball never moves the visitor.
          const inward = Math.max(0,dx*nx+dz*nz)/dt
          const push = Math.min(depth,inward*h)
          ball.x += push*nx
          ball.z += push*nz
          if (inward>0) {
            const kick = Math.max(0,inward*(1+.4/ball.mass)-ball.vx*nx-ball.vz*nz)
            ball.vx += kick*nx
            ball.vz += kick*nz
          }
        }
        const speed = Math.hypot(ball.vx,ball.vz)
        const drag = reduced || speed<.015 ? 0 : Math.min(1,3.2/speed)*Math.exp(-(1.7+.7*ball.mass)*h)
        ball.vx *= drag
        ball.vz *= drag
        ball.x += ball.vx*h
        ball.z += ball.vz*h
      }
      collide(a,b)
      constrain(a,ax,az)
      constrain(b,bx,bz)
      // If a desk or wall prevents separation, discard just this substep.
      if (Math.hypot(a.x-b.x,a.z-b.z)<a.radius+b.radius-1e-9) {
        a.x=ax
        a.z=az
        b.x=bx
        b.z=bz
        a.vx=a.vz=b.vx=b.vz=0
      }
    }
  }
  return {balls,step,reset}
}
