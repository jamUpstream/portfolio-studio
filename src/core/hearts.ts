type Count={target:string,total:number,revision:number}
type Batch={nonce:string,amount:number,started:number}
type Queue={pending:number,batch?:Batch,failed?:boolean,base?:number}
function valid(row:unknown):row is Count {
  const r=row as Count
  return typeof r?.target==='string' && Number.isSafeInteger(r.total) && r.total>=0 &&
    Number.isSafeInteger(r.revision) && r.revision>=r.total
}

export function heartFeed(load:()=>Promise<unknown>,save:(target:string,amount:number,nonce:string)=>Promise<unknown>,render:()=>void) {
  const counts=new Map<string,Count>(), queues=new Map<string,Queue>(), given=new Set<string>()
  let state:'loading'|'unavailable'|'ready'='loading'
  let timer:ReturnType<typeof setTimeout>|undefined
  function read(target:string) {
    const q=queues.get(target)
    // A Realtime echo can beat the RPC. Hold the pre-batch total until its reply.
    const confirmed=counts.get(target)?.total ?? (state==='ready'?0:undefined)
    const total=q&&!q.failed ? (q.base??confirmed??0)+q.pending : confirmed
    return {total,liked:given.has(target),status:q?.failed?'retry':state} as const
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
    try {
      const rows=await load()
      if (!Array.isArray(rows)||!rows.every(valid)) throw Error()
      rows.forEach(merge)
      state='ready'
    } catch {
      if (state!=='ready') state='unavailable'
    }
    render()
  }
  async function drain(target:string,q:Queue) {
    if(q.base!==undefined || q.failed)return
    while(q.pending){
      q.base=counts.get(target)?.total??0
      const batch=q.batch??={amount:Math.min(q.pending,50),nonce:crypto.randomUUID?.()??'',started:Date.now()}
      try {
        const row=await save(target,batch.amount,batch.nonce)
        if(!valid(row)||row.target!==target)throw Error()
        merge(row)
        given.add(target)
        q.pending-=batch.amount
        q.batch=undefined
      }catch{
        q.failed=true
      }
      q.base=undefined
      if(!q.pending)queues.delete(target)
      render()
      if(q.failed)return
    }
  }
  async function flush(){
    clearTimeout(timer)
    timer=undefined
    await Promise.all([...queues].map(([id,q])=>drain(id,q)))
  }
  function press(target:string) {
    if(state==='unavailable')return refresh()
    if(state!=='ready')return
    const q:Queue=queues.get(target)??{pending:0}
    if(q.failed && q.batch){
      // Never replay an ambiguous write past the server's one-hour receipt window.
      if(Date.now()-q.batch.started>=59*60000){
        queues.delete(target)
        return refresh()
      }
      q.failed=false
      return flush()
    }
    q.pending++
    queues.set(target,q)
    render()
    timer??=setTimeout(flush,220)
  }
  return {read,receive,press,refresh,flush}
}

export function startHearts(render:()=>void) {
  const {VITE_SUPABASE_URL:url,VITE_SUPABASE_PUBLISHABLE_KEY:key}=import.meta.env
  const params=new URLSearchParams(location.search)
  const live=url && key && location.origin==='https://jam-ownstudio.vercel.app' &&
    !params.has('owner-editor') && !params.has('preview')
  const demo=new Map<string,Count>()
  async function request(path:string,body?:object) {
    const response=await fetch(new URL(url!).origin+'/rest/v1/'+path,{
      method:body?'POST':'GET',headers:{apikey:key!,'Content-Type':'application/json'},
      body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(6500),cache:'no-store',keepalive:!!body,
    })
    if(!response.ok) throw Error()
    return response.json()
  }
  const feed=heartFeed(async()=>live?request('studio_hearts?select=target,total,revision'):[...demo.values()],
    async(target,amount,nonce)=>{
      if(live)return request('rpc/studio_add_hearts',{p_nonce:nonce,p_target:target,p_amount:amount})
      const total=(demo.get(target)?.total??0)+amount
      const row={target,total,revision:total}
      demo.set(target,row)
      return row
    },render)
  const restore=(e:PageTransitionEvent)=>{if(e.persisted)void feed.refresh()}
  const flush=()=>{if(document.hidden)void feed.flush()}
  document.addEventListener('visibilitychange',flush)
  window.addEventListener('online',feed.refresh)
  window.addEventListener('pageshow',restore)
  void feed.refresh()
  return {...feed,preview:!live,dispose(){
    void feed.flush()
    document.removeEventListener('visibilitychange',flush)
    window.removeEventListener('online',feed.refresh)
    window.removeEventListener('pageshow',restore)
  }}
}
