type Page = {p_nonce:string,p_started_at:string}
type VisitStorage=Pick<Storage,'getItem'|'setItem'>
const keyName='studio.visitKey'
const cooldownName='studio.visitUntil'
const cooldown=30*60_000

// The server enforces the window. A local acknowledgement saves repeat POSTs.
export function visitRequest(url:URL,retry:boolean,storage:VisitStorage,now=Date.now()):Page|undefined {
  if (retry || url.origin!=='https://jam-ownstudio.vercel.app' ||
      ['read','owner-editor','preview'].some(key=>url.searchParams.has(key))) return
  try {
    const remaining=Number(storage.getItem(cooldownName))-now
    if (remaining>0 && remaining<=cooldown) return
    let nonce=storage.getItem(keyName)
    if (!nonce || !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(nonce)) {
      nonce=crypto.randomUUID()
      storage.setItem(keyName,nonce)
    }
    return {p_nonce:nonce,p_started_at:new Date(now).toISOString()}
  } catch {
    // No durable key means we can safely read totals only.
    return
  }
}

export function visitFeed(page:Page|undefined|Promise<Page|undefined>,request:(page?:Page)=>Promise<unknown>,
  show:(total:number|undefined)=>void,storage?:VisitStorage) {
  let total:number|undefined, timer:ReturnType<typeof setTimeout>|undefined
  let busy=false,queued=false,closed=false,failures=0
  function receive(value:unknown) {
    if (typeof value!=='number' || !Number.isSafeInteger(value) || value<0) return false
    if (!closed && (total===undefined || value>total)) show(total=value)
    return true
  }
  async function refresh() {
    if (closed) return
    if (busy) { queued=true; return }
    busy=true
    clearTimeout(timer)
    try {
      if (page instanceof Promise) page=await page
      if (closed) return
      if (page && Date.now()-Date.parse(page.p_started_at)>9*60_000) page=undefined
      if (!receive(await request(page))) throw Error('Invalid visit total')
      if (page && storage) {
        try { storage.setItem(cooldownName,String(Date.now()+cooldown)) }
        catch { /* Retrying with the same browser key remains safe. */ }
      }
      page=undefined
      failures=0
    } catch {
      if (closed) return
      if (total===undefined) show(undefined)
      failures++
      // If a write was lost, resend the same key. Never mint a replacement.
      if (failures>=4) page=undefined
    } finally {
      busy=false
      // A subscription may join between the server commit and the response.
      // Reconcile once after that gap, using GET once the load is confirmed.
      if (queued) {
        queued=false
        void refresh()
      } else if (!closed) {
        timer=setTimeout(refresh,failures ? Math.min(30000,1000*2**Math.min(failures,5)) : 60000)
      }
    }
  }
  return {refresh,receive,dispose(){closed=true;clearTimeout(timer)}}
}

export function startVisits(show:(total:number|undefined)=>void) {
  const {VITE_SUPABASE_URL:url,VITE_SUPABASE_PUBLISHABLE_KEY:key}=import.meta.env
  const params=new URLSearchParams(location.search)
  if (!url || !key || params.has('owner-editor') || params.has('preview')) {
    show(undefined)
    return
  }
  const retry=!!history.state?.studioRetry
  let storage:VisitStorage|undefined
  try { storage=window.localStorage } catch { /* Browser privacy settings. */ }
  const prepare=()=>storage && visitRequest(new URL(location.href),retry,storage)
  // Serialize first-time key creation across tabs. The RPC also handles
  // concurrent requests for the same nonce before either response arrives.
  const page=storage && navigator.locks
    ? navigator.locks.request(keyName,prepare).catch(()=>undefined)
    : prepare()
  const base=new URL(url).origin+'/rest/v1/'
  const feed=visitFeed(page,async visit=>{
    const path=visit?'rpc/studio_visit':'studio_totals?select=total'
    const res=await fetch(base+path,{
      method:visit?'POST':'GET',headers:{apikey:key,'Content-Type':'application/json'},
      body:visit?JSON.stringify(visit):undefined,signal:AbortSignal.timeout(5500),cache:'no-store',
    })
    if (!res.ok) throw Error('Visits unavailable')
    const data=await res.json()
    return visit ? data : data?.[0]?.total
  },show,storage)
  void feed.refresh()
  const restore=(e:PageTransitionEvent)=>{if(e.persisted)void feed.refresh()}
  window.addEventListener('online',feed.refresh)
  window.addEventListener('pageshow',restore)
  return {
    receive:feed.receive, refresh:feed.refresh,
    dispose(){
      feed.dispose()
      window.removeEventListener('online',feed.refresh)
      window.removeEventListener('pageshow',restore)
    },
  }
}
