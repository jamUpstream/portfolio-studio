import { partyScore, partyTempo } from './partyTracks.ts'
import { remaining, type Builtin, type Playback } from '../player/music.ts'
export type Cue='step'|'door'|'sit'|'stand'|'dance'|'open'|'heart'|'ball'
type Voice='keys'|'bass'|'lead'|'pluck'|'square'|'kick'|'hat'|'brush'
export type Play=(voice:Voice,key:number,beats:number,gain:number)=>void

type Track=Builtin|'cabinet'
export const tempo={cabinet:104,studio:80,party:112,...partyTempo}

// Root and four upper voices. The last two bars lead back into the opening.
const voicings={
  F:[41,57,60,64,67], Em:[40,55,59,62,67], Dm:[38,53,57,60,64], C:[36,52,55,59,62],
  Am:[33,55,59,60,64], G:[31,53,57,59,64], A7:[33,55,58,61,64], Bb:[34,53,57,60,62],
} as const
const {F,Em,Dm,C,Am,G,A7,Bb}=voicings
const studio=[F,Em,Dm,C,F,Em,Am,A7,Dm,G,Em,Am,Dm,Em,F,G]
const club=[Dm,G,F,Am,Dm,G,F,A7,Bb,C,Dm,Am,Bb,C,Em,A7]

// Sixteenth and melody note pairs. Leave breathing room for the rhythm section.
const phrases=[
  [[6,72,10,76,14,79],[0,76,7,74,10,71],[3,69,8,72,12,76],[2,74,6,72],[],
    [9,67,12,71,15,74],[3,72,8,71,12,69],[10,67,14,64],
    [0,65,6,69,9,72,14,76],[2,74,11,71],[0,67,7,71,10,74],[0,76,8,72,14,71],
    [1,69,10,65],[5,67,8,71,14,74],[1,72,6,67],[9,64,12,67]],
  [[2,69,5,72,7,74,12,76],[2,74,6,71,11,67],[7,69,10,72],[2,76,6,72,13,69],
    [2,69,5,72,7,74,11,77,14,76],[2,74,7,71],[3,69,6,67],[7,67,10,64,14,61],
    [0,62,6,65,10,69],[3,67,6,64],[2,65,5,69,8,72,14,74],[3,76,6,72],
    [0,77,6,74,10,72],[2,67,7,72,11,76],[3,74,7,71,10,67],[2,64,8,67,11,69,14,73]],
]

export function score(track:Track,step:number,play:Play) {
  if(track==='cabinet'){
    const i=step%16,bar=Math.floor(step/16)%8
    const root=[48,45,41,43,48,45,41,43][bar]!
    if(i%4===0)play('bass',root+(i===12?7:0),.51,.094)
    if(i===4 || i===12)play('brush',0,.14,.055)
    if(i%2===0 && i!==6 && !(bar===7 && i>=12)){
      const major=[12,19,24,19,16,19,24,28]
      const minor=[12,19,24,19,15,19,24,27]
      const arp=root===45?minor:major
      play('square',root+arp[(i/2+(bar>=4?2:0))%8]!,.31,.028)
    }
    return
  }
  if(track!=='studio' && track!=='party') return partyScore(track,step,play)
  const party=track==='party'
  const bar=Math.floor(step/16)%16, i=step%16
  const [root,...keys]=(party?club:studio)[bar]!
  const fill=bar%4===3
  if (party) {
    if (i%4===0) play('kick',38,.44,.19)
    if (i%2===0 || (fill && i===15)) play('hat',0,i===14 ? .3 : .12,i%4 ? .053 : .023)
    if ([0,3,6,8,11,14].includes(i)) {
      const jump=i===3 || i===11 ? 12 : i===6 ? 7 : 0
      play('bass',root+jump,i===0 || i===8 ? .65 : .38,.13)
    }
    if ([2,7,10,13].includes(i)) for (const key of keys) play('keys',key,i===7 ? .55 : .34,.041)
  } else {
    if (!i || i===(bar%2?10:8)) play('kick',36,.39,.12)
    if (i%2===0) play('hat',0,.145,i%4 ? .026 : .014)
    if (!i || i===9 || (fill && i===14)) play('bass',root+(i===9?7:0),i ? .85 : 1.98,.115)
    if (!i || i===(bar%2?10:7)) for (const key of keys) play('keys',key,i ? .96 : 1.85,i ? .032 : .048)
  }
  if (i===4 || i===12 || (fill && i===15)) play('brush',0,.26,i===15 ? .035 : party ? .113 : .066)
  const phrase=phrases[Number(party)]![bar]!
  for(let j=0;j<phrase.length;j+=2) if(phrase[j]===i) {
    play('lead',phrase[j+1]!,party ? .66 : 1.35,party ? .055 : .048)
  }
}

function instruments(ctx:AudioContext) {
  const wave=(...partials:number[])=>ctx.createPeriodicWave(
    new Float32Array(partials.length+1),new Float32Array([0,...partials]))
  const waves={keys:wave(1,.24,.08,.04,.075),bass:wave(1,.36,.22,.1,.07),lead:wave(1,.12,.16,.045),
    pluck:wave(1,.33,.07,.28,.09),square:wave(1,0,.32,0,.18,0,.1)}
  // Three short textures from the same noise sample, generated only on unlock.
  const noise=()=>ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.5),ctx.sampleRate)
  const kit={hat:noise(),brush:noise(),felt:noise()}
  const hats=kit.hat.getChannelData(0),brush=kit.brush.getChannelData(0),felt=kit.felt.getChannelData(0)
  let previous=0,soft=0
  for(let i=0;i<hats.length;i++) {
    const n=Math.random()*2-1
    hats[i]=(n-previous)*.5
    brush[i]=(n+previous)*.5
    soft+=(n-soft)*.14
    felt[i]=soft
    previous=n
  }
  function hit(out:GainNode,at:number,length:number,peak:number,texture:keyof typeof kit) {
    const source=ctx.createBufferSource()
    source.buffer=kit[texture]
    envelope(source,out,at,length,peak,.003)
  }
  function tone(out:GainNode,at:number,length:number,peak:number,hz:number,end=hz,voice?:keyof typeof waves) {
    const source=ctx.createOscillator()
    if (voice) source.setPeriodicWave(waves[voice])
    source.frequency.setValueAtTime(hz,at)
    if (hz!==end) source.frequency.exponentialRampToValueAtTime(end,at+length*.5)
    envelope(source,out,at,length,peak,voice==='lead' ? .034 : voice==='keys' ? .014 : .005)
  }
  function envelope(source:AudioScheduledSourceNode,out:GainNode,at:number,length:number,peak:number,attack:number) {
    const amp=ctx.createGain()
    amp.gain.setValueAtTime(0,at)
    amp.gain.linearRampToValueAtTime(peak,at+attack)
    amp.gain.exponentialRampToValueAtTime(peak*.32,at+length*.52)
    amp.gain.exponentialRampToValueAtTime(.0001,at+length)
    source.connect(amp)
    amp.connect(out)
    source.start(at)
    source.stop(at+length+.01)
  }
  function barStep(out:GainNode,at:number,beat:number,track:Track,step:number) {
    let strum=0
    score(track,step,(voice,key,beats,level)=>{
      const duration=beat*beats
      if (voice==='brush' || voice==='hat') hit(out,at,duration,level,voice)
      else if (voice==='kick') tone(out,at,duration,level,143,48)
      else {
        const hz=440*2**((key-69)/12)
        const time=at+(voice==='keys'?strum++*.007:0)
        tone(out,time,duration,level,hz,hz,voice)
        if(voice==='keys') tone(out,time,duration*.23,level*.18,hz*2.008)
      }
    })
  }
  function cue(out:GainNode,id:Cue) {
    const t=ctx.currentTime+.006
    switch(id) {
      case 'step':
        hit(out,t,.081,.091,'felt')
        tone(out,t,.072,.045,118+Math.random()*20,72)
        break
      case 'door':
        hit(out,t,.047,.078,'brush')
        tone(out,t+.032,.072,.044,670,385,'pluck')
        tone(out,t,.11,.12,265,180)
        tone(out,t+.105,.23,.13,142,82)
        break
      case 'sit':
        hit(out,t,.25,.16,'felt')
        tone(out,t,.18,.09,161,80)
        break
      case 'stand': hit(out,t,.18,.14,'felt'); break
      case 'dance':
        for (const [i,hz] of [392,523,659].entries()) tone(out,t+i*.068,.24,.085,hz,hz,'keys')
        break
      case 'open':
        hit(out,t,.032,.052,'felt')
        tone(out,t,.11,.052,554,659,'pluck')
        break
      case 'heart':
        for (const [i,hz] of [523,659,988].entries()) tone(out,t+i*.07,.32,.068,hz,hz,'pluck')
        break
      case 'ball':
        hit(out,t,.055,.084,'felt')
        tone(out,t,.147,.096,184+Math.random()*22,77)
        break
    }
  }
  return {barStep,cue}
}

function engine(ctx:AudioContext) {
  const sounds=instruments(ctx)
  const effects=ctx.createGain()
  effects.gain.value=0
  effects.connect(ctx.destination)
  let track:GainNode|undefined, current:Track='studio'
  let timer:ReturnType<typeof setInterval>|undefined
  let upload:Playback|undefined
  let load:AbortController|undefined
  let source:AudioBufferSourceNode|undefined
  function cancel() {
    load?.abort()
    load=undefined
    source?.stop(ctx.currentTime+.22)
    source=undefined
    upload=undefined
  }
  async function listen(song:Playback,bus:GainNode,signal:AbortSignal,fail:()=>void) {
    try {
      const data=await song.load(signal)
      if(signal.aborted) return
      // Limit decoded size on phones even if the hardware runs at 48 kHz.
      const buffer=await new OfflineAudioContext(2,1,24000).decodeAudioData(data)
      if(signal.aborted)return
      const left=remaining(song.song,song.now())
      const offset=song.song.duration-left
      if(!left || offset>=buffer.duration) return fail()
      source=ctx.createBufferSource()
      source.buffer=buffer
      source.connect(bus)
      source.onended=()=>{if(!signal.aborted)fail()}
      source.start(0,offset,left)
    } catch { if(!signal.aborted) fail() }
  }
  function mix(level:number,fx:number,selection:Track,record?:Playback,fail=()=>{}) {
    const now=ctx.currentTime
    effects.gain.setTargetAtTime(fx,now,.022)
    if (track && (!level || current!==selection || upload!==record)) {
      cancel()
      clearInterval(timer)
      track.gain.setTargetAtTime(0,now,.075)
      track=undefined
    }
    if (level && !track) {
      const bus=ctx.createGain()
      bus.gain.value=0
      bus.connect(ctx.destination)
      track=bus
      current=selection
      if (record) {
        upload=record
        load=new AbortController()
        void listen(record,bus,load.signal,fail)
      } else {
        const beat=60/tempo[selection]
        let step=0,next=now+.028
        // Keep time on the audio clock. Skip stale beats after a long main-thread stall.
        function schedule() {
          const clock=ctx.currentTime
          if (next<clock) {
            const missed=Math.ceil((clock-next)*4/beat)
            next+=missed*beat/4
            step+=missed
          }
          while(next<clock+.32) {
            const swing=selection==='studio' && step%2 ? .023 : 0
            sounds.barStep(bus,next+swing,beat,selection,step++)
            next+=beat/4
          }
        }
        schedule()
        timer=setInterval(schedule,90)
      }
    }
    track?.gain.setTargetAtTime(record?level*.36:level,now,.08)
  }
  const ready:Partial<Record<Cue,number>>={}
  function cue(id:Cue) {
    if (ctx.currentTime<(ready[id]??0)) return
    ready[id]=ctx.currentTime+(id==='step' ? .19 : id==='ball' ? .14 : .08)
    sounds.cue(effects,id)
  }
  return {ctx,mix,cue,dispose(){cancel();clearInterval(timer);void ctx.close()}}
}

const volume=(n:number)=>Number.isFinite(n)?Math.max(0,Math.min(1,n)):0

export function createAudio() {
  let player:ReturnType<typeof engine>|undefined
  let music=0,fx=0,party=false,arcade=false,disposed=false
  let choice:Playback|undefined
  function select(value?:Playback) {
    choice=value
    sync()
  }
  let sleep:ReturnType<typeof setTimeout>|undefined
  function sync() {
    if (!player) return
    clearTimeout(sleep)
    const {ctx}=player
    const quiet=document.hidden || !(music || fx)
    const song=party?choice:undefined
    const record=song?.song.track==='upload'?song:undefined
    const id=song?.song.track
    const selection=arcade ? 'cabinet' : party ? (id && id!=='upload' ? id : 'party') : 'studio'
    player.mix(quiet?0:music,quiet?0:fx,selection,record,()=>{
      if(choice===record)select()
    })
    if (quiet) sleep=setTimeout(()=>void ctx.suspend().catch(()=>{}),450)
    else if (ctx.state!=='running') void ctx.resume().catch(()=>{})
  }
  async function enable() {
    if (disposed) return false
    try {
      if (!player) {
        player=engine(new AudioContext())
        document.addEventListener('visibilitychange',sync)
      }
      if (player.ctx.state!=='running') await player.ctx.resume()
      if (disposed) return false
      sync()
      return true
    } catch {return false}
  }
  function mix(level:number,effects:number,inParty:boolean,inArcade=false) {
    level=volume(level)
    effects=volume(effects)
    if (music===level && effects===fx && inParty===party && arcade===inArcade) return
    music=level
    fx=effects
    party=inParty
    arcade=inArcade
    sync()
  }
  return {enable,mix,select,cue(id:Cue){
    if (player && fx && !document.hidden) player.cue(id)
  },dispose(){
    disposed=true
    clearTimeout(sleep)
    if (player) {
      document.removeEventListener('visibilitychange',sync)
      player.dispose()
      player=undefined
    }
  }}
}
