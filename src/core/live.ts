import type { Draft } from '../player/notes.ts'
import { nearCabinet } from '../player/arcade.ts'
import { partyId } from '../data/content.ts'
import { connectMusic, type MusicListener } from './music.ts'
import { RealtimeClient } from '@supabase/realtime-js'
import { movement, readPlayer, type Player, type Pose } from '../player/presence.ts'
import { connectChat, type ChatHooks } from './chat.ts'
import { guideTurns } from './guideTurn.ts'
import { createRoster } from '../player/roster.ts'

export type TotalUpdates={receive:(total:unknown)=>void,refresh:()=>void}
type Hooks = {
  music:MusicListener
  visits:TotalUpdates
  hearts:TotalUpdates
  chat:ChatHooks
  pose:()=>Pose
  roster:(self:Player|undefined, peers:Player[])=>void
  join:(peers:Player[])=>void
  seat:(side:number,room:number,accepted:boolean)=>void
  notice:(message:'expired'|'offline'|'full'|undefined)=>void
}

// A session token stays in this tab's memory. Only the server assigns identity and seats.
export function connect(url:string,key:string,ticket:string|undefined,hooks:Hooks) {
  const base = new URL(url).origin
  const token = crypto.randomUUID()
  const headers = {apikey:key,'Content-Type':'application/json'}
  const roster = createRoster()
  const socket = new RealtimeClient(base.replace(/^http/,'ws')+'/realtime/v1',{params:{apikey:key}})
  // Reuse the existing socket. Counting a page is independent of joining the roster.
  socket.channel('studio-visits')
    .on('postgres_changes',{event:'UPDATE',schema:'public',table:'studio_totals'},
      event=>hooks.visits.receive(event.new.total))
    .subscribe(status=>{if(status==='SUBSCRIBED')hooks.visits.refresh()})
  socket.channel('studio-hearts')
    .on('postgres_changes',{event:'*',schema:'public',table:'studio_hearts'},
      event=>hooks.hearts.receive(event.new))
    .subscribe(status=>{if(status==='SUBSCRIBED')hooks.hearts.refresh()})
  const chat=connectChat(base,headers,token,socket,hooks.chat)
  const guide=guideTurns(async paused=>{
    const path=paused===undefined?'studio_guide':'studio_guide_pause'
    const res=await fetch(base+'/rest/v1/rpc/'+path,{headers,method:'POST',cache:'no-store',
      body:JSON.stringify({p_token:token,p_paused:paused}),signal:AbortSignal.timeout(5000)})
    if (!res.ok) throw Error('Guide unavailable')
    return res.json()
  })
  let confirmed=false, offline=false
  let self:Player|undefined
  let lastFrame='', lastSend=0, retryAt=0, lastFetch=0, skew=0
  let busy=false, closed=false, connected=false, fetching=false, initial=true
  let claim:{side:number,room:number}|undefined
  let revision=0

  const music=connectMusic(base,headers,token,socket,()=>Date.now()+skew,hooks.music)

  function notify() {
    music.enter(self?.room===partyId && hooks.pose().room===partyId)
    roster.expire(Date.now()+skew)
    if (!self || !connected || offline) confirmed=false
    const others=self ? roster.list(self.id) : []
    guide.update(confirmed ? self?.id : undefined,others.map(p=>p.id),!!self?.owner || others.some(p=>p.owner))
    hooks.roster(self,others)
    chat.identity(self)
  }
  async function loadPlayers(timeout:number) {
    const response=await fetch(base+'/rest/v1/studio_players?select=*',
      {headers,cache:'no-store',signal:AbortSignal.timeout(timeout)})
    if (!response.ok) return
    const rows:unknown=await response.json()
    if (Array.isArray(rows)) return rows
  }
  // Pick a free landing before announcing the visitor. Walking and rendering
  // continue during this read. A slow connection falls back to post-join repair.
  async function firstJoin() {
    busy=true
    try {
      const rows=await loadPlayers(1200)
      if (rows && !closed) {
        for (const row of rows) roster.receive(row)
        hooks.join(roster.list(''))
      }
    } catch { /* The normal snapshot below will retry. */ }
    finally { busy=false }
    void send()
  }
  async function snapshot() {
    if (closed || fetching || !self) return
    const identity=self.id
    const before=revision
    const start=performance.now()
    fetching=true
    lastFetch=start
    try {
      const rows=await loadPlayers(5000)
      if (!rows || closed || self?.id!==identity) return
      confirmed=connected
      // Keep events received while this read was in flight. The next read repairs missed deletes.
      if (before===revision) {
        const ids=new Set(rows.map(p=>(p as Player)?.id))
        for (const p of roster.list(self.id)) if (!ids.has(p.id)) roster.remove(p.id)
      }
      for (const row of rows) roster.receive(row)
      if (initial) {
        initial=false
        // Simultaneous arrivals give the earlier session priority at the entrance.
        const first=self
        hooks.join(roster.list(first.id).filter(p=>p.x!==first.x || p.z!==first.z ||
          p.updated_at<first.updated_at || (p.updated_at===first.updated_at && p.id<first.id)))
      }
      notify()
    } catch { /* HTTP retry is independent of the socket. */ }
    finally { fetching=false }
  }

  socket.channel('studio-roster')
    .on('postgres_changes',{event:'*',schema:'public',table:'studio_players'},event=>{
      if (closed) return
      revision++
      if (event.eventType==='DELETE') {
        roster.remove(event.old.id)
        if (self && self.id===event.old.id) {
          if (self.owner) hooks.notice('expired')
          self=undefined
          lastFrame=''
        }
      } else roster.receive(event.new)
      notify()
    })
    .subscribe(status=>{
      connected=status==='SUBSCRIBED'
      if (connected) void snapshot()
      else notify()
    })

  function leave() {
    void fetch(base+'/rest/v1/rpc/studio_leave',{headers,method:'POST',keepalive:true,
      body:JSON.stringify({p_token:token})}).catch(()=>{})
  }

  async function send() {
    const now=performance.now()
    if (busy || closed || now<retryAt) return
    const pose=hooks.pose()
    if (claim && claim.room!==pose.room) claim=undefined
    const request=claim
    const frame=movement(request ? {...pose,seat:request.side} : pose)
    const signature=JSON.stringify(frame)
    if (self && !request && now-lastSend < (signature===lastFrame ? 8000 : 200)) return
    busy=true
    lastSend=now
    try {
      const response=await fetch(base+'/rest/v1/rpc/studio_sync',{headers,method:'POST',
        body:JSON.stringify({...frame,p_token:token,p_join:!self,p_ticket:ticket??null}),
        signal:AbortSignal.timeout(5500)})
      const json=await response.json()
      if (closed) { leave(); return }
      if (!response.ok) {
        if (json.code==='42501' && ticket) {
          ticket=undefined
          hooks.notice('expired')
        } else if (json.code==='28000') {
          if (self?.owner) hooks.notice('expired')
        } else throw Error(json.code)
        self=undefined
        notify()
        return
      }
      const player=readPlayer(Array.isArray(json)?json[0]:json)
      if (!player) throw Error('Invalid studio response')
      const joining=!self
      self=player
      skew=Date.parse(player.updated_at)-Date.now()
      ticket=undefined
      lastFrame=signature
      hooks.notice(undefined)
      if (request && claim===request) {
        claim=undefined
        hooks.seat(request.side,request.room,player.seat===request.side)
      } else if (!request && pose.seat && !player.seat) {
        hooks.seat(pose.seat,pose.room,false)
      }
      notify()
      if (joining) void snapshot()
    } catch (e) {
      if (closed) return
      const full=e instanceof Error && e.message==='53300'
      retryAt=performance.now()+(full?15000:3500)
      self=undefined
      claim=undefined
      hooks.notice(full?'full':'offline')
      notify()
    } finally {busy=false}
  }
  const tick=window.setInterval(send,100)
  // Let the active guest prompt one curated line. The database enforces the
  // shared five-minute limit even when multiple tabs have different clocks.
  let nextLine=performance.now()+45000
  const reconcile=window.setInterval(()=>{
    if (!self) return
    notify()
    if (guide.turn?.target===self.id && performance.now()>=nextLine && !document.hidden &&
        location.origin==='https://jam-ownstudio.vercel.app') {
      nextLine=performance.now()+300000
      void fetch(base+'/rest/v1/rpc/studio_guide_say',{headers,method:'POST',
        body:JSON.stringify({p_token:token}),signal:AbortSignal.timeout(5000)}).catch(()=>{})
    }
    if (performance.now()-lastFetch>(confirmed?24000:3000)) void snapshot()
  },1000)
  function resume() {
    offline=false
    confirmed=false
    notify()
    retryAt=lastSend=0
    lastFrame=''
    void send()
    void snapshot()
  }
  function dispose() {
    if (closed) return
    closed=true
    clearInterval(tick)
    clearInterval(reconcile)
    window.removeEventListener('offline',pause)
    window.removeEventListener('online',resume)
    window.removeEventListener('pagehide',hide)
    window.removeEventListener('pageshow',show)
    leave()
    guide.dispose()
    chat.dispose()
    music.dispose()
    void socket.disconnect()
  }
  function hide(e:PageTransitionEvent) {
    if (!e.persisted) dispose()
    else leave()
  }
  function show(e:PageTransitionEvent) { if(e.persisted) resume() }
  function pause(){ offline=true; notify() }
  window.addEventListener('offline',pause)
  window.addEventListener('online',resume)
  window.addEventListener('pagehide',hide)
  window.addEventListener('pageshow',show)
  void firstJoin()
  const board={
    now:()=>Date.now()+skew,
    async list(){
      const path='/rest/v1/studio_workshop_notes?select=*&order=created_at.desc,id.desc&limit=24'
      const res=await fetch(base+path,{headers,cache:'no-store',signal:AbortSignal.timeout(5500)})
      if(!res.ok)throw Error('Board unavailable')
      return res.json()
    },
    async pin(draft:Draft){
      const res=await fetch(base+'/rest/v1/rpc/studio_pin',{headers,method:'POST',cache:'no-store',
        body:JSON.stringify({p_token:token,p_body:draft.body,p_drawing:draft.drawing,p_paper:draft.paper}),
        signal:AbortSignal.timeout(7000)})
      const data=await res.json()
      if(!res.ok)throw Error(data.code)
      return Array.isArray(data)?data[0]:data
    },
  }
  // A late close from the previous dialog must never cancel a new game.
  let pending=Promise.resolve()
  const arcade={
    async leaders(game:number){
      const path='/rest/v1/studio_arcade_scores?select=name,score&game=eq.'+game+'&order=score.desc,achieved_at.asc,id.asc&limit=20'
      const res=await fetch(base+path,{headers,cache:'no-store',signal:AbortSignal.timeout(4500)})
      if(!res.ok)throw Error('Rankings unavailable')
      return res.json()
    },
    round(game:number,score:number|null=null){
      const request=pending.then(async()=>{
        // An immediate start after fast travel can precede the first position update.
        if(game>=4 && score===null){
          for(let i=0;i<10 && !closed && (!self || nearCabinet(self.room,self)!==game);i++){
            await new Promise(resolve=>setTimeout(resolve,100))
          }
        }
        if(closed || !self)throw Error('Session unavailable')
        const res=await fetch(base+'/rest/v1/rpc/studio_arcade',{headers,method:'POST',
          body:JSON.stringify({p_token:token,p_game:game,p_score:score}),signal:AbortSignal.timeout(4000)})
        if(!res.ok || !Number.isInteger(await res.json()))throw Error('Round unavailable')
      })
      pending=request.catch(()=>{})
      return request
    }
  }
  return {dispose,chat,guide,music,board,arcade,
    request(side:number,room:number) {
      if (!self) return false
      claim={side,room}
      void send()
      return true
    },
    cancel(){ claim=undefined },
    get pending(){return !!claim},
  }
}
