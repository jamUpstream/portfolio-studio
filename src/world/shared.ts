import type { createWalk } from '../player/walk.ts'
import type { createStudio } from './studio.ts'
import type { createVisitor } from '../player/visitor.ts'
import type { Look } from '../player/look.ts'
import { createChat } from '../ui/chat.ts'
import { chatCopy, liveCopy } from '../data/content.ts'
import { entranceSpot, type Player } from '../player/presence.ts'
import { nearBench } from '../player/seating.ts'
import { entry } from '../player/travel.ts'
import { createPeople } from './people.ts'
import '../ui/people.css'

export function sharedStudio(studio:ReturnType<typeof createStudio>,walk:ReturnType<typeof createWalk>,
  controls:HTMLElement,make:(look:Look)=>ReturnType<typeof createVisitor>,guest:Look,reset:()=>void,ticket?:string) {
  const {VITE_SUPABASE_URL:url,VITE_SUPABASE_PUBLISHABLE_KEY:key,VITE_STUDIO_LIVE:live}=import.meta.env
  const enabled=live==='true' || (!live && location.origin==='https://jam-ownstudio.vercel.app')
  const params=new URLSearchParams(location.search)
  if (!enabled || !url || !key || params.has('owner-editor') ||
    (import.meta.env.DEV && params.has('preview')) || !crypto.randomUUID) return

  const chat=createChat(controls,{
    reset,
    send:body=>session?.chat.send(body) ?? Promise.reject(Error(chatCopy.offline)),
    older:()=>session?.chat.older() ?? Promise.reject(Error(chatCopy.offline)),
    mute:id=>session?.chat.mute(id),
  })
  const people=createPeople(studio.scene,studio.camera,controls,make,player=>{
    chat.greet(player,session?.chat.back(player) ?? false)
  })
  const notice=document.createElement('div')
  notice.id='connection-notice'
  notice.setAttribute('role','status')
  notice.hidden=true
  controls.append(notice)
  let expiredUntil=0
  function message(reason:'expired'|'full'|'offline'|undefined) {
    if (!reason && performance.now()<expiredUntil) return
    if (reason==='expired') expiredUntil=performance.now()+7000
    notice.hidden=!reason
    notice.textContent=reason ? liveCopy[reason] : ''
  }
  function showWardrobe(visible:boolean) {
    const button=controls.querySelector<HTMLButtonElement>('#customize')
    if (button) button.hidden=!visible
  }
  const room=()=>studio.layout!.index
  const bench=()=>Math.sign(nearBench(studio.layout!,walk.root.position)?.x ?? 0)
  let shownRoom=room(), disposed=false
  let local:Player|undefined, peers:Player[]=[]
  let look=guest
  let session:ReturnType<typeof import('../core/live.ts').connect>|undefined
  function occupied(side:number) {
    return peers.some(p=>p.room===room() && p.seat===side)
  }

  void import('../core/live.ts').then(({connect})=>{
    if (disposed) return
    session=connect(url,key,ticket,{
      chat:{render:chat.render,bubble:people.bubble,clearBubble:people.clearBubble},
      pose:()=>({room:room(),x:walk.root.position.x,z:walk.root.position.z,
        yaw:walk.root.rotation.y,seat:walk.seatSide,look}),
      join(others) {
        const pos=walk.root.position
        if (room()===0 && pos.x===entry.x && pos.z===entry.z) {
          const spot=entranceSpot(others,studio.layout!)
          pos.set(spot.x,0,spot.z)
        }
      },
      roster(self,others) {
        if (disposed) return
        if (self?.owner && (!local?.owner || JSON.stringify(look)!==JSON.stringify(self.look))) {
          look=self.look
          walk.dress(look)
          showWardrobe(false)
        } else if (!self?.owner && local?.owner) {
          look=guest
          walk.dress(look)
          showWardrobe(true)
        }
        local=self
        peers=others
        people.update(self,others,shownRoom=room())
      },
      seat(side,index,accepted) {
        if (room()!==index) return
        if (accepted && walk.seatAction==='sit' && side===bench()) walk.toggleSeat()
        if (!accepted && walk.seatAction==='stand' && side===walk.seatSide) walk.toggleSeat()
      },
      notice:message,
    })
  }).catch(()=>message('offline'))

  return {
    change(next:Look) {
      if (!local?.owner) { look=guest=next; walk.dress(next) }
    },
    get unavailable() {
      if (walk.seatAction!=='sit') return
      if (session?.pending) return 'pending' as const
      if (occupied(bench())) return 'occupied' as const
    },
    request() {
      const side=bench()
      if (!side || walk.seatAction!=='sit') return false
      return occupied(side) || session?.pending || session?.request(side,room())
    },
    step(dt:number,reduced:boolean,moving:boolean) {
      if (moving || room()!==shownRoom) session?.cancel()
      if (room()!==shownRoom) people.update(local,peers,shownRoom=room())
      people.step(dt,reduced)
    },
    dispose() {
      disposed=true
      session?.dispose()
      chat.dispose()
      people.dispose()
      notice.remove()
    },
  }
}
