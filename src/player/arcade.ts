import { arcadeId } from '../data/content.ts'
import type { Position } from './collision.ts'

export const cabinetXs=[-3.4,0,3.4]

export function nearCabinet(room:number,p:Position) {
  if(room!==arcadeId || p.z< -2.2 || p.z>-.25) return 0
  return cabinetXs.findIndex(x=>Math.abs(x-p.x)<=1.4)+1
}

export type Rank={name:string,score:number}
export function readScores(rows:unknown):Rank[] {
  if(!Array.isArray(rows)) return []
  return rows.filter(row=>typeof row?.name==='string' && row.name.length>0 && row.name.length<=48 &&
    Number.isSafeInteger(row.score) && row.score>0).slice(0,20)
}
