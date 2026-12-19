import { welcome } from '../data/content.ts'

export type Message = {
  id:string, player_id:string, name:string, owner:boolean, body:string,
  created_at:string, expires_at:string
}

const uuid=/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i

export function readMessage(raw:unknown): Message|undefined {
  if (!raw || typeof raw!=='object') return
  const {id,player_id,name,owner,body,created_at,expires_at}=raw as Message
  if (typeof id!=='string' || !uuid.test(id) || typeof player_id!=='string' || !uuid.test(player_id)
    || typeof name!=='string' || !name || name.length>48 || owner!==(name===welcome.name)
    || typeof body!=='string' || !body.trim() || Array.from(body).length>200
    || typeof created_at!=='string' || typeof expires_at!=='string'
    || Date.parse(expires_at)-Date.parse(created_at)!==86400000) return
  return {id,player_id,name,owner,body,created_at,expires_at}
}

export function createFeed() {
  const rows=new Map<string,Message>()
  function add(row:Message,now:number) {
    if (rows.has(row.id) || Date.parse(row.expires_at)<=now) return false
    rows.set(row.id,row)
    return true
  }
  function expire(now:number) {
    const before=rows.size
    for (const [id,row] of rows) if (Date.parse(row.expires_at)<=now) rows.delete(id)
    return rows.size!==before
  }
  function list() {
    return [...rows.values()].sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at) || a.id.localeCompare(b.id))
  }
  return {add,expire,list}
}

// Reuse the request ID even on a manual retry after a lost acknowledgement.
export function postWithRetry(post:(nonce:string,body:string)=>Promise<Message>) {
  let pending:{nonce:string,body:string}|undefined
  return async (body:string)=>{
    if (pending?.body!==body) pending={nonce:crypto.randomUUID(),body}
    const {nonce}=pending
    for(let attempt=0;;attempt++) {
      try {
        const row=await post(nonce,body)
        pending=undefined
        return row
      } catch(error) {
        if (error instanceof TypeError || (error instanceof Error && error.name==='TimeoutError')) {
          if (!attempt) continue
        } else pending=undefined
        throw error
      }
    }
  }
}

// Keep only IDs still present in the 24-hour feed. A reconnect can deliver
// several messages together or repeat IDs from an earlier subscription.
export function createUnread() {
  let known:Set<string>|undefined
  const pending=new Set<string>()
  return {
    clear(){ pending.clear() },
    update(messages:readonly Message[],muted:ReadonlySet<string>,selfId:string,history=false) {
      const current=new Set<string>()
      for (const row of messages) {
        current.add(row.id)
        if (row.player_id===selfId || muted.has(row.player_id)) pending.delete(row.id)
        else if (!history && known && !known.has(row.id)) pending.add(row.id)
      }
      for (const id of pending) if (!current.has(id)) pending.delete(id)
      known=current
      return pending.size
    },
  }
}
