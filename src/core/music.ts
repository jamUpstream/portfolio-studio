import type { RealtimeClient } from '@supabase/realtime-js'
import { limit, readMusic, type Playback, type Selection } from '../player/music.ts'

export type MusicListener=(value?:Playback)=>void

function base64(file:File) {
  return new Promise<string>((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(String(reader.result).split(',')[1]!)
    reader.onerror=()=>reject(reader.error)
    reader.readAsDataURL(file)
  })
}

// Only the track revision is broadcast. Audio bytes are fetched on demand
// by listeners in the room and never enter the public realtime feed.
export function connectMusic(base:string,headers:Record<string,string>,token:string,
  socket:RealtimeClient,now:()=>number,receive:MusicListener) {
  const endpoint=base+'/rest/v1/'
  let channel:ReturnType<RealtimeClient['channel']>|undefined
  let poll:ReturnType<typeof setInterval>|undefined
  let generation=0,revision=-1

  async function rpc(name:string,params:object,signal:AbortSignal) {
    const response=await fetch(endpoint+'rpc/'+name,{method:'POST',headers,signal,cache:'no-store',
      body:JSON.stringify({p_token:token,...params})})
    const raw=await response.json()
    if(!response.ok) throw Error(raw.code ?? 'unavailable')
    return raw
  }
  function accept(raw:unknown,version:number) {
    if (!channel || version!==generation) return
    const song=readMusic(Array.isArray(raw)?raw[0]:raw)
    if(!song || song.revision<=revision)return
    revision=song.revision
    receive({song,now,async load(signal){
      const data=await rpc('studio_audio',{p_revision:song.revision},signal)
      if(typeof data!=='string'||data.length>Math.ceil(limit/3)*4)throw Error('Unavailable audio')
      const bytes=atob(data)
      const buffer=new Uint8Array(bytes.length)
      for(let i=0;i<bytes.length;i++)buffer[i]=bytes.charCodeAt(i)
      return buffer.buffer
    }})
  }
  async function refresh() {
    if (!channel || document.hidden) return
    const version=generation
    try {
      const response=await fetch(endpoint+'studio_music?select=revision,track,started_at,duration',
        {headers,cache:'no-store',signal:AbortSignal.timeout(6000)})
      if(response.ok)accept(await response.json(),version)
    } catch { /* Keep the current track until reconnect. */ }
  }
  function enter(active:boolean) {
    if (!!channel===active) return
    generation++
    if(!active){
      void socket.removeChannel(channel!)
      channel=undefined
      clearInterval(poll)
      document.removeEventListener('visibilitychange',refresh)
      revision=-1
      receive()
      return
    }
    const version=generation
    channel=socket.channel('studio-music')
      .on('postgres_changes',{event:'UPDATE',schema:'public',table:'studio_music'},event=>accept(event.new,version))
    channel.subscribe(status=>{if(status==='SUBSCRIBED')void refresh()})
    void refresh()
    poll=setInterval(refresh,30000)
    document.addEventListener('visibilitychange',refresh)
  }
  async function change(selection:Selection,expected:number) {
    const version=generation
    if(!channel || expected!==revision || revision<0)throw Error('40001')
    const args=selection.track==='upload'?{p_audio:await base64(selection.file),p_duration:selection.duration}:{}
    if(version!==generation || revision!==expected)throw Error('40001')
    try {
      accept(await rpc('studio_dj',{p_revision:expected,p_track:selection.track,...args},AbortSignal.timeout(45000)),version)
    } catch(e) {
      void refresh()
      throw e
    }
  }
  return {enter,change,dispose:()=>enter(false)}
}
