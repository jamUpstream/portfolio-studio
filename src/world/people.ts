import { MathUtils, Vector3, type PerspectiveCamera, type Scene } from 'three'
import { liveCopy, studioLabel } from '../data/content.ts'
import type { Player } from '../player/presence.ts'
import type { Look } from '../player/look.ts'
import type { createVisitor } from '../player/visitor.ts'
import { contactShadow } from '../player/walk.ts'
import { element } from '../ui/projectPanel.ts'
import { disposeModels } from './studio.ts'

type Rig = ReturnType<typeof createVisitor>

export function createPeople(scene:Scene, camera:PerspectiveCamera, controls:HTMLElement, make:(look:Look)=>Rig) {
  const names = element('div'), status = element('div'), arrival = element('div')
  names.id = 'people'
  status.id = 'live-status'
  arrival.id = 'live-arrival'
  status.hidden = arrival.hidden = true
  arrival.setAttribute('role','status')
  controls.append(names,status,arrival)
  let known:Set<string>|undefined
  let cueTime = 0, cueId = ''

  // Remote characters never enter the local collision or input systems.
  function spawn(player:Player) {
    const {root,animate} = make(player.look)
    const shadow = contactShadow()
    root.add(shadow)
    root.name = 'Remote visitor'
    root.userData.playerId = player.id
    root.position.set(player.x,0,player.z)
    root.rotation.y = player.yaw
    scene.add(root)
    const label = element('span',player.name,player.owner ? 'person-label is-owner' : 'person-label')
    label.hidden = true
    names.append(label)
    return {root,animate,shadow,label,player,sitting:0,lastX:-1,lastY:-1}
  }
  const peers = new Map<string,ReturnType<typeof spawn>>()
  function remove(id:string) {
    const peer = peers.get(id)!
    peer.root.removeFromParent()
    disposeModels(peer.root)
    peer.label.remove()
    peers.delete(id)
  }

  function update(self:Player|undefined, others:readonly Player[], room:number) {
    const roster = self ? others : []
    const owner = self?.owner ? self : roster.find(p=>p.owner)
    const identity = self && !self.owner && roster.length ? liveCopy.you+' · '+self.name : ''
    const host = owner ? liveCopy.owner+(owner.room===room ? '' : ' · '+studioLabel(owner.room+1)) : ''
    const summary = [identity,host].filter(Boolean).join('   /   ')
    if (status.textContent!==summary) {
      status.textContent = summary
      status.hidden = !summary
    }
    const previous = known
    if (self?.owner && previous) {
      if (!arrival.hidden && !roster.some(p=>p.id===cueId && p.room!==room)) arrival.hidden = true
      const guest = roster.find(p=>p.room!==room && !p.owner && !previous.has(p.id))
      if (guest) {
        arrival.textContent = liveCopy.arrived(guest.name,guest.room)
        arrival.hidden = false
        cueId = guest.id
        cueTime = 4
      }
    } else arrival.hidden = true
    known = self ? new Set(roster.map(p=>p.id)) : undefined

    const visible = new Set<string>()
    for (const player of roster) {
      if (player.room!==room || player.id===self?.id) continue
      visible.add(player.id)
      const peer = peers.get(player.id)
      if (peer && JSON.stringify(peer.player.look)===JSON.stringify(player.look) &&
          peer.player.name===player.name && peer.player.owner===player.owner) peer.player = player
      else {
        if (peer) remove(player.id)
        peers.set(player.id,spawn(player))
      }
    }
    for (const id of peers.keys()) if (!visible.has(id)) remove(id)
  }

  const point = new Vector3()
  function step(dt:number,reduced:boolean) {
    if (!arrival.hidden && (cueTime-=dt)<=0) arrival.hidden = true
    if (!peers.size) return
    const {clientWidth:w,clientHeight:h} = document.documentElement
    const occupied:{x:number,y:number}[]=[]
    for (const peer of peers.values()) {
      const {player,root,label} = peer
      const seat = player.seat
      const x = seat ? seat*3.75 : player.x, z = seat ? 3.4 : player.z
      const dx = x-root.position.x, dz = z-root.position.z
      const distance = Math.hypot(dx,dz)
      // Fast travel and seat changes must not walk through furniture.
      const snap = reduced || distance>2.4 || !!seat || !!peer.sitting
      const blend = snap ? 1 : MathUtils.damp(0,1,14,dt)
      root.position.set(root.position.x+dx*blend,0,root.position.z+dz*blend)
      const angle = (seat ? 0 : player.yaw)-root.rotation.y
      root.rotation.y += Math.atan2(Math.sin(angle),Math.cos(angle))*blend
      peer.shadow.visible = !seat
      peer.sitting = Number(!!seat)
      peer.animate(dt,snap || distance<.01 ? 0 : distance*blend,reduced,0,0,peer.sitting)

      point.copy(root.position).setY(1.81+.315*peer.sitting).project(camera)
      const center = Math.round((1+point.x)*w/2)
      let top = Math.round((1-point.y)*h/2)
      if (point.z<0 || point.z>1 || center<0 || center>w || top>h-52) {
        if (!label.hidden) label.hidden = true
        continue
      }
      const left = MathUtils.clamp(center,76,w-76)
      // Stagger nearby names without shifting their horizontal anchors.
      while (occupied.some(p=>Math.abs(left-p.x)<130 && Math.abs(top-p.y)<29)) top-=29
      const hidden = top<90
      if (hidden!==label.hidden) label.hidden = hidden
      if (hidden) continue
      occupied.push({x:left,y:top})
      if (left!==peer.lastX || top!==peer.lastY) {
        peer.lastX = left
        peer.lastY = top
        label.style.transform = 'translate('+left+'px,'+top+'px) translate(-50%,-100%)'
      }
    }
  }
  return {update,step,dispose() {
    for (const id of peers.keys()) remove(id)
    names.remove()
    status.remove()
    arrival.remove()
  }}
}
