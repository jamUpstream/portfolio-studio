import type { TotalUpdates } from '../core/live.ts'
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
import { createGuide } from './guide.ts'
import { createTrail } from '../player/trail.ts'
import '../ui/guide.css'

export function sharedStudio(studio:ReturnType<typeof createStudio>,walk:ReturnType<typeof createWalk>,
  controls:HTMLElement,make:(look:Look)=>ReturnType<typeof createVisitor>,guest:Look,reset:()=>void,ticket:string|undefined,visits:TotalUpdates,hearts:TotalUpdates) {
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
  const guide=createGuide(studio.scene,studio.camera,controls,make)
  const trail=createTrail()
  let greeted=false, welcomeLeft=0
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
  let landing={x:entry.x,z:entry.z}
  let look=guest
  let session:ReturnType<typeof import('../core/live.ts').connect>|undefined
  function occupied(side:number) {
    return peers.some(p=>p.room===room() && p.seat===side)
  }

  void import('../core/live.ts').then(({connect})=>{
    if (disposed) return
    session=connect(url,key,ticket,{
      visits,hearts,
      chat:{render:chat.render,bubble:people.bubble,clearBubble:people.clearBubble},
      pose:()=>({room:room(),x:walk.root.position.x,z:walk.root.position.z,
        yaw:walk.root.rotation.y,seat:walk.seatSide,look}),
      join(others) {
        const pos=walk.root.position
        // Reconcile the preliminary landing only if the visitor hasn't moved.
        if (room()===0 && pos.x===landing.x && pos.z===landing.z) {
          landing=entranceSpot(others,studio.layout!)
          pos.set(landing.x,0,landing.z)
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
        if (self?.owner || others.some(p=>p.owner)) {
          greeted=true
          welcomeLeft=0
          guide.hide()
        }
        local=self
        peers=others
        walk.setGuests(self,others)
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

  function follow(dt:number,reduced:boolean) {
    const turn=session?.guide.turn
    const mine=local && turn?.target===local.id
    const target=mine ? local : peers.find(p=>p.id===turn?.target)
    if (!turn || !target || !local) {
      guide.hide()
      trail.reset()
      if (greeted) welcomeLeft=0
      return
    }
    if (!greeted) {
      greeted=true
      if (room()===0) welcomeLeft=3.4
    }
    if (room()!==0) welcomeLeft=0
    if (welcomeLeft>0) {
      welcomeLeft-=dt
      guide.step(turn.look,{x:0,z:0,yaw:Math.PI,speed:0},true,dt,reduced)
      return
    }
    if (!mine && target.room!==room()) {
      guide.hide()
      trail.reset()
      return
    }
    const pos=walk.root.position
    const here={...local,x:pos.x,z:pos.z,yaw:walk.root.rotation.y,seat:walk.seatSide,room:room()}
    const pose=trail.step(studio.layout!,mine ? here : target,mine ? peers : [here,...peers],dt)
    guide.step(turn.look,pose,false,dt,reduced)
  }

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
      follow(dt,reduced)
      people.step(dt,reduced,welcomeLeft>0)
    },
    dispose() {
      disposed=true
      walk.setGuests(undefined,[])
      session?.dispose()
      chat.dispose()
      people.dispose()
      guide.dispose()
      notice.remove()
    },
  }
}
