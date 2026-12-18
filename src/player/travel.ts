import { profileCopy, travelCopy } from '../data/content.ts'
import type { Layout } from '../world/layout.ts'

export type Destination = {
  id:string
  label:string
  room:number
  kind:'entry'|'project'|'about'|'experience'|'contact'
  x:number
  z:number
  yaw:number
  number?:number
}

export const entry = {x:0,z:2.58,yaw:0}

export function destinations(rooms:readonly Layout[]): Destination[] {
  const main = rooms[0]
  if (!main) return []
  const stops: Destination[] = [
    {id:'entry',kind:'entry',label:travelCopy.entry,room:0,...entry},
  ]
  for (const room of rooms) {
    for (const {project,approach,number} of room.desks) {
      stops.push({id:project.id,kind:'project',label:project.name,room:room.index,number,...approach,yaw:0})
    }
  }
  const {about,timeline} = main
  stops.push(
    {id:'about',kind:'about',label:profileCopy.about,room:0,...about.approach,yaw:0},
    // Approach the first frame from the aisle. The entrance side activates the letter tray.
    {id:'experience',kind:'experience',label:profileCopy.experience,room:0,
      x:timeline.x-.57,z:timeline.z-1.05,yaw:Math.PI},
    {id:'contact',kind:'contact',label:profileCopy.contact,room:0,...timeline.approach,yaw:0},
  )
  return stops
}
