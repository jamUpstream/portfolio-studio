import { galleryCopy, golfCopy, bowlingCopy, cinemaCopy, arcadeCopy, workshopCopy, cafeCopy, courtCopy, partyCopy, roomCopy, studioLabel } from '../data/content.ts'
import { connectingRoom, type Layout } from '../world/layout.ts'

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
  function arrow(side: number) {
    const button = document.createElement('button')
    button.onclick = () => {
      if (button.getAttribute('aria-disabled') !== 'true') visit(connectingRoom(current,side))
    }
    return button
  }
  const back = arrow(-1)
  const onward = arrow(1)
  nav.append(back,status,onward)
  controls.prepend(nav)
  const instructions = document.createElement('p')
  instructions.textContent = roomCopy.guide
  controls.querySelector('#guide')!.append(instructions)

  function setArrow(button:HTMLButtonElement, enabled:boolean, title:string) {
    button.setAttribute('aria-disabled',String(!enabled))
    button.setAttribute('aria-label',title)
    button.title = title
  }
  function show(room: Layout) {
    current = room
    nav.classList.toggle('workshop-room',room.workshop || room.arcade || room.cinema || room.bowling || room.golf || room.trophy)
    setArrow(back,room.previous || room.partyDoor,room.golf ? galleryCopy.enter : room.bowling ? golfCopy.enter : room.cinema ? bowlingCopy.enter : room.arcade ? cinemaCopy.enter : room.workshop ? arcadeCopy.enter : room.cafe ? workshopCopy.enter : room.court ? cafeCopy.enter : room.party ? courtCopy.enter : room.partyDoor ? partyCopy.enter : roomCopy.previous)
    setArrow(onward,room.next,room.trophy ? galleryCopy.back : room.golf ? golfCopy.back : room.bowling ? bowlingCopy.back : room.cinema ? cinemaCopy.back : room.arcade ? arcadeCopy.back : room.workshop ? workshopCopy.back : room.cafe ? cafeCopy.back : room.court ? courtCopy.back : room.party ? partyCopy.back : roomCopy.next)
    if (room.party || room.court || room.cafe || room.workshop || room.arcade || room.cinema || room.bowling || room.golf || room.trophy) {
      const copy=room.trophy?galleryCopy:room.golf?golfCopy:room.bowling?bowlingCopy:room.cinema?cinemaCopy:room.arcade?arcadeCopy:room.workshop?workshopCopy:room.cafe?cafeCopy:room.court?courtCopy:partyCopy
      label.textContent = copy.name
      label.dataset.short = room.golf ? golfCopy.title : copy.name.split(' ')[room.workshop?1:0]!
      range.textContent = copy.activity
      return
    }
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
