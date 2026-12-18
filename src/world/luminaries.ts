import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial } from 'three'

// Draw the translucent halo first and the opaque relief last, in one indexed mesh.
function luminary(name:'Sun'|'Moon') {
  const positions:number[] = [], colors:number[] = [], faces:number[] = []
  const tint = new Color()
  function point(x:number,y:number,z:number,color:number,alpha=1) {
    const index = positions.length / 3
    positions.push(x,y,z)
    tint.setHex(color)
    colors.push(tint.r,tint.g,tint.b,alpha)
    return index
  }
  const turn = 2*Math.PI
  const steps = 36
  function disc(center:number,rings:[radius:number,z:number,color:number,alpha:number][]) {
    let previous = center
    for (const [radius,z,color,alpha] of rings) {
      const start = positions.length/3
      for (let i=0; i<steps; i++) {
        const angle = turn*i/steps
        point(radius*Math.cos(angle),radius*Math.sin(angle),z,color,alpha)
        const next = (i+1)%steps
        if (previous===center) faces.push(center,start+i,start+next)
        else {
          faces.push(previous+i,start+i,start+next, previous+i,start+next,previous+next)
        }
      }
      previous = start
    }
  }

  const glow = name==='Sun' ? 0xffbd4c : 0xfff3c9
  disc(point(0,0,0,glow,.14),[[.84,0,glow,.19],[1.1,0,glow,.075],[1.55,0,glow,0]])
  if (name==='Sun') {
    disc(point(0,0,.18,0xfff5bb),[[.54,.11,0xffcd54,1],[.67,.02,0xf6a432,1]])
    for (let i=0; i<12; i++) {
      const angle = turn*i/12
      const x = Math.cos(angle), y = Math.sin(angle)
      const a = point(.76*x+.088*y,.76*y-.088*x,.03,0xef9829)
      const b = point(x,y,.02,0xffbe3b)
      const c = point(.76*x-.088*y,.76*y+.088*x,.03,0xef9829)
      faces.push(a,b,c)
    }
  } else {
    // The two offset unit circles meet at the tips of the crescent.
    const offset = .66
    const halfArc = Math.acos(-offset/2)
    for (let i=0; i<=steps; i++) {
      const t = 2*i/steps-1
      const outer = Math.PI + halfArc*t
      const inner = Math.PI + (Math.PI-halfArc)*t
      const x = Math.cos(outer), y = Math.sin(outer)
      const u = offset+Math.cos(inner), v = Math.sin(inner)
      const a = point(x,y,.02,0xfff7dd)
      point((x+u)/2,(y+v)/2,.02+(u-x)*.18,0xffefc0)
      point(u,v,.02,0xffdf97)
      if (!i) continue
      for (const j of [a,a+1]) {
        if (i>1) faces.push(j-3,j,j-2)
        if (i<steps) faces.push(j-2,j,j+1)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new Float32BufferAttribute(colors,4))
  geometry.setIndex(faces)
  if (name==='Moon') geometry.rotateZ(.56)
  const mesh = new Mesh(geometry,new MeshBasicMaterial({
    fog:false, vertexColors:true, transparent:true, depthWrite:false,
  }))
  mesh.name = name
  return mesh
}

export function createLuminaries() {
  return {sun:luminary('Sun'), moon:luminary('Moon')}
}
