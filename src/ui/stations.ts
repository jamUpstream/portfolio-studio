import { Matrix4, Vector3, type PerspectiveCamera } from 'three'
import { profileCopy as copy, type Profile } from '../data/content.ts'
import type { Position } from '../player/collision.ts'
import { nearestStation, type Station } from '../player/stations.ts'
import type { Layout } from '../world/layout.ts'
import { createProfilePanel } from './profilePanel.ts'
import { button, element } from './projectPanel.ts'
import './stations.css'

export function bindStations(controls: HTMLElement, profile: Profile, camera: PerspectiveCamera, reset: ()=>void, showOwner:(panel:HTMLDialogElement)=>void) {
  const pins = element('div')
  pins.id = 'stations'
  const instructions = element('p',copy.guide)
  controls.querySelector('#guide')!.append(instructions)
  controls.append(pins)
  let dialog: HTMLDialogElement | undefined
  let nearby: Station | undefined

  function open(id: Station, origin: HTMLElement) {
    if (document.querySelector('dialog[open]')) return
    reset()
    const panel = createProfilePanel(profile,typeof id==='number'?'experience':id,
      typeof id==='number'?id:0,()=>{
        panel.remove()
        reset()
        origin.focus({preventScroll:true})
      })
    dialog = panel
    document.body.append(panel)
    panel.showModal()
    if (id==='about') showOwner(panel)
    panel.querySelector('button')!.focus({preventScroll:true})
  }
  function pin(id: Station) {
    const period = typeof id==='number' ? profile.experience[id]?.period : undefined
    const label = typeof id==='number' ? copy.experience : copy[id]
    const control = button(period || label,period ? label+' '+period : label,()=>open(id,control))
    control.setAttribute('aria-haspopup','dialog')
    control.append(element('kbd','E'))
    pins.append(control)
    return {id,control,transform:''}
  }
  const dates: Station[] = profile.experience.length>1 ? [0,1] : [0]
  const labels = [pin('about'),...dates.map(pin),pin('contact')]
  function key(event: KeyboardEvent) {
    if (nearby===undefined || controls.hidden || event.code!=='KeyE' || event.repeat ||
      event.isComposing || event.ctrlKey || event.altKey || event.metaKey || document.querySelector('dialog[open]')) return
    event.preventDefault()
    open(nearby,labels.find(l=>l.id===nearby)!.control)
  }
  window.addEventListener('keydown',key)
  const point = new Vector3()
  const compact = matchMedia('(max-width:900px), (max-height:600px), (max-aspect-ratio: 7/5)')
  const view = new Matrix4()
  let width = 0, height = 0, fixed = false, dirty = true
  function resize() {
    width = innerWidth
    height = innerHeight
    fixed = compact.matches
    dirty = true
  }
  resize()
  window.addEventListener('resize',resize)
  function update(room: Layout, player: Position, projectSelected: boolean) {
    const hidden = room.index!==0 || player.z>4.36 || projectSelected
    if (pins.hidden!==hidden) pins.hidden = hidden
    const active = hidden ? undefined : nearestStation(room,player,profile.experience.length)
    const changed = active!==nearby
    if (changed) {
      nearby = active
      for (const {id,control} of labels) {
        control.classList.toggle('approached',id===active)
        if (id===active) control.setAttribute('aria-keyshortcuts','E')
        else control.removeAttribute('aria-keyshortcuts')
      }
    }
    if (hidden) {
      dirty = true
      return
    }
    // Compact labels are positioned by CSS, independently of the camera.
    if (fixed) {
      if (dirty) for (const {control} of labels) if (control.disabled) control.disabled = false
      dirty = false
      return
    }
    if (!dirty && !changed && view.equals(camera.matrixWorld)) return
    dirty = false
    view.copy(camera.matrixWorld)
    for (const label of labels) {
      const {id,control} = label
      const desk = id==='about' ? room.about : room.timeline
      const y = id==='about' ? 2.85 : id==='contact' ? .54 : 2.1
      const c=Math.cos(desk.yaw), s=Math.sin(desk.yaw)
      const localX=id==='about'?-.24:-.27
      const localZ=id==='contact'?.3:-.18
      point.set(desk.x+localX*c+localZ*s,y,desk.z-localX*s+localZ*c).project(camera)
      const rear = (camera.position.x-desk.x)*s+(camera.position.z-desk.z)*c<0
      const offset = typeof id==='number' && dates.length>1 ? (id===0?-68:68)*(rear?-1:1) : 0
      const x = Math.round((1+point.x)*width/2)+offset
      const top = Math.round((1-point.y)*height/2)
      const outside = point.z>1 || point.z<0 || (rear && typeof id!=='number') ||
        x<72 || x>width-72 || top<115 || top>height-75
      const transform = outside
        ? id===active ? 'translate(50vw,76dvh) translate(-50%,-50%)' : 'translate(-200px,-200px)'
        : 'translate('+x+'px,'+top+'px) translate(-50%,-50%)'
      if (label.transform!==transform) control.style.transform = label.transform = transform
      if (control.disabled!==(outside && id!==active)) control.disabled = outside && id!==active
    }
  }
  return {
    update,
    focus() { labels.find(l=>l.id===nearby)?.control.focus({preventScroll:true}) },
    get nearbyId() { return typeof nearby==='number' ? 'experience' : nearby },
    get open() { return !!dialog?.open },
    close() { dialog?.close() },
    dispose() {
      dialog?.close()
      window.removeEventListener('resize',resize)
      window.removeEventListener('keydown',key)
      instructions.remove()
      pins.remove()
    },
  }
}
