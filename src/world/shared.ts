import type { TotalUpdates } from '../core/live.ts'
import type { createWalk } from '../player/walk.ts'
import type { createStudio } from './studio.ts'
import type { createVisitor } from '../player/visitor.ts'
import type { Look } from '../player/look.ts'
import { createChat } from '../ui/chat.ts'
import { chatCopy, guideCopy, liveCopy } from '../data/content.ts'
import { entranceSpot, type Player } from '../player/presence.ts'
import { nearBench } from '../player/seating.ts'
import { entry } from '../player/travel.ts'
import { createPeople } from './people.ts'
import '../ui/people.css'
import type { createGuide } from './guide.ts'
import type { MusicListener } from '../core/music.ts'
import { guideMove } from '../player/music.ts'
import type { createTrail } from '../player/trail.ts'
import '../ui/guide.css'

export function sharedStudio(studio:ReturnType<typeof createStudio>,walk:ReturnType<typeof createWalk>,
  controls:HTMLElement,make:(look:Look)=>ReturnType<typeof createVisitor>,guest:Look,reset:()=>void,ticket:string|undefined,visits:TotalUpdates,hearts:TotalUpdates,music:MusicListener) {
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
  let guide:ReturnType<typeof createGuide>|undefined
  let trail:ReturnType<typeof createTrail>|undefined
  let greeted=false, welcomeLeft=0, near=false, saving=false
  let feedbackUntil=0
  async function pressGuide() {
    if (!session?.guide.turn || saving || controls.hidden ||
        document.querySelector('dialog[open]')) return
    saving=true
    const saved=await session.guide.toggle()
    saving=false
    if (disposed) return
    if (saved && session.guide.turn?.target) welcomeLeft=0
    feedbackUntil=performance.now()+2900
    notice.hidden=false
    const turn=session.guide.turn
    notice.textContent=!saved || !turn ? guideCopy.retry : turn.paused ? guideCopy.paused
      : turn.target===local?.id ? guideCopy.resumed : guideCopy.waiting
  }
  function keydown(event:KeyboardEvent) {
    if (!near || event.code!=='KeyE' || event.defaultPrevented || event.repeat || event.isComposing ||
        event.shiftKey || event.ctrlKey || event.altKey || event.metaKey || controls.hidden ||
        document.querySelector('dialog[open],#stations .approached,#seat-action:not([hidden]),#dj-action:not([hidden]),#project-card:not([hidden])') ||
        (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.matches('input,textarea,select')))) return
    event.preventDefault()
    void pressGuide()
  }
  window.addEventListener('keydown',keydown)
  const notice=document.createElement('div')
  notice.id='connection-notice'
  notice.setAttribute('role','status')
  notice.hidden=true
  controls.append(notice)
  let expiredUntil=0
  function message(reason:'expired'|'full'|'offline'|undefined) {
    if (!reason && performance.now()<Math.max(expiredUntil,feedbackUntil)) return
    feedbackUntil=0
    if (reason==='expired') expiredUntil=performance.now()+7000
    notice.hidden=!reason
    notice.textContent=reason ? liveCopy[reason] : ''
  }
  function showWardrobe(visible:boolean) {
    const button=controls.querySelector<HTMLButtonElement>('#customize')
    if (button) button.hidden=!visible
  }
  const room=()=>studio.layout!.index
  const bench=()=>nearBench(studio.layout!,walk.root.position)?.seat ?? 0
  let shownRoom=room(), disposed=false
  let local:Player|undefined, peers:Player[]=[]
  let landing={x:entry.x,z:entry.z}
  let look=guest
  let session:ReturnType<typeof import('../core/live.ts').connect>|undefined
  function occupied(side:number) {
    return peers.some(p=>p.room===room() && p.seat===side)
  }

  void Promise.all([import('../core/live.ts'),import('./guide.ts'),import('../player/trail.ts')])
  .then(([{connect},{createGuide},{createTrail}])=>{
    if (disposed) return
    guide=createGuide(studio.scene,studio.camera,controls,make,pressGuide,studio)
    trail=createTrail()
    session=connect(url,key,ticket,{
      visits,hearts,music,
      chat:{render:chat.render,
        bubble:(id,body)=>id===guideCopy.sender ? guide?.say(body) : people.bubble(id,body),
        clearBubble:id=>id===guideCopy.sender ? guide?.say('') : people.clearBubble(id)},
      pose:()=>({room:room(),x:walk.root.position.x,z:walk.root.position.z,
        yaw:walk.root.rotation.y,seat:walk.seatSide,dance:walk.move,look}),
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
          guide?.hide()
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
    near=false
    if(!guide || !trail)return
    const turn=session?.guide.turn
    const pos=walk.root.position
    const proximity=(x:number,z:number)=>{
      if (!turn) return
      near=Math.hypot(pos.x-x,pos.z-z)<2.9
      guide?.state(turn.paused,near,turn.target===null)
    }
    if(!local || !turn){
      guide.hide()
      trail.reset()
      if(greeted)welcomeLeft=0
      return
    }
    const here={...local,x:pos.x,z:pos.z,yaw:walk.root.rotation.y,seat:walk.seatSide,room:room()}
    if (turn.target===null && session) {
      const pose=trail.wander(studio.layout!,session.guide.clock(),dt,welcomeLeft>0,[here,...peers])
      welcomeLeft=0
      if (!pose) return guide.hide()
      proximity(pose.x,pose.z)
      guide.step(turn.look,pose,false,dt,reduced)
      return
    }
    const mine=turn.target===local.id
    const target=mine ? here : peers.find(p=>p.id===turn.target)
    if (!target) {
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
      proximity(0,0)
      welcomeLeft-=dt
      guide.step(turn.look,{x:0,z:0,yaw:Math.PI,speed:0},true,dt,reduced)
      return
    }
    if (!mine && target.room!==room()) {
      guide.hide()
      trail.reset()
      return
    }
    const pose=trail.step(studio.layout!,target,mine ? peers : [here,...peers],dt,mine && peers.length===0)
    proximity(pose.x,pose.z)
    const move=guideMove(Date.now(),studio.layout!.party,pose.speed,reduced)
    guide.step(turn.look,pose,false,dt,reduced,move)
  }

  return {
    get arcade(){return session?.arcade},
    get board(){return session?.board},
    get music(){return session?.music},
    pressGuide,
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
      if (room()!==shownRoom) {
        guide?.hide()
        people.update(local,peers,shownRoom=room())
      }
      follow(dt,reduced)
      people.step(dt,reduced,welcomeLeft>0)
    },
    dispose() {
      disposed=true
      window.removeEventListener('keydown',keydown)
      walk.setGuests(undefined,[])
      session?.dispose()
      chat.dispose()
      people.dispose()
      guide?.dispose()
      notice.remove()
    },
  }
}
