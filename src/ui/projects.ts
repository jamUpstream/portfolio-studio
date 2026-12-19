import type { HeartControl } from './hearts.ts'
import { Matrix4, Mesh, Vector3, type PerspectiveCamera, type Scene } from 'three'
import { projectCopy as copy } from '../data/content.ts'
import type { Position } from '../player/collision.ts'
import { nearestDesk } from '../player/triggers.ts'
import type { Layout } from '../world/layout.ts'
import { showScreen } from '../world/media.ts'
import { button, element, openPanel, renderCard, type Desk } from './projectPanel.ts'
import './projects.css'

export function bindProjects(controls: HTMLElement, scene: Scene, camera: PerspectiveCamera,
  total: number, reset: () => void, heart:HeartControl) {
  const pins = element('div')
  pins.id = 'desks'
  const card = element('article')
  card.id = 'project-card'
  card.hidden = true
  card.setAttribute('aria-live','polite')
  const instructions = element('p',copy.guide)
  controls.querySelector('#guide')!.append(instructions)
  controls.append(pins,card)
  const canvas = document.querySelector('canvas')!
  let room: Layout | undefined
  let nearby: Desk | undefined
  let selected: Desk | undefined
  let details: HTMLDialogElement | undefined
  let view: HTMLButtonElement
  let release: (()=>void) | undefined
  let origin: HTMLElement | undefined
  const point = new Vector3()

  function open() {
    if (!selected || details?.open) return
    reset()
    details = openPanel(selected,total,view,reset)
    details.querySelector('header')!.after(heart(selected.project.id))
  }
  function select(desk?: Desk, pin?: HTMLElement) {
    if (!desk && card.contains(document.activeElement)) (origin ?? canvas).focus({preventScroll:true})
    selected = desk
    origin = pin
    card.hidden = !desk
    if (!desk) return
    card.classList.toggle('on-left',desk.x>0)
    view = renderCard(card,desk,total,()=>select(),open)
    // The action can be below the card's fold on a short or zoomed viewport.
    if (pin) view.focus()
  }
  function key(event: KeyboardEvent) {
    if (event.repeat || event.isComposing || event.ctrlKey || event.altKey || event.metaKey ||
        !selected || controls.hidden || document.querySelector('dialog[open]')) return
    if (event.code === 'KeyE') {
      event.preventDefault()
      open()
    } else if (event.key === 'Escape') select()
  }
  window.addEventListener('keydown',key)

  function makePin(desk: Desk) {
    const pin = button(desk.project.name,desk.project.name,()=>select(desk,pin),'desk-label')
    pins.append(pin)
    const screen = scene.getObjectByName(desk.project.id)?.getObjectByName('Project cover')
    return {desk,pin,screen,x:NaN,y:NaN}
  }
  let labels: ReturnType<typeof makePin>[] = []
  const world = new Matrix4()
  const projection = new Matrix4()
  let width = 0, height = 0, dirty = true
  function resize() {
    width = innerWidth
    height = innerHeight
    dirty = true
  }
  resize()
  window.addEventListener('resize',resize)
  function update(layout: Layout, player: Position, moving: boolean, arrived = false) {
    if (pins.hidden!==(player.z>4.36)) pins.hidden=player.z>4.36
    if (room !== layout) {
      release?.()
      release = undefined
      nearby = undefined
      select()
      pins.replaceChildren()
      labels = layout.desks.map(makePin)
      room = layout
      dirty = true
    }
    const desk = nearestDesk(layout,player,nearby?.project.id)
    if (arrived || nearby !== desk) {
      release?.()
      release = undefined
      nearby = desk
      const url = desk?.project.screens[0]?.url
      const screen = labels.find(l => l.desk === desk)?.screen
      if (url && screen instanceof Mesh) release = showScreen(screen,url)
      select(desk)
    } else if (moving && origin) select(desk)

    // Profile pins and player labels also use this camera, even in rooms without desks.
    camera.updateMatrixWorld()
    if (!labels.length || pins.hidden) {
      dirty = true
      return
    }
    if (!dirty && world.equals(camera.matrixWorld) && projection.equals(camera.projectionMatrix)) return
    dirty = false
    world.copy(camera.matrixWorld)
    projection.copy(camera.projectionMatrix)
    const boxes: {x:number,y:number}[] = []
    for (const label of labels) {
      const {desk,pin,screen} = label
      point.set(desk.x,2.67,desk.z).project(camera)
      const x = Math.round((1+point.x)*width/2)
      const y = Math.round((1-point.y)*height/2)
      const blocked = boxes.some(b => Math.abs(b.x-x)<106 && Math.abs(b.y-y)<48)
      const hidden = blocked || point.z>1 || point.z<0 || x<48 || x>width-48 ||
        y<55 || y>height-65 || camera.position.z<desk.z ||
        (screen instanceof Mesh && screen.material.opacity<.5)
      if (pin.hidden!==hidden) pin.hidden=hidden
      if (!hidden) {
        boxes.push({x,y})
        if (label.x===x && label.y===y) continue
        label.x=x
        label.y=y
        pin.style.transform = 'translate('+x+'px,'+y+'px) translate(-50%,-100%)'
      }
    }
  }
  return {
    update,
    focus() { if (selected) view.focus() },
    get nearbyId() { return nearby?.project.id },
    get selected() { return !!selected },
    get open() { return !!details?.open },
    close() { details?.close() },
    dispose() {
      details?.close()
      window.removeEventListener('resize',resize)
      window.removeEventListener('keydown',key)
      release?.()
      instructions.remove()
      pins.remove()
      card.remove()
    },
  }
}
