import type { RealtimeClient } from '@supabase/realtime-js'
import { chatCopy } from '../data/content.ts'
import { createFeed, postWithRetry, readMessage, type Message } from '../player/chat.ts'
import type { Player } from '../player/presence.ts'

export type ChatHooks={
  render:(rows:Message[],muted:ReadonlySet<string>,more:boolean,online:boolean,self?:string,history?:boolean)=>void
  bubble:(id:string,body:string)=>void
  clearBubble:(id:string)=>void
}

export function connectChat(base:string,headers:Record<string,string>,token:string,socket:RealtimeClient,hooks:ChatHooks) {
  const feed=createFeed()
  const muted=new Set<string>()
  const pageSize=40
  let self:Player|undefined, latestRead:number|undefined
  let ready=false, connected=false, closed=false, loading=false, more=false
  let readAgain=false
  let offset=0, lastRead=0, expiry:number|undefined
  const now=()=>Date.now()+offset
  const endpoint=base+'/rest/v1/'
  function render(history=false) {
    if (closed) return
    clearTimeout(expiry)
    feed.expire(now())
    const rows=feed.list()
    const next=rows[0]
    if (next) expiry=window.setTimeout(render,Math.max(1,Date.parse(next.expires_at)-now()))
    hooks.render(rows,muted,!!next && more,ready && !!self,self?.id,history)
  }
  function received(row:Message) {
    if (closed || !ready || !self || !feed.add(row,now())) return
    render()
    if (!document.hidden && !muted.has(row.player_id) && now()-Date.parse(row.created_at)<5000)
      hooks.bubble(row.player_id,row.body)
  }
  async function read(path:string,method='GET') {
    const res=await fetch(endpoint+path,{headers,method,body:method==='POST'?'{}':undefined,cache:'no-store',signal:AbortSignal.timeout(6500)})
    if (!res.ok) throw Error(chatCopy.failed)
    return res.json()
  }
  async function page(before?:Message) {
    const query=new URLSearchParams({select:'*',order:'created_at.desc,id.desc',limit:String(pageSize+1)})
    if (before) {
      const date=before.created_at
      query.set('or',`(created_at.lt.${date},and(created_at.eq.${date},id.lt.${before.id}))`)
    }
    const raw:unknown=await read('studio_messages?'+query)
    if (!Array.isArray(raw)) throw Error(chatCopy.failed)
    const rows=raw.map(readMessage).filter((m):m is Message=>!!m)
    return {rows:rows.slice(0,pageSize),more:rows.length>pageSize}
  }

  // History, including any missing pages after a disconnect, never makes bubbles.
  async function refresh() {
    if (closed || !self || document.hidden) return
    // The subscription can finish during the first HTTP read. Close that gap.
    if (loading) { readAgain=true; return }
    loading=true
    lastRead=Date.now()
    try {
      const start=Date.now()
      const clock=Date.parse(await read('rpc/studio_chat_time','POST'))
      if (!Number.isFinite(clock)) throw Error(chatCopy.failed)
      offset=clock-(start+Date.now())/2
      let before:Message|undefined,latest:Message|undefined
      const anchor=latestRead
      do {
        const result=await page(before)
        latest??=result.rows[0]
        for (const row of result.rows) feed.add(row,now())
        if (!anchor || !result.more) {
          more=result.more
          break
        }
        before=result.rows.at(-1)
      } while (before && Date.parse(before.created_at)>anchor && !closed)
      latestRead=latest && Date.parse(latest.created_at)
      ready=true
    } catch { ready=false }
    finally {
      loading=false
      render()
      if (readAgain) { readAgain=false; void refresh() }
    }
  }

  const post=postWithRetry(async (nonce,body)=>{
    const res=await fetch(endpoint+'rpc/studio_post',{method:'POST',headers,signal:AbortSignal.timeout(6500),
      body:JSON.stringify({p_token:token,p_nonce:nonce,p_body:body})})
    if (res.status>=500) throw new TypeError()
    const json=await res.json()
    if (!res.ok) throw Error(json.code==='P0001' ? chatCopy.rate : chatCopy.retry)
    const row=readMessage(Array.isArray(json)?json[0]:json)
    if (!row) throw Error(chatCopy.retry)
    return row
  })

  socket.channel('studio-chat')
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'studio_messages'},event=>{
      const row=readMessage(event.new)
      if (!ready && loading) readAgain=true
      else if (row) received(row)
    }).subscribe(status=>{
      connected=status==='SUBSCRIBED'
      if (connected) void refresh()
    })

  function resume() {
    if (document.hidden) return
    render()
    void refresh()
  }
  document.addEventListener('visibilitychange',resume)
  window.addEventListener('pageshow',resume)
  const retry=window.setInterval(()=>{
    if ((!ready || !connected) && Date.now()-lastRead>5000) void refresh()
  },2000)
  return {
    identity(player?:Player) {
      if (self?.id===player?.id) return
      self=player
      render()
      if (self) void refresh()
    },
    async older() {
      const result=await page(feed.list()[0])
      for(const row of result.rows) feed.add(row,now())
      more=result.more
      render(true)
    },
    async send(body:string) {
      if(!ready || !self) throw Error(chatCopy.offline)
      if (!body.trim() || [...body].length>200) throw Error(chatCopy.tooLong)
      try { received(await post(body)) }
      catch(e) { throw Error(e instanceof Error && e.message===chatCopy.rate ? chatCopy.rate : chatCopy.retry) }
    },
    mute(id:string) {
      if (!muted.delete(id)) {
        muted.add(id)
        hooks.clearBubble(id)
      }
      render()
    },
    back(player:Player) {
      if (!self || muted.has(player.id)) return false
      const hi=chatCopy.greeting(self.name,false)
      return feed.list().some(m=>m.player_id===player.id && m.body===hi)
    },
    dispose() {
      closed=true
      clearTimeout(expiry)
      clearInterval(retry)
      document.removeEventListener('visibilitychange',resume)
      window.removeEventListener('pageshow',resume)
    },
  }
}
