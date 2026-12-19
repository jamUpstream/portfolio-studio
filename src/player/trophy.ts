import type { Layout } from '../world/layout.ts'
import type { Position } from './collision.ts'

export function nearTrophy(room:Layout,{x,z}:Position) {
  const display=room.cases.find(c=>Math.abs(x-c.x)<=c.width/2+.24 && z-c.z>.62 && z-c.z<=2.42)
  if(!display)return
  return {section:display.section,game:display.section==='records' ? Math.max(1,Math.min(5,3+Math.round(x/1.24))) : 1}
}
