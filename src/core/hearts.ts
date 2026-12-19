type Count={target:string,total:number,revision:number}
type Status='loading'|'unavailable'|'ready'|'saving'|'retry'|'added'|'removed'
type Snapshot={rows:unknown,mine:unknown}
function valid(row:unknown):row is Count {
  const r=row as Count
  return typeof r?.target==='string' && Number.isSafeInteger(r.total) && r.total>=0 &&
    Number.isSafeInteger(r.revision) && r.revision>=r.total
}

// Public counts are ordered by revision, since undo can lower a total.
// Private choices come only from this browser's reads and confirmed edits.
export function heartFeed(load:()=>Promise<Snapshot>,save:(target:string,liked:boolean)=>Promise<unknown>,render:()=>void) {
  const counts=new Map<string,Count>()
  const edits=new Map<string,{status:Status,desired:boolean}>()
  let mine=new Set<string>(), state:Status='loading', version=0
  function read(target:string) {
    return {total:counts.get(target)?.total ?? (state==='ready'?0:undefined),
      liked:mine.has(target),status:edits.get(target)?.status ?? state}
  }
  function merge(row:Count) {
    if ((counts.get(row.target)?.revision ?? -1)>=row.revision) return false
    counts.set(row.target,row)
    return true
  }
  function receive(row:unknown) {
    if (valid(row) && merge(row)) render()
  }
  async function refresh() {
    const start=++version
    try {
      const {rows,mine:liked}=await load()
      if (!Array.isArray(rows)||!rows.every(valid)||!Array.isArray(liked)||!liked.every(id=>typeof id==='string')) throw Error()
      rows.forEach(merge)
      if (start===version) {
        mine=new Set(liked)
        for (const [target,edit] of edits) {
          if (edit.status==='saving') continue
          if (edit.desired===mine.has(target)) edit.status=edit.desired?'added':'removed'
          else if (edit.status!=='retry') edits.delete(target)
        }
        state='ready'
      }
    } catch {
      if (start===version && state!=='ready') state='unavailable'
    }
    render()
  }
  async function press(target:string) {
    if (state==='unavailable') return refresh()
    const last=edits.get(target)
    if (state!=='ready' || last?.status==='saving') return
    const desired=last?.status==='retry'?last.desired:!mine.has(target)
    edits.set(target,{status:'saving',desired})
    render()
    try {
      const result=await save(target,desired)
      if (!valid(result)||result.target!==target||!('liked' in result)||result.liked!==desired) throw Error()
      version++
      merge(result)
      if(desired) mine.add(target)
      else mine.delete(target)
      edits.set(target,{status:desired?'added':'removed',desired})
    } catch {
      edits.set(target,{status:'retry',desired})
    }
    render()
  }
  return {read,receive,press,refresh}
}

const browserKey='studio.heartKey'
function identify() {
  const id=localStorage.getItem(browserKey)
  if (id && /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id)) return id
  const created=crypto.randomUUID()
  localStorage.setItem(browserKey,created)
  return created
}

export function startHearts(render:()=>void) {
  const {VITE_SUPABASE_URL:url,VITE_SUPABASE_PUBLISHABLE_KEY:key}=import.meta.env
  const params=new URLSearchParams(location.search)
  const live=url && key && location.origin==='https://jam-ownstudio.vercel.app' &&
    !params.has('owner-editor') && !params.has('preview')
  const demo=new Map<string,Count>()
  const sync=live && typeof BroadcastChannel!=='undefined'?new BroadcastChannel('studio.hearts'):undefined
  async function request(path:string,body?:object) {
    const response=await fetch(new URL(url!).origin+'/rest/v1/'+path,{
      method:body?'POST':'GET',headers:{apikey:key!,'Content-Type':'application/json'},
      body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(6500),cache:'no-store',
    })
    if(!response.ok) throw Error()
    return response.json()
  }
  const feed=heartFeed(async()=>{
    if(!live) return {rows:[...demo.values()],mine:[...demo.values()].filter(r=>r.total).map(r=>r.target)}
    const id=identify()
    const [rows,mine]=await Promise.all([request('studio_hearts?select=target,total,revision'),
      request('rpc/studio_my_hearts',{p_key:id})])
    return {rows,mine}
  },async(target,liked)=>{
    if(!live) {
      const row={target,total:Number(liked),revision:(demo.get(target)?.revision??0)+1,liked}
      demo.set(target,row)
      return row
    }
    const result=await request('rpc/studio_set_heart',{p_key:identify(),p_target:target,p_liked:liked})
    sync?.postMessage('refresh')
    return result
  },render)
  const restore=(e:PageTransitionEvent)=>{if(e.persisted)void feed.refresh()}
  if(sync) sync.onmessage=feed.refresh
  window.addEventListener('online',feed.refresh)
  window.addEventListener('pageshow',restore)
  void feed.refresh()
  return {...feed,preview:!live,dispose(){
    sync?.close()
    window.removeEventListener('online',feed.refresh)
    window.removeEventListener('pageshow',restore)
  }}
}
