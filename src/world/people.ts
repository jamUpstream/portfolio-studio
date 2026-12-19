import { MathUtils, Vector3, type Object3D, type PerspectiveCamera, type Scene } from 'three'
import { arcadeCopy, liveCopy, studioLabel } from '../data/content.ts'
import type { Player } from '../player/presence.ts'
import type { Look } from '../player/look.ts'
import type { createVisitor } from '../player/visitor.ts'
import { seatHeight } from '../player/seating.ts'
import { remoteWalk } from '../player/remoteWalk.ts'
import { contactShadow } from '../player/walk.ts'
import { element } from '../ui/projectPanel.ts'
import { disposeModels } from './studio.ts'

type Rig = ReturnType<typeof createVisitor>

export function createPeople(scene:Scene, camera:PerspectiveCamera, controls:HTMLElement,
  make:(look:Look)=>Rig, greet?:(player:Player)=>void) {
  const names = element('div'), status = element('div'), arrival = element('div')
  names.id = 'people'
  status.id = 'live-status'
  arrival.id = 'live-arrival'
  status.hidden = arrival.hidden = true
  arrival.setAttribute('role','status')
  controls.append(names,status,arrival)
  let known:Set<string>|undefined
  let cueTime = 0, cueId = ''
  let localId:string|undefined, currentRoom:number|undefined
  const speech = new Map<string,{node:HTMLDivElement,width:number,height:number,timer:ReturnType<typeof setTimeout>}>()

  function clearBubble(id:string) {
    const message = speech.get(id)
    if (!message) return
    clearTimeout(message.timer)
    message.node.remove()
    speech.delete(id)
  }
  function bubble(id:string, body:string) {
    if (document.hidden || (id!==localId && peers.get(id)?.label.hidden!==false)) return
    clearBubble(id)
    const node = element('div','','speech-bubble')
    node.dataset.playerId = id
    node.setAttribute('aria-hidden','true') // The accessible text is in the feed.
    node.append(element('span',Array.from(body).slice(0,200).join('')))
    names.append(node)
    // Measure only on arrival. A short greeting needs less space than three lines.
    const width=node.offsetWidth, height=node.offsetHeight
    node.hidden = true
    // Modal dialogs pause the 3D loop. Bubbles still expire in real time.
    speech.set(id,{node,width,height,timer:setTimeout(()=>clearBubble(id),5000)})
  }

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
    const label = element(greet ? 'button' : 'span',player.name,player.owner ? 'person-label is-owner' : 'person-label')
    if (greet) {
      label.setAttribute('type','button')
      label.setAttribute('aria-label',liveCopy.greet(player.name))
      label.title = liveCopy.greet(player.name)
      label.onclick = ()=>{
        const peer = peers.get(player.id)
        if (peer && !peer.label.hidden) greet(peer.player)
      }
    }
    label.hidden = true
    names.append(label)
    return {root,animate,shadow,label,player,head:root.getObjectByName('Head')!,walk:remoteWalk(player),lastX:-1,lastY:-1}
  }
  const peers = new Map<string,ReturnType<typeof spawn>>()
  function remove(id:string) {
    const peer = peers.get(id)!
    clearBubble(id)
    peer.root.removeFromParent()
    disposeModels(peer.root)
    peer.label.remove()
    peers.delete(id)
  }

  function update(self:Player|undefined, others:readonly Player[], room:number) {
    if (localId!==self?.id || room!==currentRoom) {
      for (const id of speech.keys()) clearBubble(id)
    }
    currentRoom = room
    localId = self?.id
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
          peer.player.name===player.name && peer.player.owner===player.owner) {
        if (peer.player!==player) peer.walk.receive(player)
        peer.player = player
      } else {
        if (peer) remove(player.id)
        peers.set(player.id,spawn(player))
      }
      const label=peers.get(player.id)!.label
      const game=player.arcade && arcadeCopy.games[player.arcade-1]
      const caption=game?player.name+' · '+game.title:player.name
      if(label.textContent!==caption) {
        label.textContent=caption
        if(greet) label.setAttribute('aria-label',liveCopy.greet(caption))
      }
    }
    for (const id of peers.keys()) if (!visible.has(id)) remove(id)
  }

  const point = new Vector3()
  let localRoot:Object3D|undefined
  function step(dt:number,reduced:boolean,welcoming=false) {
    if (!arrival.hidden && (cueTime-=dt)<=0) arrival.hidden = true
    if (!peers.size && !speech.size) return
    const {clientWidth:w,clientHeight:h} = document.documentElement
    const occupied:{x:number,top:number,bottom:number,width:number}[]=[]

    // Keep the greeter’s face visible behind the first row of visitors.
    if (welcoming) point.set(0,1.36,0).project(camera)
    const faceX=(1+point.x)*w/2,faceY=(1-point.y)*h/2
    // A name and its speech share an anchor. Stack neighbors above the
    // whole group so their name buttons remain reachable on small screens.
    function project(id:string,root:Object3D,height:number,peer?:ReturnType<typeof spawn>) {
      point.copy(root.position).setY(height).project(camera)
      const center = Math.round((1+point.x)*w/2)
      let bottom = Math.round((1-point.y)*h/2)
      let message = speech.get(id)
      const width = Math.max(peer ? 136 : 0, message ? message.width+6 : 0)
      let left = MathUtils.clamp(center,width/2+8,w-width/2-8)
      if (welcoming && Math.abs(left-faceX)<width/2+34 && bottom>faceY-29 && bottom<faceY+77) {
        const side=faceX+(left<faceX ? -1 : 1)*(width/2+35)
        left=MathUtils.clamp(side,width/2+8,w-width/2-8)
      }
      const labelHeight = peer ? 44 : 0
      const heightNeeded = labelHeight+(message ? message.height+10 : 0)
      const outside = !root.visible || point.z<0 || point.z>1 || center<0 || center>w || bottom>h-52
      while (!outside) {
        const overlap=occupied.find(box=>Math.abs(left-box.x)<(width+box.width)/2 &&
          bottom>box.top && bottom-heightNeeded<box.bottom)
        if (!overlap) break
        bottom=overlap.top
      }
      const hidden = outside || bottom-labelHeight<58
      if (peer && hidden!==peer.label.hidden) peer.label.hidden = hidden
      if (message && (hidden || bottom-heightNeeded<58)) {
        clearBubble(id)
        message=undefined
      }
      if (hidden || (!peer && !message)) return
      const top = bottom-(message ? heightNeeded : labelHeight)
      occupied.push({x:left,top,bottom,width})
      if (peer && (left!==peer.lastX || bottom!==peer.lastY)) {
        peer.lastX = left
        peer.lastY = bottom
        peer.label.style.transform = 'translate('+left+'px,'+bottom+'px) translate(-50%,-100%)'
      }
      if (message) {
        message.node.style.transform = 'translate('+left+'px,'+(bottom-labelHeight-8)+'px) translate(-50%,-100%)'
        message.node.hidden = false
      }
    }
    if (localId && speech.has(localId)) {
      if (!localRoot?.parent) localRoot=scene.getObjectByName('Visitor')
      if (localRoot) project(localId,localRoot,(localRoot.getObjectByName('Head')?.position.y ?? .92)+.89)
      else clearBubble(localId)
    }
    for (const peer of peers.values()) {
      const {player,root} = peer
      const seat = player.seat
      const moved=peer.walk.advance(dt,reduced)
      const {x,z,yaw}=peer.walk.pose
      root.position.set(x,0,z)
      root.rotation.y=yaw
      peer.shadow.visible = !seat
      peer.animate(dt,moved,reduced,0,0,Number(!!seat),player.dance,seatHeight(player.room))

      project(player.id,root,peer.head.position.y+.89,peer)
    }
  }
  return {update,step,bubble,clearBubble,dispose() {
    for (const id of speech.keys()) clearBubble(id)
    for (const id of peers.keys()) remove(id)
    names.remove()
    status.remove()
    arrival.remove()
  }}
}
