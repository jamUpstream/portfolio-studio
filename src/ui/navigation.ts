import type { HeartControl } from './hearts.ts'
import type { Group } from 'three'
import { travelCopy as copy, galleryCopy, golfCopy, bowlingCopy, cinemaCopy, arcadeCopy, workshopCopy, cafeCopy, courtCopy, partyCopy, projectCopy, studioLabel, visitCopy } from '../data/content.ts'
import { destinations, type Destination } from '../player/travel.ts'
import type { Layout } from '../world/layout.ts'
import { button, element, link } from './projectPanel.ts'
import { floorMap } from './floorMap.ts'
import './navigation.css'

export function bindNavigation(controls:HTMLElement, rooms:Layout[], reset:()=>void, travel:(stop:Destination)=>void, heart:HeartControl) {
  const stops = destinations(rooms)
  const lounge = stops.find(stop=>stop.kind==='lounge')
  const home = controls.querySelector<HTMLButtonElement>('#home')!
  const trigger = controls.querySelector<HTMLButtonElement>('#travel')!
  const floor = button('',copy.map,()=>open(floor))
  floor.id = 'floor'
  floor.setAttribute('aria-haspopup','dialog')
  const {map,update:draw} = floorMap()
  // Match navigation.css. Keep tracking the current menu item while the map is hidden.
  const hiddenMap = matchMedia('(any-pointer:coarse), (max-width:760px), (max-height:620px)')
  let showMap = !hiddenMap.matches
  function visibility() { showMap = !hiddenMap.matches }
  hiddenMap.addEventListener('change',visibility)
  floor.append(map)
  const guide = element('p',copy.guide)
  controls.querySelector('#guide')!.append(guide)
  const visits=element('output',visitCopy.label+' · '+visitCopy.loading,'visually-hidden')
  visits.id='visit-total'
  visits.setAttribute('aria-live','off')
  controls.append(floor,visits)
  let menu: HTMLDialogElement | undefined
  let current: string | undefined
  let landing:{id:string,x:number,z:number}|undefined
  const labels = new Map(stops.map(stop=>[stop.id,stop.label]))

  function jump(stop:Destination) {
    menu?.close()
    reset()
    travel(stop)
  }
  function open(origin:HTMLButtonElement) {
    if (controls.hidden || menu || document.querySelector('dialog[open]')) return
    reset()
    const dialog = element('dialog')
    menu = dialog
    dialog.id = 'travel-menu'
    dialog.setAttribute('aria-labelledby','travel-title')
    const head = element('header')
    const title = element('h2',copy.title)
    title.id = 'travel-title'
    const close = button('×',projectCopy.close,()=>dialog.close(),'dismiss')
    head.append(element('span',copy.subtitle,'project-count'),title,close)
    visits.className=''
    head.append(visits)
    const list = element('div','','travel-list')
    const rows = stops.map(stop=>{
      const row = button('',stop.label,()=>jump(stop))
      row.dataset.destination = stop.id
      if (stop.id===current) row.setAttribute('aria-current','location')
      const icon = element('span',stop.number ? String(stop.number).padStart(2,'0') : '•','stop-number')
      const meta = element('small',stop.kind==='trophy' ? galleryCopy.activity : stop.kind==='golf' ? golfCopy.activity : stop.kind==='bowling' ? bowlingCopy.activity : stop.kind==='cinema' ? cinemaCopy.activity : stop.kind==='arcade' ? arcadeCopy.activity : stop.kind==='workshop' ? workshopCopy.activity : stop.kind==='cafe' ? cafeCopy.activity : stop.kind==='court' ? courtCopy.activity : stop.kind==='party' ? partyCopy.activity : studioLabel(stop.room+1))
      meta.id = 'room-'+stop.id
      // Include the desk number for projects with identical names in one room.
      if (stop.number) icon.id = 'desk-'+stop.number
      else icon.setAttribute('aria-hidden','true')
      row.setAttribute('aria-describedby',stop.number ? icon.id+' '+meta.id : meta.id)
      const arrow = element('span','→','stop-arrow')
      arrow.setAttribute('aria-hidden','true')
      row.append(icon,element('strong',stop.label),meta,arrow)
      list.append(row)
      return row
    })
    list.onkeydown = event=>{
      const i = rows.indexOf(event.target as HTMLButtonElement)
      if (i<0) return
      const next = {ArrowDown:i+1,ArrowUp:i-1,Home:0,End:rows.length-1}[event.key]
      if (next===undefined) return
      event.preventDefault()
      rows[(next+rows.length)%rows.length]!.focus()
    }
    const read = element('a',copy.read)
    read.href = '?read'
    const footer = element('footer')
    footer.append(read)
    const store = import.meta.env.VITE_ASSET_STORE_URL
    if (store) {
      const buy = link(copy.buyAssets,store)
      buy.className = 'asset-store'
      buy.setAttribute('aria-description',copy.newTab)
      const arrow = element('span','↗')
      arrow.setAttribute('aria-hidden','true')
      buy.append(arrow)
      footer.append(buy)
    }
    dialog.append(head,heart('portfolio'),list,footer)
    dialog.onclose = ()=>{
      visits.className='visually-hidden'
      if (floor.isConnected) controls.append(visits)
      dialog.remove()
      menu = undefined
      reset()
    }
    document.body.append(dialog)
    origin.focus({preventScroll:true})
    dialog.showModal()
    rows[0]!.focus({preventScroll:true})
  }
  home.title = copy.home
  home.onclick = ()=>jump(stops[0]!)
  trigger.onclick = ()=>open(trigger)
  function shortcut(event:KeyboardEvent) {
    if (event.code!=='KeyM' || event.repeat || event.ctrlKey || event.altKey || event.metaKey ||
      event.isComposing || event.shiftKey || event.defaultPrevented) return
    open(trigger)
  }
  window.addEventListener('keydown',shortcut)
  return {
    update(layout:Layout, root:Group, nearby?:string) {
      const {position,rotation} = root
      const landmark=layout.index===0?stops[0]:layout.index===lounge?.room?lounge:undefined
      // Fast travel can put us beside a guest occupying the nominal destination.
      if (nearby && nearby===landmark?.id) landing={id:nearby,x:position.x,z:position.z}
      if (landing && (landing.id!==landmark?.id || Math.hypot(position.x-landing.x,position.z-landing.z)>.65)) landing=undefined
      const here = layout.trophy ? 'trophy' : layout.golf ? 'golf' : layout.bowling ? 'bowling' : layout.cinema ? 'cinema' : layout.arcade ? 'arcade' : layout.workshop ? 'workshop' : layout.cafe ? 'cafe' : layout.court ? 'court' : layout.party ? 'party' : nearby ?? landing?.id ??
        (landmark && Math.hypot(position.x-landmark.x,position.z-landmark.z)<.65 ? landmark.id : undefined)
      if (current!==here) {
        current = here
        const name = current && labels.get(current)
        floor.title = name ? copy.current+' · '+name : copy.map
        floor.setAttribute('aria-label',name ? copy.map+' · '+name : copy.map)
      }
      if (showMap) draw(layout,position,rotation.y,here)
    },
    setVisits(total:number|undefined) {
      visits.textContent=visitCopy.label+' · '+(total===undefined ? visitCopy.unavailable : total.toLocaleString('en-US'))
    },
    get open() {return !!menu?.open},
    close() {menu?.close()},
    dispose() {
      hiddenMap.removeEventListener('change',visibility)
      window.removeEventListener('keydown',shortcut)
      home.onclick = trigger.onclick = null
      menu?.close()
      guide.remove()
      visits.remove()
      floor.remove()
    },
  }
}
