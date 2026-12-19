import { roomCopy, studioLabel } from '../data/content.ts'
import type { Layout } from '../world/layout.ts'

export function bindRooms(controls: HTMLElement, initial: Layout, visit: (index: number) => void) {
  const nav = document.createElement('nav')
  nav.id = 'rooms'
  nav.setAttribute('aria-label',roomCopy.section)
  const status = document.createElement('div')
  status.setAttribute('role','status')
  status.setAttribute('aria-atomic','true')
  const label = document.createElement('strong')
  const range = document.createElement('span')
  status.append(label,range)

  let current = initial
  function arrow(side: number, title: string) {
    const button = document.createElement('button')
    button.setAttribute('aria-label',title)
    button.title = title
    button.onclick = () => {
      if (button.getAttribute('aria-disabled') !== 'true') visit(current.index+side)
    }
    return button
  }
  const back = arrow(-1,roomCopy.previous)
  const onward = arrow(1,roomCopy.next)
  nav.append(back,status,onward)
  controls.prepend(nav)
  const instructions = document.createElement('p')
  instructions.textContent = roomCopy.guide
  controls.querySelector('#guide')!.append(instructions)

  function show(room: Layout) {
    current = room
    back.setAttribute('aria-disabled',String(!room.previous))
    onward.setAttribute('aria-disabled',String(!room.next))
    label.textContent = studioLabel(room.index+1) + ' / ' + String(room.count).padStart(2,'0')
    label.dataset.short = (room.index+1)+' / '+room.count
    range.textContent = room.desks.length ? roomCopy.range(room.desks[0]!.number,room.desks.at(-1)!.number)
      : room.index===1 ? roomCopy.lounge : roomCopy.welcome
  }
  show(initial)
  return {
    update(room: Layout) {
      if (room !== current) show(room)
    },
    dispose() {
      instructions.remove()
      nav.remove()
    },
  }
}
