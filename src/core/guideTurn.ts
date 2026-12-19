import { readLook, type Look } from '../player/look.ts'

type Turn={target:string,look:Look}

// The server picks once for everyone. Movement packets don't start new turns.
export function guideTurns(request:()=>Promise<unknown>) {
  let turn:Turn|undefined, timer:ReturnType<typeof setTimeout>|undefined
  let key='', revision=0
  function update(self:string|undefined, peers:string[], owner:boolean) {
    const next=self ? [self,owner,...peers.sort()].join(':') : ''
    if (next===key) return
    key=next
    const version=++revision
    clearTimeout(timer)
    const present=(id:string)=>id===self || peers.includes(id)
    if (!self || owner || (turn && !present(turn.target))) turn=undefined
    if (!self) return

    async function refresh() {
      const start=performance.now()
      try {
        const result=await request() as {target:unknown,remaining_ms:unknown,look:unknown}
        if (version!==revision || owner) return
        const {target,remaining_ms:ms}=result
        const look=readLook(result.look)
        if (!look || typeof target!=='string' || !present(target) ||
            (ms!==null && (typeof ms!=='number' || !Number.isFinite(ms) || ms<0 || ms>15000))) {
          throw Error('Invalid guide turn')
        }
        turn={target,look}
        // Account for time spent in transit. Recheck solo looks occasionally.
        const delay=ms===null ? 30000 : Math.max(50,ms-(performance.now()-start)/2+20)
        timer=setTimeout(refresh,delay)
      } catch {
        if (version!==revision) return
        turn=undefined
        if (!owner) timer=setTimeout(refresh,3500)
      }
    }
    void refresh()
  }
  return {update,get turn(){return turn},dispose(){revision++;clearTimeout(timer);turn=undefined}}
}
