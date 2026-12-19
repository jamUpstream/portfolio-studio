import { travelCopy } from '../data/content.ts'
import type { Position } from '../player/collision.ts'
import type { Layout } from '../world/layout.ts'

function svg<K extends keyof SVGElementTagNameMap>(name:K, attrs:Record<string,string|number>) {
  const el = document.createElementNS('http://www.w3.org/2000/svg',name)
  for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,String(value))
  return el
}

// North is −Z. Draw the room in metres at ten SVG units per metre.
export function floorMap() {
  const map = svg('svg',{'aria-hidden':'true'})
  const walls = svg('path',{fill:'none',stroke:'#858e80','stroke-width':1.6})
  const rug = svg('rect',{rx:4,fill:'#d9e4d7'})
  const compass = svg('g',{})
  const north = svg('text',{x:72,y:-24,'text-anchor':'middle','font-size':10,'font-weight':650})
  north.textContent = travelCopy.north
  const pointer = svg('path',{d:'M72 -47l4 10-4-2-4 2zM72 -47v12',fill:'#415343',stroke:'#415343'})
  const furnishings = svg('g',{fill:'#777c72'})
  const visitor = svg('path',{d:'M0 -8L6 6 0 3 -6 6Z',stroke:'#fff','stroke-width':1.6,fill:'#202820','stroke-linejoin':'round'})
  compass.append(north,pointer)
  map.append(rug,walls,compass,furnishings,visitor)
  let room: Layout | undefined
  let selected: string | undefined
  let pose = ''
  function mark(id:string, position:Position, width:number, depth=10,yaw=0) {
    const symbol = svg('rect',{x:10*position.x-width/2,y:10*position.z-depth/2,width,height:depth,rx:2})
    if(yaw) symbol.setAttribute('transform','rotate('+(-yaw*180/Math.PI)+' '+10*position.x+' '+10*position.z+')')
    if (id) symbol.dataset.station = id
    if (id && id===selected) {
      symbol.setAttribute('fill','#3c744d')
      symbol.setAttribute('stroke','#24472f')
    }
    furnishings.append(symbol)
  }
  function update(layout:Layout, position:Position, yaw:number, current?:string) {
    if (room!==layout || selected!==current) {
      room = layout
      selected = current
      const w = 10*room.halfWidth
      map.setAttribute('viewBox',(-w-8)+' -52 '+(2*w+30)+' 104')
      compass.setAttribute('transform','translate('+(w-60)+' 0)')
      rug.setAttribute('x',room.party?'-54':'-34')
      rug.setAttribute('y',room.party?'-24':'-21')
      rug.setAttribute('width',room.party?'108':'68')
      rug.setAttribute('height',room.party?'48':'52')
      walls.setAttribute('d','M-10 45H-'+w+'V17'+(room.previous || room.partyDoor?'M-'+w+' 0':'V0')+
        'V-45H'+w+'V0'+(room.next?'M'+w+' 17':'V17')+'V45H'+(room.index?'-10':'10'))
      furnishings.replaceChildren()
      if (room.party) mark('party',{x:0,z:-3.5},84,16)
      for (const desk of room.desks) mark(desk.project.id,desk,desk.width*9)
      if (!room.index) {
        mark('entry',room.easel,14,5)
        mark('about',room.about,19,10,room.about.yaw)
        mark('experience',room.timeline,19,7,room.timeline.yaw)
        mark('contact',{x:room.timeline.x-.63,z:room.timeline.z+.58},11,6,room.timeline.yaw)
      }
      if (room.counter && room.heart) {
        mark('lounge',room.counter,13,6)
        mark('',room.heart,7,5)
      }
      for (const seat of room.benches) mark('',seat,seat.width*9,8)
    }
    const transform = 'translate('+(position.x*10).toFixed(1)+' '+(position.z*10).toFixed(1)+') rotate('+Math.round(-yaw*180/Math.PI)+')'
    if (transform!==pose) {
      visitor.setAttribute('transform',transform)
      pose = transform
    }
  }
  return {map,update}
}
