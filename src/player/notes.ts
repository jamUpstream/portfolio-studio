import { workshopId } from '../data/content.ts'
import type { Position } from './collision.ts'

export const blank='0'.repeat(160)
export const papers=['#ffe398','#bee5c6','#ffc7ba','#bcdffa']
export const inks=['','#322c29','#137457','#c44233','#31629b']
export type Draft={body:string,paper:number,drawing:string}
export type Note=Draft & {id:string,name:string,created_at:string}

export function atBoard(room:number,p:Position){
  return room===workshopId && Math.abs(p.x)<=2.45 && p.z>=-3.1 && p.z<=-1.12
}
export function validDraft(d:Draft){
  return typeof d.body==='string' && [...d.body].length<=100 &&
    typeof d.drawing==='string' && /^[0-4]{160}$/.test(d.drawing) &&
    Number.isInteger(d.paper) && d.paper>=0 && d.paper<papers.length &&
    (d.body.trim().length>0 || d.drawing!==blank)
}
export function readNotes(rows:unknown,now=Date.now()):Note[]{
  if(!Array.isArray(rows))return []
  return rows.filter((n):n is Note=>n && typeof n.id==='string' && typeof n.name==='string' &&
    typeof n.created_at==='string' && Date.parse(n.created_at)>now-86400000 && validDraft(n))
    .sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)).slice(0,24)
}

// Interpolate fast pointer strokes in grid space, independent of display scale.
export function paintLine(drawing:string,start:number,end:number,ink:number){
  const pixels=Array.from(drawing)
  const x=start%16,y=Math.floor(start/16)
  const dx=end%16-x,dy=Math.floor(end/16)-y
  const steps=Math.max(1,Math.abs(dx),Math.abs(dy))
  for(let i=0;i<=steps;i++)pixels[Math.round(y+dy*i/steps)*16+Math.round(x+dx*i/steps)]=String(ink)
  return pixels.join('')
}
