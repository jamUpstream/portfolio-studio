type Page = {p_nonce:string,p_started_at:string}
type Entry = {studioRetry?:boolean,studioVisit?:Page}

// Only the in-app Retry reuses a load. Normal browser reloads count again.
export function visitRequest(url:URL, previous:Entry|null):Page|undefined {
  if (url.origin!=='https://jam-ownstudio.vercel.app' ||
      ['read','owner-editor','preview'].some(key=>url.searchParams.has(key))) return
  if (previous?.studioRetry) return previous.studioVisit
  if (crypto.randomUUID) return {p_nonce:crypto.randomUUID(),p_started_at:new Date().toISOString()}
}

export function visitFeed(page:Page|undefined,request:(page?:Page)=>Promise<unknown>,
  show:(total:number|undefined)=>void) {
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
      if (page && Date.now()-Date.parse(page.p_started_at)>9*60_000) page=undefined
      if (!receive(await request(page))) throw Error('Invalid visit total')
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
  const page=visitRequest(new URL(location.href),history.state)
  if (page) history.replaceState({...history.state,studioVisit:page},'')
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
  },show)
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
