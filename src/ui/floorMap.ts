import { golfTees } from '../player/arcade.ts'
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
  const map = svg('svg',{'aria-hidden':'true','text-anchor':'middle','font-weight':720})
  const walls = svg('path',{fill:'none',stroke:'var(--plan-wall)','stroke-width':2})
  const furnishings = svg('g',{fill:'var(--plan-fixture)',color:'var(--plan-ink)'})
  const visitor = svg('path',{d:'M0 -8L6 6 0 3 -6 6Z',fill:'#18462f',stroke:'#fff','stroke-width':1.8})
  const halo = svg('circle',{r:10,fill:'var(--plan-accent)',opacity:.23})
  map.append(furnishings,walls,halo,visitor)
  let room: Layout | undefined
  let selected: string | undefined
  const symbols:{id:string,symbol:SVGRectElement,group:SVGGElement}[]=[]
  let x=NaN,z=NaN,heading=NaN,location=''

  function station(id:string, position:Position, width:number, depth:number, yaw=0) {
    const group=svg('g',{transform:'translate('+10*position.x+' '+10*position.z+')'})
    const symbol=svg('rect',{x:-width/2,y:-depth/2,width,height:depth,rx:3})
    // Align the desk to the room while keeping the glyph upright.
    if(yaw) symbol.setAttribute('transform','rotate('+(-yaw*180/Math.PI)+')')
    if(id){
      symbol.dataset.station=id
      symbols.push({id,symbol,group})
    }
    group.append(symbol)
    furnishings.append(group)
    return group
  }
  function icon(d:string) {
    return svg('path',{d,fill:'none',stroke:'currentColor','stroke-width':1.15})
  }
  function exit(side:number,w:number) {
    const arrow=svg('path',{d:'M-2 -4L2 0 -2 4',transform:'translate('+side*(w+4)+' 8.5) scale('+side+' 1)',
      fill:'none',stroke:'var(--plan-accent)','stroke-width':2})
    arrow.dataset.exit=side<0?'west':'east'
    furnishings.append(arrow)
  }
  function draw(layout:Layout) {
    const {halfWidth,party,previous,partyDoor,next,index}=layout
    const w=10*halfWidth
    if(layout.golf){
      map.setAttribute('viewBox','-162 -122 324 244')
      walls.setAttribute('d','M150 0V-110H-150V0M-150 17V110H150V17')
      furnishings.replaceChildren(svg('rect',{x:-150,y:-110,width:300,height:220,fill:'var(--plan-floor)'}))
      for(const [i,p] of golfTees.entries()){
        const label=svg('text',{y:6,'font-size':18,fill:'currentColor'})
        label.textContent=String(i+1)
        station('golf',{x:p.x,z:p.z-4.45},55,68).append(label)
      }
      exit(-1,w)
      exit(1,w)
      return
    }
    map.setAttribute('viewBox',(-w-10)+' -50 '+(2*w+20)+(index===0?' 134':' 100'))
    walls.setAttribute('d','M-10 45H-'+w+'V17'+(previous || partyDoor?'M-'+w+' 0':'V0')+
      'V-45H'+w+'V0'+(next?'M'+w+' 17':'V17')+'V45H'+(index?'-10':'10'))

    const rug=svg('rect',{x:party?-54:-32,y:party?-23:-21,width:party?108:64,height:46,
      rx:5,fill:'var(--plan-rug)',stroke:'var(--plan-wall)','stroke-opacity':.36})
    const north=svg('text',{x:w-9,y:-29,'font-size':8})
    north.textContent=travelCopy.north
    furnishings.replaceChildren(svg('rect',{x:-w,y:-45,width:2*w,height:90,fill:'var(--plan-floor)'}),...(layout.court || layout.bowling || layout.cinema || layout.cafe?[]:[rug]),
      north,svg('path',{d:'M0 -42L3 -35 0 -36.6 -3 -35Z',transform:'translate('+(w-9)+' 0)'}))
    if(previous || partyDoor) exit(-1,w)
    if(next) exit(1,w)
    for(const c of layout.cases)station('trophy',c,c.width*10,12)
    for(const desk of layout.desks) {
      const label=svg('text',{y:3,'font-size':8.5,fill:'currentColor'})
      label.textContent=String(desk.number).padStart(2,'0')
      station(desk.project.id,desk,desk.width*9,12).append(label)
    }
    if(index===0) {
      furnishings.append(svg('path',{d:'M-10 45H-33V76H33V45H10',fill:'var(--plan-rug)',
        stroke:'var(--plan-wall)','stroke-width':2}))
      station('entry',layout.easel,13,5)
      station('about',layout.about,18,13,layout.about.yaw)
        .append(icon('M-4 4Q-3 -1 0 0Q3 -1 4 4M-2 -2.7a2 2 0 1 1 4 0a2 2 0 1 1 -4 0'))
      const {x,z,yaw}=layout.timeline
      station('experience',{x:x+.36,z:z-.62},13,12,yaw)
        .append(icon('M-4 -2H4V3H-4ZM-2 -2V-4H2V-2M-4 0H4'))
      station('contact',{x:x-.36,z:z+.62},13,12,yaw)
        .append(icon('M-4 -3H4V3H-4ZM-4 -3L0 .5 4 -3'))
    }
    if(layout.counter && layout.heart) {
      station('lounge',layout.counter,16,11)
        .append(icon('M-5 0Q0 -6 5 0Q0 6 -5 0M-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0'))
      station('',layout.heart,13,11)
        .append(svg('path',{d:'M0 4C-9 -2 -3 -6 0 -3C3 -6 9 -2 0 4Z',fill:'currentColor'}))
    }
    if(layout.bowling){
      station('bowling',{x:0,z:-1.5},32,57).append(icon('M-5 -15H5M-3 -11H3M0 -7V-6M0 10a4 4 0 1 0 .1 0'))
      for(const x of [-3.55,3.55])station('',{x,z:-2.95},19,12)
    }
    if(layout.cinema)station('cinema',{x:0,z:-3.75},82,12).append(icon('M-3 -4L4 0L-3 4Z'))
    if(layout.arcade){
      for(const x of [-3.4,0,3.4])
        station('arcade',{x,z:-2.95},19,15).append(icon('M-5 -4H5V2H-5ZM-3 5H3M0 2V5'))
      for(const x of [-4.35,4.35])station('',{x,z:3.22},18,14)
    }
    if(layout.workshop){
      station('workshop',{x:0,z:-3.65},46,12).append(icon('M-5 2L0 -3L2 -1L-3 4H-5ZM-2 4H6'))
      for(const side of [-1,1]){
        station('',{x:side*4.08,z:-2.85},27,16)
        station('',{x:side*4.36,z:3.22},18,14)
      }
    }
    if(layout.cafe){
      station('cafe',{x:-3.15,z:-2.75},37,17).append(icon('M-5 -3H3V1Q3 5 -1 5T-5 1ZM3 -2H5Q8 1 3 2M-3 -5V-6M0 -5V-6'))
      furnishings.append(svg('circle',{cx:34,cy:-28,r:13,fill:'var(--plan-fixture)'}))
      for(const cx of [-27,27])furnishings.append(svg('circle',{cx,cy:34,r:4,fill:'var(--plan-accent)'}))
    }
    if(layout.court) {
      furnishings.append(svg('path',{d:'M-45 -42V-25A45 45 0 0 0 45 -25V-42M-16 -43V0H16V-43',fill:'none',stroke:'var(--plan-wall)','stroke-width':1.5}))
      station('court',{x:0,z:-3.5},20,7)
      for(const [x,y] of [[0,17],[-35,1],[35,1]] as const) furnishings.append(svg('circle',{cx:x,cy:y,r:3,fill:'var(--plan-accent)'}))
    }
    if(party) {
      // Group four tiles per block so the pattern survives at HUD scale.
      furnishings.append(svg('path',{d:'M-37.5 -15h75M-52.5 0h105M-37.5 15h75',stroke:'var(--plan-wall)',
        'stroke-dasharray':'15 15','stroke-linecap':'butt','stroke-width':15,opacity:.3}))
      station('party',{x:0,z:-3.5},84,14)
        .append(icon('M-3 3V-3L4 -4V2M-3 3a2 1.5 0 1 0 -4 0a2 1.5 0 1 0 4 0M4 2a2 1.5 0 1 0 -4 0a2 1.5 0 1 0 4 0'))
      for(const x of [-30,30]) furnishings.append(svg('circle',{cx:x,cy:-35,r:4,fill:'var(--paper)'}))
    }
    for(const seat of layout.benches) {
      const w=seat.width*4.5
      station('',seat,w*2,8).append(icon('M'+(2-w)+' 1.5H'+(w-2)))
    }
  }
  function update(layout:Layout, position:Position, yaw:number, current?:string) {
    const changed = room!==layout
    if (changed) {
      room = layout
      symbols.length = 0
      selected = undefined
      draw(room)
    }
    if (selected!==current) {
      for (const {id,symbol,group} of symbols) {
        if (id===current) {
          symbol.setAttribute('fill','#3c744d')
          group.setAttribute('color','#fff')
        } else if (id===selected) {
          symbol.removeAttribute('fill')
          group.removeAttribute('color')
        }
      }
      selected = current
    }
    const angle = Math.round(-yaw*180/Math.PI)
    if (!changed && x===position.x && z===position.z && angle===heading) return
    x=position.x
    z=position.z
    const next = 'translate('+(x*10).toFixed(1)+' '+(z*10).toFixed(1)+')'
    if (location!==next) {
      halo.setAttribute('transform',next)
      location=next
    } else if (!changed && angle===heading) return
    heading=angle
    visitor.setAttribute('transform',location+' rotate('+angle+')'+(layout.golf?' scale(1.7)':''))
  }
  return {map,update}
}
