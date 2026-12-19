import { readLook, type Look } from '../player/look.ts'

type Turn={target:string|null,look:Look,paused:boolean}

// Only roster changes and personal preferences invalidate outstanding reads.
export function guideTurns(request:(paused?:boolean)=>Promise<unknown>) {
  let turn:Turn|undefined, timer:ReturnType<typeof setTimeout>|undefined
  let key='', revision=0, offset=0, pending=false
  let refresh:((pause?:boolean)=>Promise<boolean|undefined>)|undefined

  function update(self:string|undefined, peers:string[], owner:boolean) {
    const next=self ? [self,owner,...peers.sort()].join(':') : ''
    if (next===key) return
    key=next
    revision++
    clearTimeout(timer)
    refresh=undefined
    const present=(id:string)=>id===self || peers.includes(id)
    if (!self || owner || (turn?.target && !present(turn.target))) turn=undefined
    if (!self) return

    refresh=async pause=>{
      const version=++revision
      clearTimeout(timer)
      const start=performance.now()
      try {
        const result=await request(pause) as Record<string,unknown>
        if (version!==revision || owner) return
        const {target,remaining_ms:ms,roam_ms:stamp}=result
        const paused=result.paused===true
        const look=readLook(result.look)
        if (target!==null && typeof target!=='string') throw Error('Invalid guide target')
        if (!look || (target===null ? result.roaming!==true || !Number.isSafeInteger(stamp)
          : !present(target) || (target===self && paused)) ||
          (ms!==null && (typeof ms!=='number' || !Number.isFinite(ms) || ms<0 || ms>15000))) {
          throw Error('Invalid guide turn')
        }
        const transit=(performance.now()-start)/2
        if (typeof stamp==='number') offset=stamp-start-transit
        turn={target,look,paused}
        // Other guests can dismiss the guide mid-turn without leaving the room.
        const delay=ms===null ? 30000 : Math.max(50,ms-transit+20)
        timer=setTimeout(()=>refresh?.(),peers.length ? Math.min(delay,3000) : delay)
        return paused
      } catch {
        if (version!==revision) return
        if (pause===undefined) turn=undefined
        if (!owner) timer=setTimeout(()=>refresh?.(),3500)
      }
    }
    void refresh()
  }
  async function toggle() {
    if (pending || !refresh || !turn) return false
    pending=true
    const desired=!turn.paused
    try {
      const saved=await refresh(desired)
      // A roster change can invalidate the reply. Read back the preference
      // without resending the write. False confirms a successful resume.
      return (saved ?? await refresh?.())===desired
    } finally {pending=false}
  }
  return {update,toggle,clock:()=>performance.now()+offset,get turn(){return turn},
    dispose(){revision++;clearTimeout(timer);turn=refresh=undefined}}
}
