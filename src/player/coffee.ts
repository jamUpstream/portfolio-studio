import { cafeId } from '../data/content.ts'
import type { Position } from './collision.ts'

export function atCounter(room:number,p:Position) {
  return room===cafeId && Math.abs(p.x+3.15)<=1.9 && p.z>=-1.94 && p.z<=-.37
}
