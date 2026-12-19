import { partyId } from '../data/content.ts'
import type { Position } from './collision.ts'

export function byDeck(room:number,p:Position) {
  return room===partyId && Math.abs(p.x)<=2.15 && p.z<=-1.28 && p.z>=-2.65
}

// Everyone uses the same short dance window. Never slide while dancing.
export function guideMove(ms:number,party:boolean,speed:number,reduced:boolean) {
  if (reduced || speed>.06) return 0
  const interval=party?18000:33000
  return ms%interval<(party?6500:5000) ? Math.floor(ms/interval)%8+1 : 0
}

export const builtins=['party','house','island','arcade','studio'] as const
export type Builtin=typeof builtins[number]
export type Track=Builtin|'upload'
export type Song={track:Track,revision:number,start:number,duration:number}
export type Selection={track:Builtin}|{track:'upload',file:File,duration:number}
export type Playback={song:Song,now:()=>number,load:(signal:AbortSignal)=>Promise<ArrayBuffer>}
export const limit=5*1024*1024
export function canUpload(size:number,duration:number){
  return size>0 && size<=limit && duration>0 && duration<=360
}
export function readMusic(raw:unknown):Song|undefined {
  if (!raw || typeof raw!=='object') return
  const {track,revision,started_at,duration}=raw as Record<string,unknown>
  const start=typeof started_at==='string'?Date.parse(started_at):NaN
  if (typeof revision!=='number'||!Number.isSafeInteger(revision)||revision<0||!Number.isFinite(start)) return
  const builtin=builtins.find(id=>id===track)
  if (builtin && duration===null) return {track:builtin,revision,start,duration:0}
  if (track==='upload' && typeof duration==='number' && canUpload(1,duration)) return {track,revision,start,duration}
}
export function remaining(song:Song,ms:number) {
  return Math.max(0,song.duration-Math.max(0,ms-song.start)/1000)
}
