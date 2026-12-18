import {
  CircleGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, SphereGeometry,
} from 'three'

export function createBall(radius:number, index:number) {
  const root = new Group()
  const sphere = new Group()
  sphere.position.y = radius
  root.add(sphere)

  // Six fabric panels with shaded seams and a circular patch at each pole.
  // Split triangle vertices so panels can meet sharply in a single draw.
  const shell = new SphereGeometry(radius,24,12).toNonIndexed()
  const uv = shell.getAttribute('uv')
  const cream = new Color(0xffedce)
  const felt = new Color(index ? 0x65917c : 0xd47750)
  const trim = new Color(index ? 0x436853 : 0x98462d)
  const colors = new Float32BufferAttribute(new Float32Array(uv.count*3),3)
  for (let i=0; i<uv.count; i+=3) {
    const u = (uv.getX(i)+uv.getX(i+1)+uv.getX(i+2))/3
    const v = (uv.getY(i)+uv.getY(i+1)+uv.getY(i+2))/3
    const panel = Math.floor(u*6)
    const color = Math.abs(v-.5) > 5/12 ? trim : panel%2 ? cream : felt
    for (let j=i; j<i+3; j++) {
      const shade = Math.round(uv.getX(j)*24)%4 === 0 ? .75 : 1
      colors.setXYZ(j,color.r*shade,color.g*shade,color.b*shade)
    }
  }
  shell.setAttribute('color',colors)
  const ball = new Mesh(shell,new MeshLambertMaterial({vertexColors:true}))
  ball.rotation.set(.45,.25,index ? -.75 : .57)
  ball.castShadow = ball.receiveShadow = true
  sphere.add(ball)

  // Keep the soft contact patch horizontal while the shell rolls.
  const disc = new CircleGeometry(radius*1.35,20).rotateX(-Math.PI/2)
  const fade = new Float32BufferAttribute(new Float32Array(disc.getAttribute('position').count*4),4)
  for (let i=0; i<fade.count; i++) fade.setXYZW(i,1,1,1,i===0 ? .47 : 0)
  disc.setAttribute('color',fade)
  const shadow = new Mesh(disc,new MeshBasicMaterial({
    color:0x442d1e, vertexColors:true, transparent:true, depthWrite:false,
  }))
  shadow.position.y = .005
  root.add(shadow)
  return {root,sphere}
}
